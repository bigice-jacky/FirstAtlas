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

interface StoredSubscriber {
  email: string;
  locale: NewsletterSubscribeInput["locale"];
  source?: string;
  subscribedAt: string;
}

interface StorageFile {
  subscribers: StoredSubscriber[];
}

export function getNewsletterStoragePath(): string {
  return process.env.NEWSLETTER_STORAGE_PATH || path.join(process.cwd(), "data", "subscribers.local.json");
}

/**
 * Development / MVP provider that stores subscribers in a local JSON file.
 * Writes are atomic (temp file in the same directory + rename) and serialized
 * within the process so concurrent requests never lose updates.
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
    if (text.trim() === "") return { subscribers: [] };
    const parsed = JSON.parse(text) as Partial<StorageFile>;
    return { subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [] };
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
 * Returns the configured provider. Only the local JSON provider exists today;
 * swap in Buttondown / ConvertKit / Resend etc. here later.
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
