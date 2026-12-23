import { describe, expect, it } from "vitest";
import {
  SUPPORTED_LOCALES,
  formatVerifiedDate,
  getDictionary,
  isValidLocale,
  pickLocalized,
  pickLocalizedList,
} from "@/lib/i18n";
import {
  AUDIENCE_TYPES,
  LOCALE_REGIONS,
  PLATFORMS,
  PRICING_TYPES,
  PRODUCT_TYPES,
  PROMO_FRIENDLINESS,
} from "@/lib/schema";

describe("isValidLocale", () => {
  it("accepts supported locales", () => {
    expect(isValidLocale("zh-Hant")).toBe(true);
    expect(isValidLocale("en")).toBe(true);
  });

  it.each(["zh-hant", "zh-TW", "EN", "fr", "", null, undefined, 1, {}])("rejects %j", (value) => {
    expect(isValidLocale(value)).toBe(false);
  });
});

describe("pickLocalized / pickLocalizedList", () => {
  it("selects the matching language", () => {
    const text = { zhHant: "中文", en: "English" };
    expect(pickLocalized(text, "zh-Hant")).toBe("中文");
    expect(pickLocalized(text, "en")).toBe("English");
    const list = { zhHant: ["一", "二"], en: ["one", "two"] };
    expect(pickLocalizedList(list, "zh-Hant")).toEqual(["一", "二"]);
    expect(pickLocalizedList(list, "en")).toEqual(["one", "two"]);
  });
});

describe("formatVerifiedDate", () => {
  it("formats in each locale independent of timezone", () => {
    expect(formatVerifiedDate("2026-12-01", "en")).toBe("Dec 1, 2026");
    expect(formatVerifiedDate("2026-12-01", "zh-Hant")).toBe("2026年12月1日");
    expect(formatVerifiedDate("2026-01-31", "en")).toBe("Jan 31, 2026");
  });

  it("returns non-ISO input unchanged", () => {
    expect(formatVerifiedDate("yesterday", "en")).toBe("yesterday");
    expect(formatVerifiedDate("2026/12/01", "zh-Hant")).toBe("2026/12/01");
  });
});

describe("dictionary enum labels", () => {
  const enums = {
    audienceType: AUDIENCE_TYPES,
    platform: PLATFORMS,
    productType: PRODUCT_TYPES,
    localeRegion: LOCALE_REGIONS,
    pricing: PRICING_TYPES,
    promoFriendliness: PROMO_FRIENDLINESS,
  } as const;

  it("includes the newer enum values", () => {
    expect(PRODUCT_TYPES).toContain("content-creator");
    expect(PLATFORMS).toEqual(expect.arrayContaining(["community", "media", "social"]));
  });

  for (const locale of SUPPORTED_LOCALES) {
    for (const [key, values] of Object.entries(enums)) {
      it.each(values as readonly string[])(`${locale} ${key}.%s has a non-empty label and description`, (value) => {
        const copy = (getDictionary(locale).enums as Record<string, Record<string, { label: string; description: string }>>)[
          key
        ]![value];
        expect(copy?.label.trim()).toBeTruthy();
        expect(copy?.description.trim()).toBeTruthy();
      });
    }
  }

  it("uses different copy for zh-Hant and en", () => {
    expect(getDictionary("zh-Hant").enums.platform.community.label).not.toBe(
      getDictionary("en").enums.platform.community.label,
    );
  });
});

describe("FirstAtlas branding", () => {
  const LEGACY_BRANDS = /First[ -]Users|第一批用戶目錄/;

  it("zh-Hant dictionary carries the FirstAtlas brand and Chinese subtitle", () => {
    const d = getDictionary("zh-Hant");
    expect(d.site.brand).toBe("FirstAtlas");
    expect(d.site.brandSubtitle).toBe("首批用戶通路圖鑑");
    expect(d.site.title).toBe("FirstAtlas 首批用戶通路圖鑑｜獨立開發者通路目錄");
    expect(d.site.shortTitle).toBe("FirstAtlas 首批用戶通路圖鑑");
    expect(d.seo.directoryTitle).toBe("FirstAtlas 首批用戶通路圖鑑｜獨立開發者推廣通路目錄");
    expect(d.footer.copyright(2026)).toBe("© 2026 FirstAtlas 首批用戶通路圖鑑");
  });

  it("en dictionary carries the FirstAtlas brand", () => {
    const d = getDictionary("en");
    expect(d.site.brand).toBe("FirstAtlas");
    expect(d.site.brandSubtitle).toBe("First-User Channel Atlas");
    expect(d.site.title).toBe("FirstAtlas — Distribution Channels for Indie Developers");
    expect(d.site.shortTitle).toBe("FirstAtlas");
    expect(d.seo.directoryTitle).toBe("FirstAtlas — Distribution Channels for Indie Developers");
    expect(d.footer.copyright(2026)).toBe("© 2026 FirstAtlas");
  });

  it.each(SUPPORTED_LOCALES)("%s brand-bearing strings contain no legacy brand names", (locale) => {
    const d = getDictionary(locale);
    for (const s of [
      d.site.brand,
      d.site.brandSubtitle,
      d.site.title,
      d.site.shortTitle,
      d.site.description,
      d.seo.directoryTitle,
      d.seo.directoryDescription,
      d.seo.channelTitle("X"),
      d.footer.copyright(2026),
      d.footer.disclaimer,
    ]) {
      expect(s).not.toMatch(LEGACY_BRANDS);
    }
  });

  it.each(SUPPORTED_LOCALES)("%s clear-all label is the expected copy", (locale) => {
    expect(getDictionary(locale).filters.clearAll).toBe(locale === "en" ? "Clear all filters" : "清除全部篩選");
  });
});

/* -------------------------------------------------------------------------- */
/*                      Redesign copy (TON-10 part A)                         */
/* -------------------------------------------------------------------------- */

/** Recursively maps a value to its key shape; functions become "fn", strings "str". */
function shape(value: unknown): unknown {
  if (typeof value === "function") return "fn";
  if (typeof value === "string") return "str";
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, shape((value as Record<string, unknown>)[k])]),
    );
  }
  return typeof value;
}

describe("redesign copy", () => {
  const zh = getDictionary("zh-Hant");
  const en = getDictionary("en");

  it("both dictionaries have identical key shapes", () => {
    expect(shape(zh)).toEqual(shape(en));
  });

  it.each([
    ["hero", (d: ReturnType<typeof getDictionary>) => d.hero],
    ["filters", (d: ReturnType<typeof getDictionary>) => d.filters],
    ["card", (d: ReturnType<typeof getDictionary>) => d.card],
    ["freshness", (d: ReturnType<typeof getDictionary>) => d.freshness],
    ["channel", (d: ReturnType<typeof getDictionary>) => d.channel],
    ["newsletter", (d: ReturnType<typeof getDictionary>) => d.newsletter],
    ["footer", (d: ReturnType<typeof getDictionary>) => d.footer],
  ])("%s section has identical key shapes in both locales", (_name, pick) => {
    expect(shape(pick(zh))).toEqual(shape(pick(en)));
  });

  it.each(SUPPORTED_LOCALES)("%s new string values are non-empty", (locale) => {
    const d = getDictionary(locale);
    const strings = [
      d.hero.subtitle,
      d.hero.trustPill,
      ...Object.values(d.hero.metricLabels),
      d.hero.quickStart.label,
      ...Object.values(d.hero.quickStart.chips),
      d.filters.all,
      d.filters.clearSearch,
      d.filters.searchPlaceholder,
      d.filters.advanced.toggle,
      d.filters.advanced.open,
      d.filters.advanced.close,
      d.card.caseStudyBadge,
      d.freshness.fresh,
      d.freshness.stale,
      d.channel.suitableProductTypes,
      d.channel.readCaseSource,
      ...Object.values(d.channel.quickSpecs),
      ...Object.values(d.channel.copyChecklist),
      d.channel.checklistText.promoRules,
      d.channel.checklistText.antiRemoval,
      d.channel.checklistText.guidance,
      d.channel.checklistText.dos,
      d.channel.checklistText.donts,
      d.channel.checklistText.attribution,
      ...Object.values(d.newsletter.banner),
      d.footer.howWeVerify.heading,
      d.footer.howWeVerify.body,
      d.nav.switchLanguage,
    ];
    for (const s of strings) expect(s.trim()).toBeTruthy();
  });

  it("hero copy matches the spec (zh-Hant)", () => {
    expect(zh.hero.trustPill).toBe("2026 對照官方版規驗證 · 拒收開發者自嗨清單");
    expect(zh.hero.subtitle).toBe("依受眾與產品類型找到合適的推廣通路，掌握發文規則與避雷技巧。");
    expect(zh.hero.quickStart.label).toBe("快速開始");
    expect(zh.hero.quickStart.chips).toEqual({
      taiwanRealCustomers: "找台灣繁中真實客戶", // deprecated, no longer rendered
      taiwanZh: "台灣繁中通路",
      realCustomersOnly: "只看真實客戶",
      mobileApp: "推廣 Mobile App",
      saasAi: "推廣 SaaS／AI 工具",
      freeOnly: "只看免費通路",
    });
  });

  it("hero copy matches the spec (en)", () => {
    expect(en.hero.trustPill).toBe("2026 rules checked against official sources · Skip builder echo chambers");
    expect(en.hero.subtitle).toBe(
      "Find where your real customers are, and learn each channel's promo rules before you post.",
    );
    expect(en.hero.quickStart.label).toBe("Quick start");
    expect(en.hero.quickStart.chips).toEqual({
      taiwanRealCustomers: "Taiwan real customers", // deprecated, no longer rendered
      taiwanZh: "Taiwan / zh-Hant",
      realCustomersOnly: "Real customers only",
      mobileApp: "Promote Mobile App",
      saasAi: "SaaS & AI tools",
      freeOnly: "Free channels only",
    });
  });

  it("hero subtitle stays concise", () => {
    expect(zh.hero.subtitle.length).toBeLessThanOrEqual(60);
    expect(en.hero.subtitle.length).toBeLessThanOrEqual(120);
  });

  it("metrics strip interpolates the three numbers", () => {
    expect(zh.hero.metrics(27, 9, 9)).toBe("精選 27 個有驗證規則的通路 · 9 個純真實客戶 · 9 個台灣繁中");
    expect(en.hero.metrics(27, 9, 9)).toBe("27 curated channels · 9 real-customer · EN & zh-Hant");
    expect(zh.hero.metrics(38, 20, 15)).toBe("精選 38 個有驗證規則的通路 · 20 個純真實客戶 · 15 個台灣繁中");
    expect(zh.hero.metrics(0, 0, 0)).toBe("精選 0 個有驗證規則的通路 · 0 個純真實客戶 · 0 個台灣繁中");
    // EN names both languages instead of a Taiwan count, so the third number is ignored.
    expect(en.hero.metrics(1, 2, 3)).toBe("1 curated channels · 2 real-customer · EN & zh-Hant");
    expect(en.hero.metrics(1, 2, 99)).toBe(en.hero.metrics(1, 2, 3));
  });

  it("filter copy matches the spec", () => {
    // The badge counts only drawer facets, so the button is labelled "advanced/more".
    expect(zh.filters.advanced.toggle).toBe("進階篩選");
    expect(en.filters.advanced.toggle).toBe("More filters");
    expect(zh.filters.all).toBe("全部");
    expect(en.filters.all).toBe("All");
    expect(zh.filters.clearSearch).toBe("清除搜尋");
    expect(en.filters.clearSearch).toBe("Clear search");
    expect(zh.filters.searchPlaceholder).toBe("搜尋通路、規則或標籤…");
    expect(en.filters.searchPlaceholder).toBe("Search channels, rules or tags…");
    expect(zh.filters.advanced.open).not.toBe(zh.filters.advanced.close);
    expect(en.filters.advanced.open).not.toBe(en.filters.advanced.close);
  });

  it("advanced-filter count badge label interpolates the count", () => {
    expect(zh.filters.advanced.activeCount(3)).toBe("已套用 3 個進階篩選");
    expect(en.filters.advanced.activeCount(3)).toBe("3 advanced filters applied");
    expect(en.filters.advanced.activeCount(1)).toBe("1 advanced filter applied");
  });

  it("result summary interpolates shown and total", () => {
    expect(zh.filters.resultSummary(5, 38)).toBe("顯示 5 / 38 個通路");
    expect(en.filters.resultSummary(5, 38)).toBe("Showing 5 of 38 channels");
    expect(zh.filters.resultSummary(0, 12)).toBe("顯示 0 / 12 個通路");
    expect(en.filters.resultSummary(0, 1)).toBe("Showing 0 of 1 channel");
    expect(en.filters.resultSummary(1, 38)).toBe("Showing 1 of 38 channels");
    expect(en.filters.resultSummary(38, 38)).toBe("Showing 38 of 38 channels");
  });

  it("card copy matches the spec", () => {
    expect(zh.card.caseStudyBadge).toBe("含實戰案例");
    expect(en.card.caseStudyBadge).toBe("Case study");
    expect(zh.card.moreProductTypes(2)).toBe("另外 2 種產品類型");
    expect(en.card.moreProductTypes(2)).toBe("2 more product types");
    expect(en.card.moreProductTypes(1)).toBe("1 more product type");
  });

  it("freshness labels match the 90-day FreshnessBadge behaviour", () => {
    expect(zh.freshness).toEqual({ fresh: "90 天內已驗證", stale: "已超過 90 天" });
    expect(en.freshness).toEqual({ fresh: "Within 90 days", stale: "Over 90 days ago" });
  });

  it("detail page copy matches the spec", () => {
    expect(zh.channel.visitChannel).toBe("前往這個通路");
    expect(en.channel.visitChannel).toBe("Visit this channel");
    expect(zh.channel.quickSpecs.heading).toBe("通路速覽");
    expect(en.channel.quickSpecs.heading).toBe("Channel at a glance");
    expect(zh.channel.copyChecklist).toEqual({
      button: "複製發文避雷清單",
      copied: "已複製 ✓",
      failed: "複製失敗，請手動選取",
    });
    expect(en.channel.copyChecklist).toEqual({
      button: "Copy anti-ban checklist",
      copied: "Copied ✓",
      failed: "Copy failed, please select manually",
    });
    expect(zh.channel.readCaseSource).toBe("查看案例來源");
    expect(en.channel.readCaseSource).toBe("Read source");
    // Existing section headings are kept.
    expect(zh.channel.promoRules).toBe("宣傳規則");
    expect(zh.channel.antiRemoval).toBe("避免被刪文");
    expect(zh.channel.caseStudies).toBe("案例");
    expect(en.channel.promoRules).toBe("Promotion rules");
    expect(en.channel.antiRemoval).toBe("Avoid getting removed");
    expect(en.channel.caseStudies).toBe("Case studies");
  });

  it("quick specs row labels reuse the existing filter labels", () => {
    for (const d of [zh, en]) {
      expect(d.channel.quickSpecs.audience).toBe(d.filters.audienceType);
      expect(d.channel.quickSpecs.promoFriendliness).toBe(d.filters.promoFriendliness);
      expect(d.channel.quickSpecs.pricing).toBe(d.filters.pricing);
      expect(d.channel.quickSpecs.localeRegion).toBe(d.filters.localeRegion);
      expect(d.channel.quickSpecs.lastVerified).toBe(d.channel.lastVerified);
    }
  });

  it("checklist plain-text helpers interpolate and attribute FirstAtlas", () => {
    expect(zh.channel.checklistText.title("Reddit")).toBe("Reddit 發文避雷清單");
    expect(en.channel.checklistText.title("Reddit")).toBe("Reddit anti-ban checklist");
    expect(zh.channel.checklistText.channelLine("PTT", "https://www.ptt.cc")).toBe("通路：PTT（https://www.ptt.cc）");
    expect(en.channel.checklistText.channelLine("PTT", "https://www.ptt.cc")).toBe("Channel: PTT (https://www.ptt.cc)");
    expect(zh.channel.checklistText.attribution).toBe("來源：FirstAtlas");
    expect(en.channel.checklistText.attribution).toBe("Source: FirstAtlas");
    for (const d of [zh, en]) {
      expect(d.channel.checklistText.promoRules).toBe(d.channel.promoRules);
      expect(d.channel.checklistText.antiRemoval).toBe(d.channel.antiRemoval);
      expect(d.channel.checklistText.guidance).toBe(d.channel.guidance);
      expect(d.channel.checklistText.dos).toBe(d.channel.dos);
      expect(d.channel.checklistText.donts).toBe(d.channel.donts);
    }
  });

  it("newsletter banner copy matches the spec", () => {
    expect(zh.newsletter.banner).toEqual({
      eyebrow: "FirstAtlas 週報",
      headline: "每週 1 個通路規則深拆＋不踩雷發文範本",
      subcopy: "每週一封，隨時可退訂。",
    });
    expect(en.newsletter.banner).toEqual({
      eyebrow: "FirstAtlas weekly",
      headline: "1 channel rule deep-dive + anti-ban post template every week",
      subcopy: "One email a week. Unsubscribe anytime.",
    });
  });

  it("compact sidebar newsletter copy promises one deep-dive, not three channels", () => {
    expect(zh.newsletter.compact).toEqual({
      heading: "每週 1 個通路規則深拆",
      subcopy: "附不踩雷發文範本，每週一封，隨時可退訂。",
    });
    expect(en.newsletter.compact).toEqual({
      heading: "1 channel rule deep-dive every week",
      subcopy: "Plus an anti-ban post template. One email a week, unsubscribe anytime.",
    });
  });

  it("new navbar, card and detail keys match the spec", () => {
    expect(zh.nav.newsletterShort).toBe("週報");
    expect(en.nav.newsletterShort).toBe("Weekly");
    expect(zh.card.keyRule).toBe("關鍵版規");
    expect(en.card.keyRule).toBe("Key rule");
    expect(zh.channel.jumpToCaseStudy).toBe("看實戰案例 ↓");
    expect(en.channel.jumpToCaseStudy).toBe("Jump to case study ↓");
  });

  it.each(SUPPORTED_LOCALES)("%s dictionary never promises '3 channels a week' or 'tested/verified channels'", (locale) => {
    const strings: string[] = [];
    const walk = (v: unknown): void => {
      if (typeof v === "string") strings.push(v);
      else if (typeof v === "function") {
        let out: unknown;
        try {
          out = (v as (...a: unknown[]) => unknown)(27, 9, 9);
        } catch {
          out = undefined;
        }
        if (typeof out === "string") strings.push(out);
      } else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(getDictionary(locale));
    expect(strings.length).toBeGreaterThan(100);
    for (const s of strings) {
      expect(s).not.toMatch(/每週\s*3|3\s*個實測|實測帶出|實測通路|3 tested|tested channels|verified channels|3 channels/i);
    }
  });

  it("footer verification note matches the spec and the 90-day freshness rule", () => {
    expect(zh.footer.howWeVerify.heading).toBe("我們如何驗證通路");
    expect(en.footer.howWeVerify.heading).toBe("How we verify channels");
    expect(zh.footer.howWeVerify.body).toBe(
      "我們對照各通路的官方版規與說明頁查核宣傳規則，並記錄最後驗證日期。距上次驗證超過 90 天時，通路詳情頁會顯示提醒。",
    );
    expect(en.footer.howWeVerify.body).toBe(
      "We check promotion rules against each channel's official rules and help pages and record the last verified date. The channel page shows a warning when more than 90 days have passed since that date.",
    );
  });

  it.each(SUPPORTED_LOCALES)("%s redesign copy contains no legacy brand names", (locale) => {
    const d = getDictionary(locale);
    for (const s of [d.newsletter.banner.eyebrow, d.newsletter.banner.headline, d.channel.checklistText.attribution]) {
      expect(s).not.toMatch(/First[ -]Users|第一批用戶目錄/);
    }
  });
});
