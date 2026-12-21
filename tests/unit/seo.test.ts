import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAllChannels } from "@/lib/channels";
import {
  DEFAULT_SITE_URL,
  buildAlternates,
  buildChannelJsonLd,
  buildDirectoryJsonLd,
  generateLlmsTxt,
  getSiteUrl,
  safeJsonLd,
} from "@/lib/seo";
import { makeChannel } from "./fixtures";

const SITE = "https://firstusers.test";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getSiteUrl", () => {
  it("falls back to the default when unset or blank", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined);
    expect(getSiteUrl()).toBe(DEFAULT_SITE_URL);
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "   ");
    expect(getSiteUrl()).toBe(DEFAULT_SITE_URL);
  });

  it.each([
    ["https://firstusers.test", "https://firstusers.test"],
    ["https://firstusers.test/", "https://firstusers.test"],
    ["http://localhost:3000", "http://localhost:3000"],
    ["  https://Firstusers.TEST  ", "https://firstusers.test"],
  ])("accepts %j as origin %j", (raw, expected) => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", raw);
    expect(getSiteUrl()).toBe(expected);
  });

  it.each([
    "https://user:pass@firstusers.test",
    "https://user@firstusers.test",
    "https://firstusers.test/?a=1",
    "https://firstusers.test?",
    "https://firstusers.test/#top",
    "https://firstusers.test#",
    "https://firstusers.test/app",
    "ftp://firstusers.test",
    "javascript:alert(1)",
    "firstusers.test",
  ])("rejects %j", (raw) => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", raw);
    expect(() => getSiteUrl()).toThrow(/Invalid NEXT_PUBLIC_SITE_URL/);
  });
});

describe("with a configured site URL", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", SITE);
  });

  it("buildAlternates returns canonical + zh-Hant, en and x-default", () => {
    expect(buildAlternates("/channels/ptt-ios", "en")).toEqual({
      canonical: `${SITE}/en/channels/ptt-ios`,
      languages: {
        "zh-Hant": `${SITE}/zh-Hant/channels/ptt-ios`,
        en: `${SITE}/en/channels/ptt-ios`,
        "x-default": `${SITE}/zh-Hant/channels/ptt-ios`,
      },
    });
    expect(buildAlternates("", "zh-Hant")).toEqual({
      canonical: `${SITE}/zh-Hant`,
      languages: { "zh-Hant": `${SITE}/zh-Hant`, en: `${SITE}/en`, "x-default": `${SITE}/zh-Hant` },
    });
  });

  it("safeJsonLd escapes characters that could break out of a script tag", () => {
    const payload = { name: "</script><script>alert('x')</script>", amp: "a & b", ls: "\u2028\u2029" };
    const out = safeJsonLd(payload);
    expect(out).not.toMatch(/[<>&\u2028\u2029]/);
    expect(out).toContain("\\u003c/script\\u003e");
    expect(out).toContain("\\u0026");
    expect(JSON.parse(out)).toEqual(payload);
    expect(safeJsonLd(undefined)).toBe("null");
  });

  it("buildDirectoryJsonLd lists every channel with localized URLs", () => {
    const channels = getAllChannels();
    const ld = buildDirectoryJsonLd("en", channels);
    expect(ld["@type"]).toBe("CollectionPage");
    expect(ld.url).toBe(`${SITE}/en`);
    expect(ld.inLanguage).toBe("en");
    expect(ld.mainEntity.numberOfItems).toBe(27);
    expect(ld.mainEntity.itemListElement).toHaveLength(27);
    expect(ld.mainEntity.itemListElement[0]).toMatchObject({
      "@type": "ListItem",
      position: 1,
      url: `${SITE}/en/channels/${channels[0]!.slug}`,
      name: channels[0]!.name.en,
    });
  });

  it("buildChannelJsonLd emits WebPage, Article and FAQPage nodes", () => {
    const channel = makeChannel({ slug: "demo", name: { zhHant: "示範", en: "Demo" } });
    const ld = buildChannelJsonLd("zh-Hant", channel);
    const types = ld["@graph"].map((n) => n["@type"]);
    expect(types).toEqual(["WebPage", "Article", "FAQPage"]);
    const [page, article, faq] = ld["@graph"] as unknown as [
      Record<string, unknown>,
      Record<string, unknown>,
      { mainEntity: { name: string; acceptedAnswer: { text: string } }[] },
    ];
    expect(page.url).toBe(`${SITE}/zh-Hant/channels/demo`);
    expect(page.inLanguage).toBe("zh-Hant");
    expect(page.dateModified).toBe(channel.lastVerifiedAt);
    expect(article.about).toEqual({ "@type": "Thing", name: "示範", url: channel.url });
    expect(faq.mainEntity).toHaveLength(3);
    for (const q of faq.mainEntity) {
      expect(q.name).toBeTruthy();
      expect(q.acceptedAnswer.text).toBeTruthy();
    }
    // Round-trips through the safe serializer.
    expect(JSON.parse(safeJsonLd(ld))).toEqual(ld);
  });

  it("generateLlmsTxt includes all 27 real channels and their URLs", () => {
    const channels = getAllChannels();
    expect(channels).toHaveLength(27);
    const txt = generateLlmsTxt(channels);
    expect(txt).toContain("Channels: 27");
    expect(txt).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    expect(txt).not.toContain("Note:");
    for (const c of channels) {
      expect(txt).toContain(`### ${c.name.en} / ${c.name.zhHant}`);
      expect(txt).toContain(`- slug: ${c.slug}`);
      expect(txt).toContain(`${SITE}/zh-Hant/channels/${c.slug}`);
      expect(txt).toContain(`${SITE}/en/channels/${c.slug}`);
      expect(txt).toContain(`- channel link: ${c.url}`);
    }
    expect(txt.endsWith("\n")).toBe(true);
  });

  it("generateLlmsTxt flags sample data and example case studies", () => {
    const txt = generateLlmsTxt([
      makeChannel({ sampleData: true, caseStudies: [{ summary: { zhHant: "例", en: "Ex" }, isExample: true }] }),
    ]);
    expect(txt).toContain("Note:");
    expect(txt).toContain("[illustrative example]");
  });
});
