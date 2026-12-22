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
    expect(d.site.brandSubtitle).toBe("Distribution Channels for Indie Developers");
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
