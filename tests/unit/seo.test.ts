import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAllChannels } from "@/lib/channels";
import {
  DEFAULT_SITE_URL,
  ORG_LOGO_PATH,
  buildAlternates,
  buildChannelJsonLd,
  buildSocialMetadata,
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
  it("defaults to the FirstAtlas placeholder origin", () => {
    expect(DEFAULT_SITE_URL).toBe("https://firstatlas.example.com");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined);
    expect(getSiteUrl()).toBe("https://firstatlas.example.com");
  });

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

  describe("FirstAtlas branding", () => {
    const LEGACY = /First[ -]Users|第一批用戶目錄/;
    const LOGO = `${SITE}/brand/firstatlas-avatar-light.png`;
    const ORG = { "@type": "Organization", "@id": `${SITE}/#organization`, name: "FirstAtlas", url: SITE, logo: LOGO };

    it.each(["zh-Hant", "en"] as const)("directory JSON-LD (%s) publisher is the FirstAtlas Organization", (locale) => {
      const ld = buildDirectoryJsonLd(locale, getAllChannels());
      expect(ld.publisher).toEqual(ORG);
      expect(ld.name).toMatch(/^FirstAtlas/);
      expect(ld.isPartOf.name).toMatch(/^FirstAtlas/);
      expect(JSON.stringify(ld)).not.toMatch(LEGACY);
    });

    it.each(["zh-Hant", "en"] as const)("channel JSON-LD (%s) author/publisher is FirstAtlas", (locale) => {
      const ld = buildChannelJsonLd(locale, getAllChannels().find((c) => c.slug === "ptt-ios")!);
      const article = ld["@graph"].find((n) => n["@type"] === "Article");
      expect(article).toBeDefined();
      expect(article).toMatchObject({ author: ORG, publisher: ORG });
      expect(JSON.stringify(ld)).not.toMatch(LEGACY);
    });

    it.each(["zh-Hant", "en"] as const)("Organization logo is an absolute avatar URL in all JSON-LD (%s)", (locale) => {
      expect(ORG_LOGO_PATH).toBe("/brand/firstatlas-avatar-light.png");
      const dir = buildDirectoryJsonLd(locale, getAllChannels());
      const article = buildChannelJsonLd(locale, getAllChannels().find((c) => c.slug === "ptt-ios")!)["@graph"].find(
        (n) => n["@type"] === "Article",
      ) as { author: { logo: string }; publisher: { logo: string } };
      for (const logo of [dir.publisher.logo, article.author.logo, article.publisher.logo]) {
        expect(logo).toBe(LOGO);
        expect(new URL(logo).href).toBe(logo);
        expect(logo.startsWith(`${SITE}/`)).toBe(true);
      }
    });

    it("Organization logo follows NEXT_PUBLIC_SITE_URL", () => {
      vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://other.test/");
      expect(buildDirectoryJsonLd("en", getAllChannels()).publisher.logo).toBe(
        "https://other.test/brand/firstatlas-avatar-light.png",
      );
    });

    it("buildSocialMetadata uses the localized FirstAtlas site name", () => {
      const common = { title: "t", description: "d", url: `${SITE}/en`, type: "website" as const };
      expect(buildSocialMetadata({ ...common, locale: "en" }).openGraph.siteName).toBe("FirstAtlas");
      expect(buildSocialMetadata({ ...common, locale: "zh-Hant" }).openGraph.siteName).toBe("FirstAtlas 首批用戶通路圖鑑");
    });

    it("generateLlmsTxt starts with the FirstAtlas heading and has no legacy brand", () => {
      const txt = generateLlmsTxt(getAllChannels());
      expect(txt.split("\n")[0]).toBe("# FirstAtlas (首批用戶通路圖鑑)");
      expect(txt).not.toMatch(LEGACY);
    });
  });
});
