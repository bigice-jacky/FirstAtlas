import { describe, expect, it } from "vitest";
import { ChannelSchema, isRealCalendarDate } from "@/lib/schema";
import { channelFiles, makeChannelInput, readRawChannel } from "./fixtures";

describe("real channel data", () => {
  const files = channelFiles();

  it("contains exactly 27 channel files", () => {
    expect(files).toHaveLength(27);
  });

  it.each(files)("%s passes ChannelSchema, matches its slug and is not sample data", (file) => {
    const result = ChannelSchema.safeParse(readRawChannel(file));
    if (!result.success) throw new Error(`${file}: ${JSON.stringify(result.error.issues, null, 2)}`);
    expect(result.data.sampleData).toBe(false);
    expect(`${result.data.slug}.json`).toBe(file);
  });

  it("has unique slugs", () => {
    const slugs = files.map((f) => ChannelSchema.parse(readRawChannel(f)).slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("ChannelSchema", () => {
  it("accepts the minimal fixture", () => {
    expect(ChannelSchema.safeParse(makeChannelInput()).success).toBe(true);
  });

  it("defaults caseStudies[].isExample to false", () => {
    expect(ChannelSchema.parse(makeChannelInput()).caseStudies[0]!.isExample).toBe(false);
  });

  it("rejects an impossible calendar date", () => {
    expect(isRealCalendarDate("2026-02-31")).toBe(false);
    expect(isRealCalendarDate("2024-02-29")).toBe(true);
    expect(ChannelSchema.safeParse(makeChannelInput({ lastVerifiedAt: "2026-02-31" })).success).toBe(false);
    expect(ChannelSchema.safeParse(makeChannelInput({ lastVerifiedAt: "2026-2-1" })).success).toBe(false);
  });

  it.each(["javascript:alert(1)", "data:text/html,hi", "ftp://example.com/", "not a url"])(
    "rejects non-http(s) url %s",
    (url) => {
      expect(ChannelSchema.safeParse(makeChannelInput({ url })).success).toBe(false);
    },
  );

  it("rejects a javascript: case study sourceUrl", () => {
    const input = makeChannelInput({
      caseStudies: [{ summary: { zhHant: "案例", en: "Case" }, sourceUrl: "javascript:alert(1)" }],
    });
    expect(ChannelSchema.safeParse(input).success).toBe(false);
  });

  it.each(["Bad-Slug", "bad_slug", "-bad", "bad-", "bad--slug", "bad slug", ""])("rejects invalid slug %j", (slug) => {
    expect(ChannelSchema.safeParse(makeChannelInput({ slug })).success).toBe(false);
  });

  it("rejects duplicate tags", () => {
    expect(ChannelSchema.safeParse(makeChannelInput({ tags: ["a", "b", "a"] })).success).toBe(false);
  });

  it("rejects duplicate productTypes", () => {
    expect(ChannelSchema.safeParse(makeChannelInput({ productTypes: ["saas", "saas"] })).success).toBe(false);
  });

  it("rejects unknown top-level and nested fields", () => {
    expect(ChannelSchema.safeParse({ ...makeChannelInput(), extra: true }).success).toBe(false);
    expect(
      ChannelSchema.safeParse(makeChannelInput({ name: { zhHant: "名", en: "Name", ja: "名前" } as never })).success,
    ).toBe(false);
  });

  it("rejects antiRemovalTips with none of guidance / dos / donts", () => {
    expect(ChannelSchema.safeParse(makeChannelInput({ antiRemovalTips: {} })).success).toBe(false);
  });

  it("accepts antiRemovalTips with only dos / donts", () => {
    const list = { zhHant: ["一"], en: ["one"] };
    expect(ChannelSchema.safeParse(makeChannelInput({ antiRemovalTips: { dos: list } })).success).toBe(true);
    expect(ChannelSchema.safeParse(makeChannelInput({ antiRemovalTips: { donts: list } })).success).toBe(true);
  });

  describe("boundaries", () => {
    it.each(["", " ", "   ", "\t\n", "\u3000"])("rejects whitespace-only localized text %j", (blank) => {
      expect(ChannelSchema.safeParse(makeChannelInput({ name: { zhHant: blank, en: "Name" } })).success).toBe(false);
      expect(ChannelSchema.safeParse(makeChannelInput({ summary: { zhHant: "摘要", en: blank } })).success).toBe(false);
      expect(
        ChannelSchema.safeParse(makeChannelInput({ targetAudience: { zhHant: blank, en: blank } })).success,
      ).toBe(false);
      expect(
        ChannelSchema.safeParse(makeChannelInput({ promoRules: { zhHant: ["規則", blank], en: ["Rule"] } })).success,
      ).toBe(false);
      expect(
        ChannelSchema.safeParse(
          makeChannelInput({ caseStudies: [{ summary: { zhHant: "案例", en: blank } }] }),
        ).success,
      ).toBe(false);
      expect(ChannelSchema.safeParse(makeChannelInput({ tags: [blank] })).success).toBe(false);
    });

    it("trims surrounding whitespace from localized text", () => {
      const parsed = ChannelSchema.parse(makeChannelInput({ name: { zhHant: "  名稱 ", en: "\tName\n" } }));
      expect(parsed.name).toEqual({ zhHant: "名稱", en: "Name" });
    });

    it.each(["tags", "productTypes", "caseStudies"] as const)("rejects an empty %s array", (field) => {
      expect(ChannelSchema.safeParse(makeChannelInput({ [field]: [] })).success).toBe(false);
    });

    it("rejects empty localized lists", () => {
      expect(ChannelSchema.safeParse(makeChannelInput({ promoRules: { zhHant: [], en: ["Rule"] } })).success).toBe(
        false,
      );
    });

    it.each([
      [["seo", " seo"]],
      [["seo", "seo  "]],
      [["  seo ", "seo"]],
      [["a", "\tseo\n", " seo "]],
    ])("rejects tags that are duplicates after trimming %j", (tags) => {
      const result = ChannelSchema.safeParse(makeChannelInput({ tags }));
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((i) => i.path[0] === "tags" && /duplicates/.test(i.message))).toBe(true);
      }
    });

    it("treats tags that differ only in case as distinct", () => {
      expect(ChannelSchema.parse(makeChannelInput({ tags: [" SEO ", "seo"] })).tags).toEqual(["SEO", "seo"]);
    });
  });

  it("rejects unknown enum values", () => {
    expect(ChannelSchema.safeParse(makeChannelInput({ platform: "myspace" as never })).success).toBe(false);
  });
});
