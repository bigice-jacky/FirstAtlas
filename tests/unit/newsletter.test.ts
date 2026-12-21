import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocalJsonNewsletterProvider, NewsletterStorageCorruptError } from "@/lib/newsletter";
import { POST } from "@/app/api/newsletter/subscribe/route";

let dir: string;
let file: string;

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "fud-newsletter-"));
  file = path.join(dir, "subscribers.json");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

async function readStore() {
  return JSON.parse(await fs.readFile(file, "utf8")) as { subscribers: { email: string; locale: string }[] };
}

describe("LocalJsonNewsletterProvider", () => {
  it("subscribes a new email and persists it", async () => {
    const provider = new LocalJsonNewsletterProvider(file);
    const result = await provider.subscribe({ email: "a@example.com", locale: "en", source: "test" });
    expect(result.status).toBe("subscribed");
    expect(result.email).toBe("a@example.com");
    const store = await readStore();
    expect(store.subscribers).toHaveLength(1);
    expect(store.subscribers[0]).toMatchObject({ email: "a@example.com", locale: "en", source: "test" });
  });

  it("reports duplicates without writing a second record", async () => {
    const provider = new LocalJsonNewsletterProvider(file);
    const first = await provider.subscribe({ email: "dup@example.com", locale: "zh-Hant" });
    const second = await provider.subscribe({ email: "dup@example.com", locale: "en" });
    expect(second.status).toBe("already_subscribed");
    expect(second.subscribedAt).toBe(first.subscribedAt);
    expect((await readStore()).subscribers).toHaveLength(1);
  });

  it("normalizes email with trim + lowercase", async () => {
    const provider = new LocalJsonNewsletterProvider(file);
    const first = await provider.subscribe({ email: "  Mixed.Case@Example.COM  ", locale: "en" });
    expect(first.email).toBe("mixed.case@example.com");
    const second = await provider.subscribe({ email: "mixed.case@example.com", locale: "en" });
    expect(second.status).toBe("already_subscribed");
    expect((await readStore()).subscribers.map((s) => s.email)).toEqual(["mixed.case@example.com"]);
  });

  it("serializes concurrent subscriptions", async () => {
    const provider = new LocalJsonNewsletterProvider(file);
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) => provider.subscribe({ email: `c${i}@example.com`, locale: "en" })),
    );
    expect(results.every((r) => r.status === "subscribed")).toBe(true);
    expect((await readStore()).subscribers).toHaveLength(5);
  });

  it.each([
    ["malformed JSON", "{not json"],
    ["an empty file", "   "],
    ["a schema mismatch", JSON.stringify({ subscribers: "nope" })],
  ])("fails closed on %s and leaves the file untouched", async (_label, contents) => {
    await fs.writeFile(file, contents);
    const provider = new LocalJsonNewsletterProvider(file);
    await expect(provider.subscribe({ email: "x@example.com", locale: "en" })).rejects.toBeInstanceOf(
      NewsletterStorageCorruptError,
    );
    expect(await fs.readFile(file, "utf8")).toBe(contents);
  });
});

describe("POST /api/newsletter/subscribe", () => {
  beforeEach(() => {
    vi.stubEnv("NEWSLETTER_STORAGE_PATH", file);
  });

  function request(body: string, contentType: string | null = "application/json", headers: Record<string, string> = {}) {
    const h = new Headers(headers);
    if (contentType !== null) h.set("content-type", contentType);
    return new Request("http://localhost/api/newsletter/subscribe", { method: "POST", headers: h, body });
  }
  const json = (data: unknown) => JSON.stringify(data);

  it("returns 201 for a new subscriber and 200 for a duplicate", async () => {
    const first = await POST(request(json({ email: "New@Example.com", locale: "en", source: "footer" })));
    expect(first.status).toBe(201);
    expect(first.headers.get("cache-control")).toBe("no-store");
    expect(await first.json()).toMatchObject({ ok: true, status: "subscribed", email: "new@example.com" });

    const second = await POST(request(json({ email: "new@example.com", locale: "zh-Hant" })));
    expect(second.status).toBe(200);
    expect(await second.json()).toMatchObject({ ok: true, status: "already_subscribed" });

    expect((await readStore()).subscribers).toHaveLength(1);
  });

  it("accepts Content-Type with charset parameter", async () => {
    const res = await POST(request(json({ email: "cs@example.com", locale: "en" }), "Application/JSON; charset=utf-8"));
    expect(res.status).toBe(201);
  });

  it.each(["not-an-email", "", "a@", "@b.com"])("returns 400 for invalid email %j", async (email) => {
    const res = await POST(request(json({ email, locale: "en" })));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toMatchObject({ ok: false, error: { code: "invalid_input" } });
    expect(body.error.fields.email).toBeDefined();
  });

  it("returns 400 for an invalid locale", async () => {
    const res = await POST(request(json({ email: "ok@example.com", locale: "fr" })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await POST(request("{email:"));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ ok: false, error: { code: "invalid_json" } });
  });

  it.each([null, "application/jsonp", "text/plain; x=application/json", "text/plain", "multipart/form-data"])(
    "returns 415 for Content-Type %j",
    async (contentType) => {
      const req = request(json({ email: "ct@example.com", locale: "en" }), contentType);
      if (contentType === null) req.headers.delete("content-type");
      const res = await POST(req);
      expect(res.status).toBe(415);
      expect(await res.json()).toMatchObject({ ok: false, error: { code: "unsupported_media_type" } });
    },
  );

  it("returns 413 for a body larger than 4 KB", async () => {
    const body = json({ email: "big@example.com", locale: "en", source: "x".repeat(5000) });
    const res = await POST(request(body));
    expect(res.status).toBe(413);
    expect(await res.json()).toMatchObject({ ok: false, error: { code: "payload_too_large" } });
    await expect(fs.access(file)).rejects.toThrow();
  });

  it("returns 413 based on the streamed size even when Content-Length is absent", async () => {
    const big = new TextEncoder().encode(json({ email: "s@example.com", locale: "en", pad: "y".repeat(5000) }));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < big.length; i += 1024) controller.enqueue(big.slice(i, i + 1024));
        controller.close();
      },
    });
    const req = new Request("http://localhost/api/newsletter/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: stream,
      duplex: "half",
    } as RequestInit & { duplex: "half" });
    expect(req.headers.get("content-length")).toBeNull();
    const res = await POST(req);
    expect(res.status).toBe(413);
  });

  it("returns 500 without overwriting a corrupt store", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await fs.writeFile(file, "{corrupt");
    const res = await POST(request(json({ email: "z@example.com", locale: "en" })));
    expect(res.status).toBe(500);
    expect(await fs.readFile(file, "utf8")).toBe("{corrupt");
  });
});
