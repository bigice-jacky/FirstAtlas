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
