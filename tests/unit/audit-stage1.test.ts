/** Audit stage 1: fold labels, featured channel, facet availability, root locale decision, EN copy hygiene. */
import { describe, expect, it } from "vitest";
import { getAllChannels } from "@/lib/channels";
import { countAdvancedFilters, emptyFilterParams, getAvailableFacetValues } from "@/lib/channel-filters";
import { getFeaturedChannel, getFoldLabel, getKeyRuleLine, getMapFolds, getMapShortName } from "@/lib/folded-map";
import { getDictionary } from "@/lib/i18n";
import {
  ROOT_REDIRECT_HEADERS,
  decideRootLocale,
  localeCookieString,
  excludedLocales,
  localeFromAcceptLanguage,
  parseAcceptLanguage,
  parseAcceptLanguageEntries,
} from "@/lib/locale-redirect";
import { generateLlmsTxt } from "@/lib/seo";
import { makeChannel } from "./fixtures";

const channels = getAllChannels();
const CJK = /[　-〿㐀-鿿＀-￯]/;

describe("getFoldLabel", () => {
  it("returns caption (with computed count) and breadcrumb forms", () => {
    const counts = getMapFolds(channels).map((f) => f.length);
    expect(getFoldLabel(1, "zh-Hant", counts[0])).toBe("第 1 摺 · 台灣／繁中 · 9");
    expect(getFoldLabel(2, "zh-Hant", counts[1])).toBe("第 2 摺 · 全球發表目錄 · 9");
    expect(getFoldLabel(3, "zh-Hant", counts[2])).toBe("第 3 摺 · 全球討論社群 · 9");
    expect(getFoldLabel(1, "en", counts[0])).toBe("Fold 1 · Taiwan / zh-Hant · 9");
    expect(getFoldLabel(2, "en", counts[1])).toBe("Fold 2 · Global Directories · 9");
    expect(getFoldLabel(3, "en", counts[2])).toBe("Fold 3 · Global Communities · 9");
    expect(getFoldLabel(2, "zh-Hant")).toBe("第 2 摺 · 全球發表目錄");
    expect(getFoldLabel(3, "en")).toBe("Fold 3 · Global Communities");
    expect(getFoldLabel(2, "en", 0)).toBe("Fold 2 · Global Directories · 0");
  });
});

describe("getFeaturedChannel", () => {
  it("picks ptt-ios for zh-Hant and reddit-macapps for en", () => {
    expect(getFeaturedChannel(channels, "zh-Hant")?.slug).toBe("ptt-ios");
    expect(getFeaturedChannel(channels, "en")?.slug).toBe("reddit-macapps");
  });

  it("falls back deterministically within the locale's market", () => {
    const withoutEn = channels.filter((c) => c.slug !== "reddit-macapps");
    const en = getFeaturedChannel(withoutEn, "en")!;
    expect(en.localeRegion).toBe("global-en");
    expect(en.audienceType).toBe("real-customers");
    expect(getFeaturedChannel([...withoutEn].reverse(), "en")?.slug).toBe(en.slug);
    const zh = getFeaturedChannel(channels.filter((c) => c.slug !== "ptt-ios"), "zh-Hant")!;
    expect(zh.localeRegion).not.toBe("global-en");
    expect(zh.audienceType).toBe("real-customers");
    expect(getFeaturedChannel([makeChannel({ slug: "only", localeRegion: "zh-TW" })], "en")?.slug).toBe("only");
    expect(getFeaturedChannel([], "en")).toBeNull();
  });

  it("CTA copy names the featured channel", () => {
    const name = getFeaturedChannel(channels, "en")!.name.en;
    expect(getDictionary("en").foldedMap.hero.ctaStartWith(name)).toBe("Start with Reddit r/MacApps →");
    expect(getDictionary("zh-Hant").foldedMap.hero.ctaStartWith("PTT iOS 板")).toBe("先看 PTT iOS 板 →");
  });
});

describe("getAvailableFacetValues", () => {
  it("hides options no channel uses", () => {
    const a = getAvailableFacetValues(channels);
    expect(a.platform).toEqual(["reddit", "threads", "directory", "forum", "community", "media"]);
    expect(a.localeRegion).toEqual(["zh-TW", "global-en"]);
    expect(a.productType).toEqual(["saas", "mobile-app", "ai-tool", "b2b", "devtool", "consumer", "content-creator"]);
    expect(a.pricing).toEqual(["free", "paid", "freemium"]);
    expect(a.promoFriendliness).toEqual(["high", "medium", "strict"]);
    for (const hidden of ["x", "fb-group", "discord", "newsletter", "social"] as const) expect(a.platform).not.toContain(hidden);
  });

  it("keeps currently selected values so they can be cleared", () => {
    const a = getAvailableFacetValues(channels, { platform: ["discord"] });
    expect(a.platform).toContain("discord");
  });
});

describe("countAdvancedFilters", () => {
  it("ignores values exposed as quick filters", () => {
    expect(countAdvancedFilters({ ...emptyFilterParams(), localeRegion: ["zh-TW"] })).toBe(0);
    expect(countAdvancedFilters({ ...emptyFilterParams(), audienceType: ["mixed"] })).toBe(0);
    expect(countAdvancedFilters({ ...emptyFilterParams(), localeRegion: ["global-en"] })).toBe(1);
    expect(
      countAdvancedFilters({ ...emptyFilterParams(), localeRegion: ["zh-TW"], pricing: ["free"], platform: ["reddit", "forum"] }),
    ).toBe(3);
  });
});

describe("root locale decision", () => {
  it("parses Accept-Language by q, keeping header order for ties and dropping q=0", () => {
    expect(parseAcceptLanguage("ja;q=0.5, en-US, zh-TW;q=0.9, fr;q=0, de")).toEqual(["en-us", "de", "zh-tw", "ja"]);
    expect(parseAcceptLanguage("")).toEqual([]);
    expect(parseAcceptLanguage(null)).toEqual([]);
  });

  it("uses the first Chinese or English entry", () => {
    expect(localeFromAcceptLanguage("en-US,en;q=0.9")).toBe("en");
    expect(localeFromAcceptLanguage("zh-CN,zh;q=0.9,en;q=0.8")).toBe("zh-Hant");
    expect(localeFromAcceptLanguage("ja-JP,zh-HK;q=0.8,en;q=0.7")).toBe("zh-Hant");
    expect(localeFromAcceptLanguage("ja-JP,en;q=0.8,zh-TW;q=0.7")).toBe("en");
    expect(localeFromAcceptLanguage("zh;q=0,en;q=0.5")).toBe("en");
    expect(localeFromAcceptLanguage("*")).toBeNull();
    expect(localeFromAcceptLanguage("ja,ko")).toBeNull();
  });

  it("decides cookie → Accept-Language → country → en", () => {
    expect(decideRootLocale({ cookie: "en", acceptLanguage: "zh-TW", country: "TW" })).toBe("en");
    expect(decideRootLocale({ cookie: "zh-Hant", acceptLanguage: "en" })).toBe("zh-Hant");
    expect(decideRootLocale({ cookie: "fr", acceptLanguage: "zh-TW" })).toBe("zh-Hant");
    expect(decideRootLocale({ cookie: "EN", acceptLanguage: "ja", country: "US" })).toBe("en");
    expect(decideRootLocale({ acceptLanguage: "ja", country: "tw" })).toBe("zh-Hant");
    expect(decideRootLocale({ acceptLanguage: "*", country: "HK" })).toBe("zh-Hant");
    expect(decideRootLocale({ acceptLanguage: "en", country: "MO" })).toBe("en");
    expect(decideRootLocale({ acceptLanguage: "ja", country: "JP" })).toBe("en");
    expect(decideRootLocale({})).toBe("en");
  });

  it("keeps q=0 exclusions through the country and default fallbacks", () => {
    expect(decideRootLocale({ acceptLanguage: "ja, zh;q=0", country: "TW" })).toBe("en");
    expect(decideRootLocale({ acceptLanguage: "ja, zh-TW;q=0", country: "HK" })).toBe("en");
    expect(decideRootLocale({ acceptLanguage: "fr, en;q=0" })).toBe("zh-Hant");
    expect(decideRootLocale({ acceptLanguage: "fr, en-US;q=0", country: "US" })).toBe("zh-Hant");
    expect(decideRootLocale({ acceptLanguage: "fr, en;q=0", country: "TW" })).toBe("zh-Hant");
    expect(decideRootLocale({ acceptLanguage: "ja, zh;q=0", country: "JP" })).toBe("en");
    // Both excluded → en.
    expect(decideRootLocale({ acceptLanguage: "ja, zh;q=0, en;q=0", country: "TW" })).toBe("en");
    expect(decideRootLocale({ acceptLanguage: "ja, *;q=0", country: "TW" })).toBe("en");
    // A positive entry still wins over an exclusion of a sibling range.
    expect(decideRootLocale({ acceptLanguage: "zh;q=0, zh-TW;q=0.5", country: "US" })).toBe("zh-Hant");
    expect(decideRootLocale({ acceptLanguage: "zh;q=0, en;q=0.1", country: "TW" })).toBe("en");
    // Cookie still wins.
    expect(decideRootLocale({ cookie: "zh-Hant", acceptLanguage: "zh;q=0" })).toBe("zh-Hant");
    expect([...excludedLocales("ja, zh-HK;q=0, en;q=0.000")].sort()).toEqual(["en", "zh-Hant"]);
    expect([...excludedLocales("ja, de;q=0")]).toEqual([]);
  });

  it("discards entries with malformed q values (RFC 9110 qvalue)", () => {
    for (const bad of ["abc", "-0.5", "1.5", "2", "0.1234", "1.001", "", ".5", "0.5x", "1e0", "0x1"]) {
      expect(parseAcceptLanguageEntries(`zh-TW;q=${bad}, en;q=0.2`), bad).toEqual([{ tag: "en", q: 0.2 }]);
    }
    for (const [good, q] of [["0", 0], ["0.", 0], ["0.5", 0.5], ["0.123", 0.123], ["1", 1], ["1.", 1], ["1.000", 1]] as const) {
      expect(parseAcceptLanguageEntries(`zh-TW;q=${good}`), good).toEqual([{ tag: "zh-tw", q }]);
    }
    expect(parseAcceptLanguageEntries("zh-TW; Q = 0.8")).toEqual([{ tag: "zh-tw", q: 0.8 }]);
    // A malformed q neither ranks nor excludes.
    expect(localeFromAcceptLanguage("zh-TW;q=1.5, en;q=0.2")).toBe("en");
    expect(decideRootLocale({ acceptLanguage: "ja, zh;q=-1", country: "TW" })).toBe("zh-Hant");
    expect(decideRootLocale({ acceptLanguage: "ja, en;q=abc" })).toBe("en");
  });

  it("exposes the cookie string and cache headers", () => {
    expect(localeCookieString("en")).toBe("fa_locale=en; path=/; max-age=31536000; SameSite=Lax");
    expect(ROOT_REDIRECT_HEADERS).toEqual({ Vary: "Accept-Language, Cookie", "Cache-Control": "private, no-store" });
  });
});

describe("EN copy hygiene", () => {
  it("has no CJK in EN channel fields, key rules or map labels", () => {
    for (const c of channels) {
      const en = [
        c.name.en,
        c.summary.en,
        c.targetAudience.en,
        ...c.promoRules.en,
        ...(c.antiRemovalTips.guidance?.en ?? []),
        ...(c.antiRemovalTips.dos?.en ?? []),
        ...(c.antiRemovalTips.donts?.en ?? []),
        ...c.caseStudies.flatMap((cs) => [cs.summary.en, cs.title?.en ?? "", cs.takeaway?.en ?? ""]),
        getKeyRuleLine(c, "en"),
        getMapShortName(c, "en"),
      ];
      for (const s of en) {
        expect(s, c.slug).not.toMatch(CJK);
        // PTT board tags are described in plain English, never romanized like "[Zizhi] (self-made)".
        expect(s, c.slug).not.toMatch(/\b(Guangxuan|Zizhi|Ruanjian|Kaifa|Shangye|Qingbao|Xinde)\b/);
      }
    }
  });

  it("threads-zh-indie-dev is a Threads channel in fold 1", () => {
    const t = channels.find((c) => c.slug === "threads-zh-indie-dev")!;
    expect(t.platform).toBe("threads");
    expect(t.tags).toContain("threads");
    expect(getMapFolds(channels)[0]).toContain(t);
  });

  it("metadata no longer claims FB groups, Discord, X or newsletters as covered channels", () => {
    const texts = (["zh-Hant", "en"] as const).flatMap((l) => {
      const d = getDictionary(l);
      return [d.site.description, d.site.tagline, d.seo.directoryDescription];
    });
    for (const t of texts) expect(t).not.toMatch(/FB 社團|Facebook|Discord|\bX\b|電子報|newsletter/i);
    // Only the site-level header; channel rule text (e.g. Show HN's "newsletters don't qualify") is real data.
    const header = generateLlmsTxt(channels).split("## Channels")[0];
    expect(header).not.toMatch(/FB 社團|Facebook|Discord|\bX\b|電子報|newsletter/i);
  });
});
