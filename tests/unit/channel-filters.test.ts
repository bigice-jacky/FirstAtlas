import { describe, expect, it } from "vitest";
import {
  emptyFilterParams,
  filterChannels,
  getQuickFilterCounts,
  matchesQuery,
  parseFilterParams,
  serializeFilterParams,
  type ChannelFilterParams,
} from "@/lib/channel-filters";
import { makeChannel } from "./fixtures";

function params(overrides: Partial<ChannelFilterParams>): ChannelFilterParams {
  return { ...emptyFilterParams(), ...overrides };
}

describe("parseFilterParams / serializeFilterParams", () => {
  it("returns empty params for empty input", () => {
    expect(parseFilterParams(null)).toEqual(emptyFilterParams());
    expect(parseFilterParams(new URLSearchParams())).toEqual(emptyFilterParams());
    expect(serializeFilterParams(emptyFilterParams())).toBe("");
  });

  it("collapses double spaces and trims q", () => {
    const parsed = parseFilterParams(new URLSearchParams("q=%20%20ios%20%20%20app%20"));
    expect(parsed.q).toBe("ios app");
    expect(serializeFilterParams(parsed)).toBe("q=ios+app");
  });

  it("accepts repeated and comma-separated params equivalently", () => {
    const repeated = parseFilterParams(new URLSearchParams("platform=reddit&platform=forum"));
    const comma = parseFilterParams(new URLSearchParams("platform=forum,reddit"));
    expect(repeated.platform).toEqual(["reddit", "forum"]);
    expect(comma).toEqual(repeated);
  });

  it("accepts a record input with arrays", () => {
    const parsed = parseFilterParams({ audience: ["builders", "real-customers"], region: "zh-TW" });
    expect(parsed.audienceType).toEqual(["real-customers", "builders"]);
    expect(parsed.localeRegion).toEqual(["zh-TW"]);
  });

  it("ignores unknown values, unknown keys and duplicates", () => {
    const parsed = parseFilterParams(
      new URLSearchParams("audience=aliens,builders,builders&platform=myspace&foo=bar&pricing=,free,"),
    );
    expect(parsed).toEqual(params({ audienceType: ["builders"], pricing: ["free"] }));
  });

  it("serializes with canonical keys and enum order", () => {
    const qs = serializeFilterParams(
      params({ q: "x", audienceType: ["builders", "real-customers"], localeRegion: ["global-en", "zh-TW"] }),
    );
    expect(qs).toBe("q=x&audience=real-customers%2Cbuilders&region=zh-TW%2Cglobal-en");
  });

  it.each([
    "q=%20%20ios%20%20app&audience=real-customers&region=zh-TW",
    "platform=reddit&platform=forum&product=saas,ai-tool",
    "audience=nope&promo=strict,high&pricing=freemium",
    "q=%E7%A4%BE%E7%BE%A4%20%20%E5%B7%A5%E5%85%B7",
    "",
  ])("round-trips idempotently: %s", (qs) => {
    const once = parseFilterParams(new URLSearchParams(qs));
    const serialized = serializeFilterParams(once);
    const twice = parseFilterParams(new URLSearchParams(serialized));
    expect(twice).toEqual(once);
    expect(serializeFilterParams(twice)).toBe(serialized);
  });
});

describe("filterChannels", () => {
  const a = makeChannel({
    slug: "a",
    name: { zhHant: "蘋果論壇", en: "Apple Forum" },
    audienceType: "real-customers",
    platform: "forum",
    productTypes: ["mobile-app"],
    localeRegion: "zh-TW",
    pricing: "free",
  });
  const b = makeChannel({
    slug: "b",
    name: { zhHant: "開發者社群", en: "Builder Reddit" },
    audienceType: "builders",
    platform: "reddit",
    productTypes: ["saas", "devtool"],
    localeRegion: "global-en",
    pricing: "free",
  });
  const c = makeChannel({
    slug: "c",
    name: { zhHant: "雙語目錄", en: "Bilingual Directory" },
    audienceType: "mixed",
    platform: "directory",
    productTypes: ["ai-tool"],
    localeRegion: "both",
    pricing: "paid",
  });
  const all = [a, b, c];
  const slugs = (p: Partial<ChannelFilterParams>) => filterChannels(all, params(p)).map((x) => x.slug);

  it("returns everything with no filters", () => {
    expect(slugs({})).toEqual(["a", "b", "c"]);
  });

  it("ORs values within a facet", () => {
    expect(slugs({ audienceType: ["real-customers", "builders"] })).toEqual(["a", "b"]);
    expect(slugs({ productType: ["devtool", "ai-tool"] })).toEqual(["b", "c"]);
  });

  it("ANDs across facets", () => {
    expect(slugs({ pricing: ["free"], platform: ["reddit"] })).toEqual(["b"]);
    expect(slugs({ audienceType: ["real-customers"], localeRegion: ["global-en"] })).toEqual([]);
  });

  it("matches `both` region channels for zh-TW and global-en", () => {
    expect(slugs({ localeRegion: ["zh-TW"] })).toEqual(["a", "c"]);
    expect(slugs({ localeRegion: ["global-en"] })).toEqual(["b", "c"]);
    expect(slugs({ localeRegion: ["both"] })).toEqual(["c"]);
  });

  it("searches case-insensitively in both languages", () => {
    expect(slugs({ q: "APPLE" })).toEqual(["a"]);
    expect(slugs({ q: "蘋果" })).toEqual(["a"]);
    expect(slugs({ q: "bilingual 目錄" })).toEqual(["c"]);
    expect(slugs({ q: "builder  reddit" })).toEqual(["b"]);
    expect(slugs({ q: "apple reddit" })).toEqual([]);
  });

  it("matchesQuery treats empty/whitespace query as match-all", () => {
    expect(matchesQuery(a, "   ")).toBe(true);
  });
});

describe("getQuickFilterCounts", () => {
  const twReal = makeChannel({
    slug: "tw-real",
    audienceType: "real-customers",
    localeRegion: "zh-TW",
    name: { zhHant: "台灣板", en: "Taiwan Board" },
  });
  const twBuild = makeChannel({
    slug: "tw-build",
    audienceType: "builders",
    localeRegion: "zh-TW",
    name: { zhHant: "台灣同業", en: "Taiwan Builders" },
  });
  const globalReal = makeChannel({
    slug: "global-real",
    audienceType: "real-customers",
    localeRegion: "global-en",
    name: { zhHant: "全球客戶", en: "Global Customers" },
    summary: { zhHant: "iOS 工具", en: "iOS tools" },
  });
  const all = [twReal, twBuild, globalReal];

  it("returns unfiltered totals when nothing is selected", () => {
    expect(getQuickFilterCounts(all, emptyFilterParams())).toEqual({
      all: 3,
      realCustomers: 2,
      mixed: 0,
      builders: 1,
      taiwan: 2,
    });
  });

  it("updates audience counts after Taiwan is selected", () => {
    const counts = getQuickFilterCounts(all, params({ localeRegion: ["zh-TW"] }));
    expect(counts.realCustomers).toBe(1);
    expect(counts.builders).toBe(1);
    expect(counts.taiwan).toBe(2);
    expect(counts.all).toBe(3);
  });

  it("updates Taiwan and audience counts after a keyword search", () => {
    const counts = getQuickFilterCounts(all, params({ q: "iOS", localeRegion: ["zh-TW"] }));
    expect(counts.taiwan).toBe(0);
    expect(counts.realCustomers).toBe(0);
    expect(counts.all).toBe(3);
  });
});
