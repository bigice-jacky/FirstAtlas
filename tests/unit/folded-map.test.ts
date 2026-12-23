/** Plan B "摺頁地圖" (Folded Map) helpers: real-data contracts plus edge cases. */
import { describe, expect, it } from "vitest";
import { compareChannels } from "@/lib/channel-filters";
import { getAllChannels } from "@/lib/channels";
import {
  classifyFold,
  getChannelFoldIndex,
  getDirectoryStats,
  getKeyRuleLine,
  getMapFolds,
  getMapShortName,
  getSameFoldNeighbors,
  hasRealCaseStudy,
  isKeyPromoRule,
} from "@/lib/folded-map";
import type { Channel } from "@/lib/schema";
import { makeChannel } from "./fixtures";

const channels = getAllChannels();
const bySlug = (slug: string) => {
  const c = channels.find((ch) => ch.slug === slug);
  if (!c) throw new Error(`missing channel ${slug}`);
  return c;
};
/** Bypasses schema validation, e.g. for camelCase prototype-key slugs like "toString". */
const withSlug = (slug: string, base: Channel = makeChannel()): Channel => ({ ...base, slug });

const TAIWAN_SLUGS = [
  "ptt-ios",
  "ptt-android",
  "ptt-mac",
  "ptt-ezsoft",
  "ptt-soft-job",
  "indie-hackers-taiwan",
  "ithome-ithome-helper",
  "threads-zh-indie-dev",
  "vocus-indie-dev-tag",
];
const DIRECTORY_SLUGS = [
  "product-hunt",
  "betalist",
  "alternativeto",
  "theresanaiforthat",
  "future-tools",
  "microlaunch",
  "uneed",
  "devhunt",
  "fazier",
];
const COMMUNITY_SLUGS = [
  "reddit-iosapps",
  "reddit-macapps",
  "reddit-smallbusiness",
  "hacker-news-show-hn",
  "indie-hackers",
  "peerlist-launchpad",
  "reddit-sideproject",
  "reddit-saas",
  "reddit-vibecoding",
];
const SOURCED_SLUGS = [
  "ptt-ios",
  "ptt-android",
  "ptt-mac",
  "ptt-ezsoft",
  "ptt-soft-job",
  "product-hunt",
  "hacker-news-show-hn",
  "theresanaiforthat",
  "fazier",
  "reddit-macapps",
].sort();

describe("hasRealCaseStudy", () => {
  it("is true exactly for the 10 channels with a sourced case study", () => {
    expect(channels.filter(hasRealCaseStudy).map((c) => c.slug).sort()).toEqual(SOURCED_SLUGS);
    expect(channels.filter((c) => !hasRealCaseStudy(c))).toHaveLength(17);
  });

  it("requires a non-empty sourceUrl on at least one study", () => {
    expect(hasRealCaseStudy({ ...makeChannel(), caseStudies: [] })).toBe(false);
    expect(hasRealCaseStudy(makeChannel({ caseStudies: [{ summary: { zhHant: "案例", en: "Case" } }] }))).toBe(false);
    const sourced = makeChannel({
      caseStudies: [
        { summary: { zhHant: "無來源", en: "No source" } },
        { summary: { zhHant: "有來源", en: "Sourced" }, sourceUrl: "https://example.com/post" },
      ],
    });
    expect(hasRealCaseStudy(sourced)).toBe(true);
    const blank: Channel = { ...makeChannel(), caseStudies: [{ summary: { zhHant: "x", en: "x" }, isExample: false, sourceUrl: "" }] };
    expect(hasRealCaseStudy(blank)).toBe(false);
  });
});

describe("getDirectoryStats", () => {
  it("matches the real data counts", () => {
    expect(getDirectoryStats(channels)).toEqual({
      total: 27,
      taiwan: 9,
      globalEn: 18,
      realCustomers: 9,
      mixed: 6,
      builders: 12,
      withCaseStudy: 10,
      withoutCaseStudy: 17,
      latestVerifiedDate: channels.map((c) => c.lastVerifiedAt).sort().at(-1),
    });
  });

  it("counts are internally consistent", () => {
    const s = getDirectoryStats(channels);
    expect(s.realCustomers + s.mixed + s.builders).toBe(s.total);
    expect(s.taiwan + s.globalEn).toBe(s.total);
    expect(s.withCaseStudy + s.withoutCaseStudy).toBe(s.total);
    expect(s.latestVerifiedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("returns zeros and a null date for an empty list", () => {
    expect(getDirectoryStats([])).toEqual({
      total: 0,
      realCustomers: 0,
      mixed: 0,
      builders: 0,
      taiwan: 0,
      globalEn: 0,
      withCaseStudy: 0,
      withoutCaseStudy: 0,
      latestVerifiedDate: null,
    });
  });

  it("treats zh-TW and both as Taiwan, and picks the latest date", () => {
    const s = getDirectoryStats([
      makeChannel({ slug: "a", localeRegion: "zh-TW", lastVerifiedAt: "2026-01-02" }),
      makeChannel({ slug: "b", localeRegion: "both", audienceType: "mixed", lastVerifiedAt: "2026-03-04" }),
      makeChannel({ slug: "c", localeRegion: "global-en", audienceType: "builders", lastVerifiedAt: "2025-12-31" }),
    ]);
    expect(s).toMatchObject({ total: 3, taiwan: 2, globalEn: 1, realCustomers: 1, mixed: 1, builders: 1 });
    expect(s.latestVerifiedDate).toBe("2026-03-04");
  });
});

describe("getMapFolds", () => {
  const folds = getMapFolds(channels);

  it("fold 1 holds the 9 Taiwan channels in template order", () => {
    expect(folds[0].map((c) => c.slug)).toEqual(TAIWAN_SLUGS);
    expect(folds[0].every((c) => c.localeRegion !== "global-en")).toBe(true);
  });

  it("fold 2 holds the 9 global directories and fold 3 the 9 global communities, in template order", () => {
    expect(folds[1].map((c) => c.slug)).toEqual(DIRECTORY_SLUGS);
    expect(folds[2].map((c) => c.slug)).toEqual(COMMUNITY_SLUGS);
    expect(folds[1].every((c) => c.localeRegion === "global-en" && c.platform === "directory")).toBe(true);
    expect(folds[2].every((c) => c.localeRegion === "global-en" && c.platform !== "directory")).toBe(true);
  });

  it("contains every channel exactly once", () => {
    const slugs = folds.flat().map((c) => c.slug);
    expect(slugs).toHaveLength(27);
    expect(new Set(slugs)).toEqual(new Set(channels.map((c) => c.slug)));
  });

  it("does not mutate or depend on input order", () => {
    const reversed = [...channels].reverse();
    const snapshot = reversed.map((c) => c.slug);
    expect(getMapFolds(reversed).map((f) => f.map((c) => c.slug))).toEqual(folds.map((f) => f.map((c) => c.slug)));
    expect(reversed.map((c) => c.slug)).toEqual(snapshot);
  });

  it("returns three empty folds for an empty list", () => {
    expect(getMapFolds([])).toEqual([[], [], []]);
  });

  it("classifies unknown slugs from data fields and appends them after the template order", () => {
    const extraTw = makeChannel({ slug: "zz-new-tw", localeRegion: "both" });
    const extraDir = makeChannel({ slug: "aa-new-dir", localeRegion: "global-en", platform: "directory" });
    const extraCommunity = makeChannel({ slug: "aa-new-discord", localeRegion: "global-en", platform: "discord" });
    const [tw, g1, g2] = getMapFolds([...channels, extraTw, extraDir, extraCommunity]);
    expect(tw.map((c) => c.slug)).toEqual([...TAIWAN_SLUGS, "zz-new-tw"]);
    expect(g1.map((c) => c.slug)).toEqual([...DIRECTORY_SLUGS, "aa-new-dir"]);
    expect(g2.map((c) => c.slug)).toEqual([...COMMUNITY_SLUGS, "aa-new-discord"]);
    // A Taiwan-side directory still belongs to fold 1.
    expect(classifyFold(makeChannel({ localeRegion: "zh-TW", platform: "directory" }))).toBe(1);
  });

  it("orders multiple unknown slugs deterministically via compareChannels within each global fold", () => {
    const known = [bySlug("product-hunt"), bySlug("betalist")];
    const NEW = "2026-12-20";
    const OLD = "2026-01-01";
    // Expected compareChannels order: audience (real → mixed → builders), then lastVerifiedAt desc, then slug asc.
    const unknown = [
      // First three are directories (fold 2), the rest discussion communities (fold 3).
      makeChannel({ slug: "u-real-tie-a", audienceType: "real-customers", localeRegion: "global-en", platform: "directory", lastVerifiedAt: NEW }),
      makeChannel({ slug: "u-real-tie-b", audienceType: "real-customers", localeRegion: "global-en", platform: "directory", lastVerifiedAt: NEW }),
      makeChannel({ slug: "u-real-old", audienceType: "real-customers", localeRegion: "global-en", platform: "directory", lastVerifiedAt: OLD }),
      makeChannel({ slug: "u-mix-new", audienceType: "mixed", localeRegion: "global-en", platform: "reddit", lastVerifiedAt: NEW }),
      makeChannel({ slug: "u-mix-old", audienceType: "mixed", localeRegion: "global-en", platform: "community", lastVerifiedAt: OLD }),
      makeChannel({ slug: "u-build-tie-a", audienceType: "builders", localeRegion: "global-en", platform: "reddit", lastVerifiedAt: NEW }),
      makeChannel({ slug: "u-build-tie-b", audienceType: "builders", localeRegion: "global-en", platform: "forum", lastVerifiedAt: NEW }),
    ];
    const expectedUnknown = unknown.map((c) => c.slug);
    // Sanity: the fixture list really is in compareChannels order.
    expect([...unknown].sort(compareChannels).map((c) => c.slug)).toEqual(expectedUnknown);

    const inputs = [
      [...unknown].reverse().concat(known),
      [...known.slice().reverse(), ...unknown.slice().reverse()],
      [unknown[3], unknown[6], known[1], unknown[0], unknown[5], known[0], unknown[2], unknown[4], unknown[1]],
    ];
    for (const input of inputs) {
      const [tw, g1, g2] = getMapFolds(input);
      expect(tw).toEqual([]);
      // Template slugs first, then unknowns in compareChannels order, each within its own fold.
      expect(g1.map((c) => c.slug)).toEqual(["product-hunt", "betalist", ...expectedUnknown.slice(0, 3)]);
      expect(g2.map((c) => c.slug)).toEqual(expectedUnknown.slice(3));
      for (const c of unknown) {
        expect(getChannelFoldIndex(c.slug, input)).toBe(expectedUnknown.indexOf(c.slug) < 3 ? 2 : 3);
      }
    }

    // Unknown Taiwan-side channels sort the same way and never leak into the global folds.
    const twUnknown = [
      makeChannel({ slug: "t-build", audienceType: "builders", localeRegion: "zh-TW", lastVerifiedAt: NEW }),
      makeChannel({ slug: "t-real-old", audienceType: "real-customers", localeRegion: "both", lastVerifiedAt: OLD }),
      makeChannel({ slug: "t-real-new", audienceType: "real-customers", localeRegion: "zh-TW", lastVerifiedAt: NEW }),
    ];
    const [tw] = getMapFolds([...twUnknown, bySlug("ptt-mac"), bySlug("ptt-ios")]);
    expect(tw.map((c) => c.slug)).toEqual(["ptt-ios", "ptt-mac", "t-real-new", "t-real-old", "t-build"]);
  });

  it("handles sparse folds (a single global channel leaves the other folds empty)", () => {
    const dir = makeChannel({ slug: "solo", localeRegion: "global-en", platform: "directory" });
    expect(getMapFolds([dir]).map((f) => f.map((c) => c.slug))).toEqual([[], ["solo"], []]);
    const community = makeChannel({ slug: "solo", localeRegion: "global-en", platform: "reddit" });
    expect(getMapFolds([community]).map((f) => f.map((c) => c.slug))).toEqual([[], [], ["solo"]]);
  });
});

describe("classifyFold", () => {
  it("classifies by market and channel type", () => {
    for (const slug of TAIWAN_SLUGS) expect(classifyFold(bySlug(slug)), slug).toBe(1);
    for (const slug of DIRECTORY_SLUGS) expect(classifyFold(bySlug(slug)), slug).toBe(2);
    for (const slug of COMMUNITY_SLUGS) expect(classifyFold(bySlug(slug)), slug).toBe(3);
    expect(classifyFold(makeChannel({ localeRegion: "both", platform: "directory" }))).toBe(1);
    expect(classifyFold(makeChannel({ localeRegion: "zh-TW", platform: "directory" }))).toBe(1);
    expect(classifyFold(makeChannel({ localeRegion: "global-en", platform: "directory" }))).toBe(2);
    expect(classifyFold(makeChannel({ localeRegion: "global-en", platform: "threads" }))).toBe(3);
    expect(classifyFold(makeChannel({ localeRegion: "global-en", platform: "media" }))).toBe(3);
  });
});

describe("getChannelFoldIndex", () => {
  it("maps real channels to their folds", () => {
    expect(getChannelFoldIndex("ptt-ios", channels)).toBe(1);
    expect(getChannelFoldIndex("vocus-indie-dev-tag", channels)).toBe(1);
    expect(getChannelFoldIndex("product-hunt", channels)).toBe(2);
    expect(getChannelFoldIndex("devhunt", channels)).toBe(2);
    expect(getChannelFoldIndex("fazier", channels)).toBe(2);
    expect(getChannelFoldIndex("threads-zh-indie-dev", channels)).toBe(1);
    expect(getChannelFoldIndex("hacker-news-show-hn", channels)).toBe(3);
    expect(getChannelFoldIndex("peerlist-launchpad", channels)).toBe(3);
    expect(getChannelFoldIndex("reddit-macapps", channels)).toBe(3);
    const counts = [1, 2, 3].map((n) => channels.filter((c) => getChannelFoldIndex(c.slug, channels) === n).length);
    expect(counts).toEqual([9, 9, 9]);
  });

  it("returns null for unknown slugs, prototype keys and an empty list", () => {
    for (const slug of ["does-not-exist", "", "constructor", "toString", "__proto__", "hasOwnProperty"]) {
      expect(getChannelFoldIndex(slug, channels), slug).toBeNull();
    }
    expect(getChannelFoldIndex("ptt-ios", [])).toBeNull();
  });
});

describe("getSameFoldNeighbors", () => {
  it("returns up to 3 neighbors from the same fold only, never the channel itself", () => {
    for (const c of channels) {
      const fold = getChannelFoldIndex(c.slug, channels);
      const neighbors = getSameFoldNeighbors(c, channels);
      expect(neighbors.length, c.slug).toBe(3);
      expect(neighbors.map((n) => n.slug), c.slug).not.toContain(c.slug);
      expect(new Set(neighbors.map((n) => n.slug)).size, c.slug).toBe(neighbors.length);
      for (const n of neighbors) expect(getChannelFoldIndex(n.slug, channels), `${c.slug} → ${n.slug}`).toBe(fold);
    }
  });

  it("ptt-ios (fold 1) and product-hunt (fold 2) neighbors", () => {
    expect(getSameFoldNeighbors(bySlug("ptt-ios"), channels).map((c) => c.slug)).toEqual([
      "ptt-android",
      "ptt-mac",
      "threads-zh-indie-dev",
    ]);
    expect(getSameFoldNeighbors(bySlug("product-hunt"), channels).map((c) => c.slug)).toEqual([
      "betalist",
      "alternativeto",
      "uneed",
    ]);
  });

  it("fold 3 (global communities) neighbors stay in fold 3", () => {
    expect(getSameFoldNeighbors(bySlug("reddit-macapps"), channels).map((c) => c.slug)).toEqual([
      "reddit-iosapps",
      "reddit-sideproject",
      "reddit-vibecoding",
    ]);
    expect(getSameFoldNeighbors(bySlug("hacker-news-show-hn"), channels).map((c) => c.slug)).toEqual([
      "indie-hackers",
      "peerlist-launchpad",
      "reddit-saas",
    ]);
    // Fold 2 neighbors are directories only, never communities.
    for (const n of getSameFoldNeighbors(bySlug("fazier"), channels)) expect(n.platform, n.slug).toBe("directory");
  });

  it("honours the limit", () => {
    expect(getSameFoldNeighbors(bySlug("ptt-ios"), channels, 1)).toHaveLength(1);
    expect(getSameFoldNeighbors(bySlug("ptt-ios"), channels, 8)).toHaveLength(8);
    expect(getSameFoldNeighbors(bySlug("ptt-ios"), channels, 50)).toHaveLength(8);
    expect(getSameFoldNeighbors(bySlug("ptt-ios"), channels, 0)).toEqual([]);
    expect(getSameFoldNeighbors(bySlug("ptt-ios"), channels, -1)).toEqual([]);
  });

  it("returns [] for an unknown channel, prototype-key slugs or an empty list", () => {
    expect(getSameFoldNeighbors(makeChannel({ slug: "not-in-list" }), channels)).toEqual([]);
    expect(getSameFoldNeighbors(makeChannel({ slug: "constructor" }), channels)).toEqual([]);
    expect(getSameFoldNeighbors(withSlug("toString"), channels)).toEqual([]);
    expect(getSameFoldNeighbors(bySlug("ptt-ios"), [])).toEqual([]);
  });

  it("does not top up a sparse fold from other folds", () => {
    const tw = makeChannel({ slug: "tw-a", localeRegion: "zh-TW" });
    const tw2 = makeChannel({ slug: "tw-b", localeRegion: "zh-TW" });
    const globals = ["g-a", "g-b", "g-c", "g-d"].map((slug, i) =>
      makeChannel({ slug, localeRegion: "global-en", platform: i < 2 ? "directory" : "reddit" }),
    );
    const list = [tw, tw2, ...globals];
    expect(getSameFoldNeighbors(tw, list).map((c) => c.slug)).toEqual(["tw-b"]);
    expect(getSameFoldNeighbors(tw, [tw, ...globals])).toEqual([]);
    // Fold 2 = g-a, g-b; fold 3 = g-c, g-d.
    expect(getSameFoldNeighbors(globals[0], list).map((c) => c.slug)).toEqual(["g-b"]);
    expect(getSameFoldNeighbors(globals[3], list).map((c) => c.slug)).toEqual(["g-c"]);
  });
});

describe("getMapShortName", () => {
  it("uses curated overrides for long names", () => {
    expect(getMapShortName(bySlug("hacker-news-show-hn"), "en")).toBe("Hacker News · Show HN");
    expect(getMapShortName(bySlug("theresanaiforthat"), "zh-Hant")).toBe("There's An AI For That");
    expect(getMapShortName(bySlug("ithome-ithome-helper"), "zh-Hant")).toBe("iT 邦幫忙");
    expect(getMapShortName(bySlug("ithome-ithome-helper"), "en")).toBe("iT Help (iThome)");
    expect(getMapShortName(bySlug("vocus-indie-dev-tag"), "zh-Hant")).toBe("方格子 #獨立開發");
    expect(getMapShortName(bySlug("ptt-ezsoft"), "en")).toBe("PTT EZsoft board");
  });

  it("falls back to the localized name", () => {
    expect(getMapShortName(bySlug("ptt-ios"), "zh-Hant")).toBe("PTT iOS 板");
    expect(getMapShortName(bySlug("ptt-ios"), "en")).toBe("PTT iOS board");
    expect(getMapShortName(bySlug("product-hunt"), "en")).toBe("Product Hunt");
  });

  it("strips noise suffixes and trims", () => {
    const c = makeChannel({ slug: "noisy", name: { zhHant: "  某平台 (TAAFT) ", en: "Some Site (TAAFT)" } });
    expect(getMapShortName(c, "zh-Hant")).toBe("某平台");
    expect(getMapShortName(c, "en")).toBe("Some Site");
  });

  it("returns a non-empty label without noise for every real channel in both locales", () => {
    for (const c of channels) {
      for (const locale of ["zh-Hant", "en"] as const) {
        const name = getMapShortName(c, locale);
        expect(name.length, `${c.slug}/${locale}`).toBeGreaterThan(0);
        expect(name, `${c.slug}/${locale}`).toBe(name.trim());
        expect(name).not.toContain("(TAAFT)");
      }
    }
  });

  it("does not resolve prototype-key slugs to Object.prototype members", () => {
    const name = { zhHant: "建構子", en: "Constructor Channel" };
    expect(getMapShortName(makeChannel({ slug: "constructor", name }), "en")).toBe("Constructor Channel");
    expect(getMapShortName(withSlug("toString", makeChannel({ name })), "zh-Hant")).toBe("建構子");
    expect(getMapShortName(withSlug("__proto__", makeChannel({ name })), "en")).toBe("Constructor Channel");
  });
});

describe("isKeyPromoRule", () => {
  it("flags the Monday rule on ptt-ios in both locales", () => {
    const c = bySlug("ptt-ios");
    expect(c.promoRules.zhHant.filter((r) => isKeyPromoRule("ptt-ios", r))).toHaveLength(1);
    expect(c.promoRules.en.filter((r) => isKeyPromoRule("ptt-ios", r))).toHaveLength(1);
    expect(isKeyPromoRule("ptt-ios", c.promoRules.zhHant[1])).toBe(true);
    expect(isKeyPromoRule("ptt-ios", c.promoRules.en[0])).toBe(false);
  });

  it("is false for channels without a picker, unknown and prototype-key slugs", () => {
    expect(isKeyPromoRule("product-hunt", "Posting on Monday")).toBe(false);
    expect(isKeyPromoRule("does-not-exist", "週一")).toBe(false);
    for (const slug of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
      expect(isKeyPromoRule(slug, "Monday 週一"), slug).toBe(false);
    }
  });

  it("marks no rule as key on any channel other than ptt-ios", () => {
    for (const c of channels.filter((ch) => ch.slug !== "ptt-ios")) {
      expect([...c.promoRules.zhHant, ...c.promoRules.en].some((r) => isKeyPromoRule(c.slug, r)), c.slug).toBe(false);
    }
  });
});

describe("getKeyRuleLine", () => {
  it("uses curated lines for real channels", () => {
    expect(getKeyRuleLine(bySlug("ptt-ios"), "zh-Hant")).toBe("[廣宣] 只在「週一」開放，非開放日退文並水桶 30 日");
    expect(getKeyRuleLine(bySlug("ptt-ios"), "en")).toBe("Promo-category posts on Mondays only; other days get a 30-day ban");
    expect(getKeyRuleLine(bySlug("product-hunt"), "zh-Hant")).toBe("必須用個人帳號發表；禁止購買或刷票");
  });

  it("returns a non-empty, single-line rule for every real channel in both locales", () => {
    for (const c of channels) {
      for (const locale of ["zh-Hant", "en"] as const) {
        const line = getKeyRuleLine(c, locale);
        expect(line.length, `${c.slug}/${locale}`).toBeGreaterThan(0);
        expect(line, `${c.slug}/${locale}`).not.toContain("\n");
      }
    }
  });

  it("derives a line for uncurated slugs: strips the source prefix and keeps the first sentence", () => {
    const c = makeChannel({
      slug: "new-forum",
      promoRules: {
        zhHant: ["板規（2026-12 查閱）：每週只能發一次宣傳文。違者退文。", "第二條"],
        en: ["Rules (checked Dec 2026): only one promo post per week. Violations are removed.", "Second"],
      },
    });
    expect(getKeyRuleLine(c, "zh-Hant")).toBe("每週只能發一次宣傳文");
    expect(getKeyRuleLine(c, "en")).toBe("Only one promo post per week");
  });

  it("keeps a content colon that is not a source citation", () => {
    const c = makeChannel({ slug: "packs", promoRules: { zhHant: ["方案：只有付費"], en: ["Lists only paid packs: no free tier."] } });
    expect(getKeyRuleLine(c, "zh-Hant")).toBe("方案：只有付費");
    expect(getKeyRuleLine(c, "en")).toBe("Lists only paid packs: no free tier");
  });

  it("returns an empty string when there are no rules", () => {
    const c: Channel = { ...makeChannel({ slug: "empty-rules" }), promoRules: { zhHant: [], en: [] } };
    expect(getKeyRuleLine(c, "zh-Hant")).toBe("");
    expect(getKeyRuleLine(c, "en")).toBe("");
  });

  it("does not resolve prototype-key slugs to Object.prototype members", () => {
    const rules = { zhHant: ["只能在週末發文"], en: ["post on weekends only"] };
    expect(getKeyRuleLine(makeChannel({ slug: "constructor", promoRules: rules }), "zh-Hant")).toBe("只能在週末發文");
    expect(getKeyRuleLine(withSlug("toString", makeChannel({ promoRules: rules })), "en")).toBe("Post on weekends only");
  });
});
