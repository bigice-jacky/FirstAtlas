import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { SUPPORTED_LOCALES } from "./i18n";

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

const providers = new Map<string, NewsletterProvider>();

/**
 * Returns the configured provider. Only the local JSON dev/MVP fallback exists
 * today; production should plug in a Resend / Buttondown / Beehiiv
 * implementation of `NewsletterProvider` here.
 */
export function getNewsletterProvider(): NewsletterProvider {
  const storagePath = getNewsletterStoragePath();
  let provider = providers.get(storagePath);
  if (!provider) {
    provider = new LocalJsonNewsletterProvider(storagePath);
    providers.set(storagePath, provider);
  }
  return provider;
}
