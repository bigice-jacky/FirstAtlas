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

  // Decision order: cookie fa_locale → Accept-Language → cf-ipcountry / x-vercel-ip-country (TW/HK/MO) → en.
  const CASES: [string, Record<string, string>, "/zh-Hant" | "/en"][] = [
    ["Accept-Language zh-TW", { "accept-language": "zh-TW,zh;q=0.9" }, "/zh-Hant"],
    ["Accept-Language en-US", { "accept-language": "en-US,en;q=0.9" }, "/en"],
    ["Accept-Language en preferred over zh by q", { "accept-language": "en;q=0.9, zh-TW;q=0.8" }, "/en"],
    ["Accept-Language zh preferred over en by q", { "accept-language": "en;q=0.5, zh-HK;q=0.8" }, "/zh-Hant"],
    ["Accept-Language ja only, no country", { "accept-language": "ja-JP" }, "/en"],
    ["Accept-Language en wins over country TW", { "accept-language": "en", "cf-ipcountry": "TW" }, "/en"],
    ["ja + cf-ipcountry HK", { "accept-language": "ja-JP", "cf-ipcountry": "HK" }, "/zh-Hant"],
    ["ja + x-vercel-ip-country MO", { "accept-language": "ja-JP", "x-vercel-ip-country": "MO" }, "/zh-Hant"],
    ["ja + cf-ipcountry JP", { "accept-language": "ja-JP", "cf-ipcountry": "JP" }, "/en"],
    ["cf-ipcountry wins over x-vercel-ip-country", { "cf-ipcountry": "US", "x-vercel-ip-country": "TW" }, "/en"],
    ["no headers at all", {}, "/en"],
    ["country only (TW)", { "cf-ipcountry": "TW" }, "/zh-Hant"],
    ["cookie en beats zh-TW + TW", { cookie: "fa_locale=en", "accept-language": "zh-TW", "cf-ipcountry": "TW" }, "/en"],
    ["cookie zh-Hant beats en", { cookie: "fa_locale=zh-Hant", "accept-language": "en" }, "/zh-Hant"],
    ["invalid cookie fr is ignored", { cookie: "fa_locale=fr", "accept-language": "zh-TW" }, "/zh-Hant"],
    ["cookie among other cookies", { cookie: "a=1; fa_locale=zh-Hant; b=2", "accept-language": "en" }, "/zh-Hant"],
  ];

  for (const [name, headers, expected] of CASES) {
    it(`/ → ${expected}: ${name}`, () => {
      const res = run("/", headers);
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).pathname).toBe(expected);
      expect(res.headers.get("vary")).toBe("Accept-Language, Cookie");
      expect(res.headers.get("cache-control")).toBe("private, no-store");
    });
  }

  it("keeps the query string on the redirect", () => {
    const loc = new URL(run("/?audience=builders&region=zh-TW", { "accept-language": "zh-TW" }).headers.get("location")!);
    expect(loc.pathname).toBe("/zh-Hant");
    expect(loc.search).toBe("?audience=builders&region=zh-TW");
  });

  it("passes through /index, /index.json and other non-root paths", () => {
    for (const path of [
      "/index",
      "/index.json",
      "/_next/data/build-id/index.json",
      "/en",
      "/zh-Hant",
      "/zh-Hant/channels/ptt-ios",
      "/en/channels/ptt-ios",
    ]) {
      const res = run(path, { "accept-language": "zh-TW", cookie: "fa_locale=en" });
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
