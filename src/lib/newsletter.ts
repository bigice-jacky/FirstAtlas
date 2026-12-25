import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { SUPPORTED_LOCALES, type Locale } from "./i18n";

export const NewsletterSubscribeInputSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  locale: z.enum(SUPPORTED_LOCALES),
  source: z.string().trim().min(1).max(100).optional(),
});

export type NewsletterSubscribeInput = z.infer<typeof NewsletterSubscribeInputSchema>;

export interface NewsletterSubscribeResult {
  status: "subscribed" | "already_subscribed";
  email: string;
  subscribedAt: string;
}

export interface NewsletterProvider {
  subscribe(input: NewsletterSubscribeInput): Promise<NewsletterSubscribeResult>;
}

// looseObject: preserve any extra fields already on disk when the file is rewritten.
const StoredSubscriberSchema = z.looseObject({
  email: z.string().min(1),
  locale: z.enum(SUPPORTED_LOCALES),
  source: z.string().optional(),
  subscribedAt: z.string().min(1),
});

const StorageFileSchema = z.looseObject({
  subscribers: z.array(StoredSubscriberSchema),
});

type StoredSubscriber = z.infer<typeof StoredSubscriberSchema>;
type StorageFile = z.infer<typeof StorageFileSchema>;

/** Thrown when the local subscriber store exists but cannot be trusted. */
export class NewsletterStorageCorruptError extends Error {
  constructor(filePath: string, reason: string) {
    super(
      `Newsletter storage file ${filePath} is invalid (${reason}). ` +
        "Refusing to overwrite it; fix or remove the file manually.",
    );
    this.name = "NewsletterStorageCorruptError";
  }
}

export function getNewsletterStoragePath(): string {
  return process.env.NEWSLETTER_STORAGE_PATH || path.join(process.cwd(), "data", "subscribers.local.json");
}

/**
 * Development / MVP fallback that stores subscribers in a local JSON file.
 *
 * NOT for production: it is only safe for a single long-lived Node process
 * with a persistent, writable filesystem. Writes are atomic (temp file in the
 * same directory + rename) and serialized within this process only, so
 * multiple instances, serverless functions, or ephemeral disks will lose or
 * clobber subscribers. Production deployments should implement
 * `NewsletterProvider` against a real service (Resend, Buttondown, Beehiiv, …)
 * and return it from `getNewsletterProvider()`.
 *
 * The store fails closed: a missing file starts empty, but an existing file
 * that is empty, unparsable, or structurally invalid raises
 * `NewsletterStorageCorruptError` instead of being silently overwritten.
 */
export class LocalJsonNewsletterProvider implements NewsletterProvider {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly filePath: string = getNewsletterStoragePath()) {}

  subscribe(input: NewsletterSubscribeInput): Promise<NewsletterSubscribeResult> {
    const run = this.queue.then(() => this.doSubscribe(input));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async read(): Promise<StorageFile> {
    let text: string;
    try {
      text = await fs.readFile(this.filePath, "utf8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return { subscribers: [] };
      throw err;
    }
    if (text.trim() === "") throw new NewsletterStorageCorruptError(this.filePath, "file is empty");
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (err) {
      throw new NewsletterStorageCorruptError(this.filePath, `malformed JSON: ${(err as Error).message}`);
    }
    const parsed = StorageFileSchema.safeParse(json);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue?.path.length ? issue.path.join(".") : "(root)";
      throw new NewsletterStorageCorruptError(this.filePath, `schema mismatch at ${where}: ${issue?.message ?? "unknown"}`);
    }
    return parsed.data;
  }

  private async write(data: StorageFile): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const tmp = path.join(dir, `.${path.basename(this.filePath)}.${process.pid}.${randomUUID()}.tmp`);
    try {
      await fs.writeFile(tmp, JSON.stringify(data, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
      await fs.rename(tmp, this.filePath);
    } catch (err) {
      await fs.rm(tmp, { force: true }).catch(() => undefined);
      throw err;
    }
  }

  private async doSubscribe(input: NewsletterSubscribeInput): Promise<NewsletterSubscribeResult> {
    const email = input.email.trim().toLowerCase();
    const data = await this.read();
    const existing = data.subscribers.find((s) => s.email.toLowerCase() === email);
    if (existing) {
      return { status: "already_subscribed", email, subscribedAt: existing.subscribedAt };
    }
    const subscriber: StoredSubscriber = {
      email,
      locale: input.locale,
      ...(input.source ? { source: input.source } : {}),
      subscribedAt: new Date().toISOString(),
    };
    data.subscribers.push(subscriber);
    await this.write(data);
    return { status: "subscribed", email, subscribedAt: subscriber.subscribedAt };
  }
}

/** Minimal subset of the Cloudflare D1 binding used by the newsletter store. */
export interface D1LikeStatement {
  bind(...values: unknown[]): D1LikeStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ meta?: { changes?: number } }>;
}
export interface D1LikeDatabase {
  prepare(query: string): D1LikeStatement;
}

/** Minimal subset of the Cloudflare Email Service send_email binding. */
export interface SendEmailMessage {
  to: string | string[];
  from: string | { email: string; name?: string };
  subject: string;
  html?: string;
  text?: string;
  replyTo?: string | { email: string; name?: string };
}

export interface SendEmailResult {
  messageId?: string;
}

export interface SendEmailBinding {
  send(message: SendEmailMessage): Promise<SendEmailResult | void>;
}

export interface WelcomeEmailOutcome {
  sent: boolean;
  messageId?: string;
  error?: string;
}

export const NEWSLETTER_SENDER = {
  email: "newsletter@firstatlas.dev",
  name: "FirstAtlas",
} as const;

/**
 * Stores subscribers in a Cloudflare D1 database (binding `NEWSLETTER_DB`).
 * `email` is the primary key, so duplicates are ignored atomically.
 */
export class D1NewsletterProvider implements NewsletterProvider {
  constructor(private readonly db: D1LikeDatabase) {}

  async subscribe(input: NewsletterSubscribeInput): Promise<NewsletterSubscribeResult> {
    const email = input.email.trim().toLowerCase();
    const subscribedAt = new Date().toISOString();
    const inserted = await this.db
      .prepare(
        "INSERT INTO newsletter_subscribers (email, locale, source, subscribed_at) VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING",
      )
      .bind(email, input.locale, input.source ?? null, subscribedAt)
      .run();
    if ((inserted.meta?.changes ?? 0) > 0) {
      return { status: "subscribed", email, subscribedAt };
    }
    const existing = await this.db
      .prepare("SELECT subscribed_at FROM newsletter_subscribers WHERE email = ?")
      .bind(email)
      .first<{ subscribed_at: string }>();
    return { status: "already_subscribed", email, subscribedAt: existing?.subscribed_at ?? subscribedAt };
  }
}

function getCloudflareEnv(): Record<string, unknown> | undefined {
  const ctx = (globalThis as Record<symbol, unknown>)[Symbol.for("__cloudflare-context__")] as
    | { env?: Record<string, unknown> }
    | undefined;
  return ctx?.env;
}

/**
 * Returns the D1 binding `NEWSLETTER_DB` when running inside the Cloudflare
 * Worker (OpenNext stores the request context on a global symbol), else undefined.
 */
export function getNewsletterD1Binding(): D1LikeDatabase | undefined {
  const db = getCloudflareEnv()?.NEWSLETTER_DB as D1LikeDatabase | undefined;
  return db && typeof db.prepare === "function" ? db : undefined;
}

/**
 * Returns the Cloudflare Email Service `EMAIL` binding when running inside
 * the Cloudflare Worker, else undefined.
 */
export function getNewsletterEmailBinding(): SendEmailBinding | undefined {
  const email = getCloudflareEnv()?.EMAIL as SendEmailBinding | undefined;
  return email && typeof email.send === "function" ? email : undefined;
}

/** Builds a short, plain welcome email in the subscriber's locale. */
export function buildWelcomeEmail(input: { email: string; locale: Locale }): SendEmailMessage {
  if (input.locale === "zh-Hant") {
    return {
      to: input.email,
      from: NEWSLETTER_SENDER,
      subject: "歡迎訂閱 FirstAtlas 每週通路拆解",
      text: [
        "嗨，感謝訂閱 FirstAtlas（首批用戶通路圖鑑）！",
        "",
        "你已成功加入名單。每週我們會寄出 1 個通路規則深拆＋不踩雷發文範本，幫你在對的地方用對的方式找到首批用戶。",
        "",
        "隨時逛逛圖鑑：https://firstatlas.dev/zh-Hant",
        "",
        "— FirstAtlas",
      ].join("\n"),
      html: [
        "<p>嗨，感謝訂閱 FirstAtlas（首批用戶通路圖鑑）！</p>",
        "<p>你已成功加入名單。每週我們會寄出 <strong>1 個通路規則深拆＋不踩雷發文範本</strong>，幫你在對的地方用對的方式找到首批用戶。</p>",
        '<p>隨時逛逛圖鑑：<a href="https://firstatlas.dev/zh-Hant">https://firstatlas.dev/zh-Hant</a></p>',
        "<p>— FirstAtlas</p>",
      ].join(""),
    };
  }

  return {
    to: input.email,
    from: NEWSLETTER_SENDER,
    subject: "Welcome to FirstAtlas — Weekly Channel Breakdowns",
    text: [
      "Hi, thanks for subscribing to FirstAtlas!",
      "",
      "You're on the list. Each week we share 1 deep dive into a channel's posting rules plus a safe-to-post template to help you reach your first users.",
      "",
      "Browse the directory anytime: https://firstatlas.dev/en",
      "",
      "— FirstAtlas",
    ].join("\n"),
    html: [
      "<p>Hi, thanks for subscribing to FirstAtlas!</p>",
      "<p>You're on the list. Each week we share <strong>1 deep dive into a channel's posting rules plus a safe-to-post template</strong> to help you reach your first users.</p>",
      '<p>Browse the directory anytime: <a href="https://firstatlas.dev/en">https://firstatlas.dev/en</a></p>',
      "<p>— FirstAtlas</p>",
    ].join(""),
  };
}

function formatEmailSendError(err: unknown): string {
  if (err && typeof err === "object") {
    const code = "code" in err && typeof err.code === "string" ? err.code : undefined;
    const message = "message" in err && typeof err.message === "string" ? err.message : undefined;
    if (code && message) return `${code}: ${message}`.slice(0, 240);
    if (code) return code;
    if (message) return message.slice(0, 240);
  }
  return String(err).slice(0, 240);
}

/**
 * Sends the welcome email via Cloudflare Email Service.
 * Never throws: failures are logged and returned so subscription signup still succeeds.
 */
export async function sendWelcomeEmail(
  input: { email: string; locale: Locale },
  binding: SendEmailBinding | undefined = getNewsletterEmailBinding(),
): Promise<WelcomeEmailOutcome> {
  if (!binding) {
    console.warn("[newsletter] EMAIL binding unavailable; skipping welcome email");
    return { sent: false, error: "email_binding_unavailable" };
  }
  try {
    const res = await binding.send(buildWelcomeEmail(input));
    const messageId = res && typeof res === "object" && typeof res.messageId === "string" ? res.messageId : undefined;
    console.info("[newsletter] welcome email sent", { locale: input.locale, messageId });
    return { sent: true, ...(messageId ? { messageId } : {}) };
  } catch (err) {
    const formatted = formatEmailSendError(err);
    console.error("[newsletter] welcome email failed", { locale: input.locale, error: formatted });
    return { sent: false, error: formatted };
  }
}

const providers = new Map<string, NewsletterProvider>();

/**
 * Returns the configured provider (Cloudflare D1 in production, local JSON fallback in dev).
 */
export function getNewsletterProvider(): NewsletterProvider {
  const d1 = getNewsletterD1Binding();
  if (d1) return new D1NewsletterProvider(d1);
  const storagePath = getNewsletterStoragePath();
  let provider = providers.get(storagePath);
  if (!provider) {
    provider = new LocalJsonNewsletterProvider(storagePath);
    providers.set(storagePath, provider);
  }
  return provider;
}
