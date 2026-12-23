/** Root locale middleware: only the bare `/` is redirected, even for paths Next's matcher also hits. */
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { config, middleware } from "@/middleware";

function run(path: string, headers: Record<string, string> = {}) {
  return middleware(new NextRequest(new URL(path, "https://example.test"), { headers }));
}

describe("middleware", () => {
  it("redirects / with no-store and Vary headers", () => {
    const res = run("/", { "accept-language": "zh-TW", cookie: "fa_locale=en" });
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/en");
    expect(res.headers.get("vary")).toBe("Accept-Language, Cookie");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(new URL(run("/", { "accept-language": "ja, en;q=0", "cf-ipcountry": "US" }).headers.get("location")!).pathname).toBe(
      "/zh-Hant",
    );
  });

  it("passes through /index, /index.json and other non-root paths", () => {
    for (const path of ["/index", "/index.json", "/_next/data/build-id/index.json", "/en", "/zh-Hant"]) {
      const res = run(path, { "accept-language": "zh-TW" });
      expect(res.headers.get("location"), path).toBeNull();
      expect(res.headers.get("x-middleware-next"), path).toBe("1");
    }
  });

  it("passes through data requests that Next has already normalized to /", () => {
    const res = run("/", { "accept-language": "zh-TW", "x-nextjs-data": "1" });
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("keeps the matcher on the root only", () => {
    expect(config.matcher).toEqual(["/"]);
  });
});
