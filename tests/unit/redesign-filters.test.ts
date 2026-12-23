/** Filter parsing and serialization contracts. Playwright exercises the actual controls. */
import { describe, expect, it } from "vitest";
import { getAllChannels } from "@/lib/channels";
import {
  emptyFilterParams,
  filterChannels,
  hasActiveFilters,
  parseFilterParams,
  serializeFilterParams,
  type ChannelFilterParams,
} from "@/lib/channel-filters";

/**
 * The quick-start presets as rendered by DirectoryClient. The first chip is locale-specific
 * (pre-launch refinements, group 1.4): zh-Hant → region=zh-TW, en → audience=real-customers.
 * The legacy combined "Taiwan real customers" preset (audience + region) is no longer a chip.
 */
const SHARED = {
  mobileApp: "product=mobile-app",
  saasAi: "product=saas,ai-tool",
  freeOnly: "pricing=free",
} as const;
const PRESETS_BY_LOCALE = {
  "zh-Hant": { taiwanZh: "region=zh-TW", ...SHARED },
  en: { realCustomersOnly: "audience=real-customers", ...SHARED },
} as const;
const ALL_PRESETS = { ...PRESETS_BY_LOCALE["zh-Hant"], ...PRESETS_BY_LOCALE.en };

const canonical = (query: string) => serializeFilterParams(parseFilterParams(new URLSearchParams(query)));
const matches = (state: ChannelFilterParams, presetQuery: string) =>
  serializeFilterParams(state) === canonical(presetQuery);

describe("quick-start presets", () => {
  it.each(Object.entries(ALL_PRESETS))("%s serializes to its exact preset URL", (_, query) => {
    // URLSearchParams percent-encodes the comma; the decoded query is the preset verbatim.
    expect(decodeURIComponent(canonical(query))).toBe(query);
  });

  it("serializes saasAi with an encoded comma (what lands in the address bar)", () => {
    expect(canonical(SHARED.saasAi)).toBe("product=saas%2Cai-tool");
  });

  it("matches regardless of param order, repetition or value order", () => {
    const state = parseFilterParams(new URLSearchParams("pricing=free&region=zh-TW"));
    expect(matches(state, "region=zh-TW&pricing=free")).toBe(true);
    expect(matches(parseFilterParams(new URLSearchParams("product=ai-tool&product=saas")), SHARED.saasAi)).toBe(true);
    expect(matches(parseFilterParams(new URLSearchParams("product=ai-tool,saas,saas")), SHARED.saasAi)).toBe(true);
    expect(matches(parseFilterParams(new URLSearchParams("region=zh-TW&region=zh-TW")), ALL_PRESETS.taiwanZh)).toBe(true);
  });

  it("does not match when any extra filter or query is applied", () => {
    const base = parseFilterParams(new URLSearchParams(SHARED.freeOnly));
    expect(matches(base, SHARED.freeOnly)).toBe(true);
    expect(matches({ ...base, q: "ptt" }, SHARED.freeOnly)).toBe(false);
    expect(matches({ ...base, platform: ["forum"] }, SHARED.freeOnly)).toBe(false);
    expect(matches({ ...base, pricing: ["free", "paid"] }, SHARED.freeOnly)).toBe(false);
    // The old combined preset state no longer matches either single-facet first chip.
    const combined = parseFilterParams(new URLSearchParams("audience=real-customers&region=zh-TW"));
    expect(matches(combined, ALL_PRESETS.taiwanZh)).toBe(false);
    expect(matches(combined, ALL_PRESETS.realCustomersOnly)).toBe(false);
  });

  it("does not match a subset of a multi-value preset", () => {
    expect(matches(parseFilterParams(new URLSearchParams("product=saas")), SHARED.saasAi)).toBe(false);
  });

  it.each(Object.entries(PRESETS_BY_LOCALE))(
    "%s: at most one preset matches any state, and the empty state matches none",
    (_, presets) => {
      const queries = Object.values(presets);
      expect(queries).toHaveLength(4);
      expect(queries.filter((q) => matches(emptyFilterParams(), q))).toEqual([]);
      for (const q of queries) {
        const state = parseFilterParams(new URLSearchParams(q));
        expect(queries.filter((other) => matches(state, other))).toEqual([q]);
        expect(hasActiveFilters(state)).toBe(true);
      }
    },
  );

  it("every preset narrows to a non-empty set of real channels", () => {
    const channels = getAllChannels();
    const count = (q: string) => filterChannels(channels, parseFilterParams(new URLSearchParams(q))).length;
    // Hand-checked against data/channels/*.json.
    expect(count(ALL_PRESETS.taiwanZh)).toBe(9);
    expect(count(ALL_PRESETS.realCustomersOnly)).toBe(9);
    expect(count(SHARED.mobileApp)).toBe(13);
    expect(count(SHARED.saasAi)).toBe(26);
    expect(count(SHARED.freeOnly)).toBe(20);
  });
});

describe("filter URL round trips", () => {
  it("preserves a single audience alongside the region", () => {
    expect(canonical("region=zh-TW&audience=builders")).toBe("audience=builders&region=zh-TW");
  });

  it("omits empty audience values while retaining search and pricing", () => {
    expect(canonical("audience=&pricing=free&q=ptt")).toBe("q=ptt&pricing=free");
  });

  it("keeps search and audience separate from the five advanced facets", () => {
    expect(parseFilterParams(new URLSearchParams("q=ptt&audience=builders"))).toEqual({
      ...emptyFilterParams(), q: "ptt", audienceType: ["builders"],
    });
  });

  it("preserves valid selections across all facets and drops unknown values", () => {
    expect(canonical("product=saas,ai-tool,bogus&region=zh-TW&pricing=free&promo=high&platform=forum,reddit"))
      .toBe("platform=reddit%2Cforum&product=saas%2Cai-tool&region=zh-TW&pricing=free&promo=high");
  });
});

describe("hero metrics (computed from data)", () => {
  it("counts 27 channels, 9 real-customer (Future Tools calibrated to mixed), 9 Taiwan / zh-Hant", () => {
    const channels = getAllChannels();
    expect(channels).toHaveLength(27);
    expect(channels.filter((c) => c.audienceType === "real-customers")).toHaveLength(9);
    expect(channels.filter((c) => c.localeRegion !== "global-en")).toHaveLength(9);
  });
});
