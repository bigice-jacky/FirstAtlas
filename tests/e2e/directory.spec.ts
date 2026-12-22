import { expect, test, type Locator, type Page } from "@playwright/test";
import { getChannelBySlug, getRelatedChannels } from "../../src/lib/channels";
import { emptyFilterParams, filterChannels, serializeFilterParams } from "../../src/lib/channel-filters";
import { getDictionary, pickLocalized, pickLocalizedList, type Locale } from "../../src/lib/i18n";
import { card, cards, cardSummary, channels, openAdvanced, searchOf, statusText, TOTAL, waitForDirectory } from "./helpers";

const zh = getDictionary("zh-Hant");
const en = getDictionary("en");

async function pickFacet(page: Page, locale: Locale, facet: "localeRegion", value: "zh-TW") {
  const dict = getDictionary(locale);
  // Advanced facets live in the collapsible panel behind the compact toolbar's "進階篩選 / More filters" button.
  const panel = await openAdvanced(page);
  const group = panel.getByRole("group", { name: dict.filters[facet] });
  const checkbox = group.getByRole("checkbox", { name: dict.enums[facet][value].label });
  await checkbox.check();
  await expect(checkbox).toBeChecked();
}

test.describe("directory", () => {
  test("/ redirects to /zh-Hant and lists all 27 real channels without a sample banner", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.ok()).toBe(true);
    await expect(page).toHaveURL(/\/zh-Hant$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");

    expect(TOTAL).toBe(27);
    await waitForDirectory(page, "zh-Hant");
    await expect(cards(page, "zh-Hant")).toHaveCount(27);
    await expect(page.getByText(statusText("zh-Hant", 27))).toBeVisible();

    // No sample-data notice anywhere.
    await expect(page.locator('aside[role="note"]')).toHaveCount(0);
    await expect(page.getByText(zh.sampleNotice.title)).toHaveCount(0);
    expect(channels.every((c) => !c.sampleData)).toBe(true);

    // Every real channel name is shown.
    for (const c of channels) {
      await expect(cards(page, "zh-Hant").filter({ hasText: c.name.zhHant }).first()).toBeVisible();
    }
  });

  test("multi-facet filtering + keyword search updates URL and count; reset restores all", async ({ page }) => {
    await page.goto("/zh-Hant");
    await waitForDirectory(page, "zh-Hant");

    // 1) audience = real-customers
    await page
      .getByRole("group", { name: zh.filters.audienceType })
      .getByRole("button", { name: zh.enums.audienceType["real-customers"].label })
      .click();
    let expected = { ...emptyFilterParams(), audienceType: ["real-customers" as const] };
    let count = filterChannels(channels, expected).length;
    // Independent oracle: hand-checked against data/channels/*.json, not derived from filterChannels.
    expect(count).toBe(9);
    await expect(card(page, "zh-Hant", "PTT iOS 板")).toBeVisible();
    await expect(card(page, "zh-Hant", "AlternativeTo")).toBeVisible();
    await expect(card(page, "zh-Hant", "Future Tools")).toHaveCount(0); // calibrated to mixed
    await expect(card(page, "zh-Hant", "Indie Hackers Taiwan")).toHaveCount(0); // builders
    await expect(card(page, "zh-Hant", "Product Hunt")).toHaveCount(0); // mixed
    await expect(page.getByText(statusText("zh-Hant", count))).toBeVisible();
    await expect(cards(page, "zh-Hant")).toHaveCount(count);
    await expect.poll(() => searchOf(page)).toBe(serializeFilterParams(expected));

    // 2) + region = zh-TW
    await pickFacet(page, "zh-Hant", "localeRegion", "zh-TW");
    expected = { ...expected, localeRegion: ["zh-TW"] } as typeof expected;
    count = filterChannels(channels, expected).length;
    expect(count).toBe(4);
    for (const name of ["PTT iOS 板", "PTT Android 板", "PTT MAC 板", "PTT EZsoft 小軟體板"]) {
      await expect(card(page, "zh-Hant", name)).toBeVisible();
    }
    await expect(card(page, "zh-Hant", "AlternativeTo")).toHaveCount(0); // global-en
    await expect(page.getByText(statusText("zh-Hant", count))).toBeVisible();
    await expect(cards(page, "zh-Hant")).toHaveCount(count);
    await expect.poll(() => searchOf(page)).toBe("audience=real-customers&region=zh-TW");

    // 3) + keyword with double spaces (debounced URL write, normalized q)
    const rawQuery = "  ptt   IOS ";
    await page.getByRole("textbox", { name: zh.filters.searchLabel }).fill(rawQuery);
    const withQuery = { ...expected, q: rawQuery };
    const matches = filterChannels(channels, withQuery);
    expect(matches.map((c) => c.slug)).toContain("ptt-ios");
    await expect(card(page, "zh-Hant", "PTT iOS 板")).toBeVisible();
    await expect(card(page, "zh-Hant", "PTT EZsoft 小軟體板")).toHaveCount(0);
    await expect(page.getByText(statusText("zh-Hant", matches.length))).toBeVisible();
    await expect(cards(page, "zh-Hant")).toHaveCount(matches.length);
    await expect.poll(() => searchOf(page)).toBe(serializeFilterParams(withQuery));
    expect(new URL(page.url()).searchParams.get("q")).toBe("ptt IOS");

    // Reload: URL state is restored.
    await page.reload();
    await waitForDirectory(page, "zh-Hant");
    await expect(page.getByText(statusText("zh-Hant", matches.length))).toBeVisible();

    // 4) reset
    await page.getByRole("button", { name: zh.filters.clearAll }).click();
    await expect(page.getByText(statusText("zh-Hant", TOTAL))).toBeVisible();
    await expect(cards(page, "zh-Hant")).toHaveCount(TOTAL);
    await expect(card(page, "zh-Hant", "AlternativeTo")).toBeVisible();
    await expect(card(page, "zh-Hant", "Indie Hackers Taiwan")).toBeVisible();
    await expect.poll(() => searchOf(page)).toBe("");
    await expect(page.getByRole("textbox", { name: zh.filters.searchLabel })).toHaveValue("");
  });

  test("language switcher preserves active query params on the directory", async ({ page }) => {
    const query = "audience=real-customers&region=zh-TW";
    const count = filterChannels(channels, {
      ...emptyFilterParams(),
      audienceType: ["real-customers"],
      localeRegion: ["zh-TW"],
    }).length;

    await page.goto(`/zh-Hant?${query}`);
    await waitForDirectory(page, "zh-Hant");
    const nav = page.getByRole("navigation", { name: zh.nav.switchLanguage });
    const enLink = nav.getByRole("link", { name: "EN" });
    // The SSR fallback renders links without the query; wait for the hydrated version.
    await expect(enLink).toHaveAttribute("href", `/en?${query}`);
    await enLink.click();
    await expect(page).toHaveURL(`/en?${query}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await waitForDirectory(page, "en");
    await expect(page.getByText(statusText("en", count))).toBeVisible();

    // Change filters client-side, then switch back: the new query must carry over.
    // The audience segmented control is single-select, so "Builders" replaces "Real customers".
    await page
      .getByRole("group", { name: en.filters.audienceType })
      .getByRole("button", { name: en.enums.audienceType.builders.label })
      .click();
    const next = "audience=builders&region=zh-TW";
    await expect.poll(() => new URL(page.url()).search).toBe(`?${next}`);
    const enNav = page.getByRole("navigation", { name: en.nav.switchLanguage });
    await expect(enNav.getByRole("link", { name: "繁中" })).toHaveAttribute("href", `/zh-Hant?${next}`);
    await enNav.getByRole("link", { name: "繁中" }).click();
    await expect(page).toHaveURL(`/zh-Hant?${next}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
  });

  test("language switcher on a channel page stays on the same channel", async ({ page }) => {
    const channel = getChannelBySlug("ptt-ios")!;
    await page.goto("/zh-Hant/channels/ptt-ios");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(channel.name.zhHant);

    const enLink = page.getByRole("navigation", { name: zh.nav.switchLanguage }).getByRole("link", { name: "EN" });
    await expect(enLink).toHaveAttribute("href", "/en/channels/ptt-ios");
    await enLink.click();
    await expect(page).toHaveURL("/en/channels/ptt-ios");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(channel.name.en);

    await page.getByRole("navigation", { name: en.nav.switchLanguage }).getByRole("link", { name: "繁中" }).click();
    await expect(page).toHaveURL("/zh-Hant/channels/ptt-ios");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(channel.name.zhHant);
  });
});

test.describe("directory navigation & states", () => {
  test("clicking a card opens that channel's detail page", async ({ page }) => {
    await page.goto("/zh-Hant");
    await waitForDirectory(page, "zh-Hant");
    const target = card(page, "zh-Hant", "PTT iOS 板");
    await expect(target).toHaveAttribute("href", "/zh-Hant/channels/ptt-ios");
    await target.click();
    await expect(page).toHaveURL("/zh-Hant/channels/ptt-ios");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("PTT iOS 板");

    // And back to the directory with all cards.
    await page.goBack();
    await expect(page).toHaveURL("/zh-Hant");
    await waitForDirectory(page, "zh-Hant");
    await expect(cards(page, "zh-Hant")).toHaveCount(TOTAL);
  });

  test("a search with no matches shows the empty state and reset recovers", async ({ page }) => {
    await page.goto("/en");
    await waitForDirectory(page, "en");
    await page.getByRole("textbox", { name: en.filters.searchLabel }).fill("zzqx-no-such-channel");
    await expect(page.getByRole("heading", { name: en.emptyState.title })).toBeVisible();
    await expect(page.getByText(en.emptyState.body)).toBeVisible();
    await expect(cards(page, "en")).toHaveCount(0);
    await expect(page.getByText(statusText("en", 0))).toBeVisible();
    await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe("zzqx-no-such-channel");

    await page.getByRole("button", { name: en.emptyState.reset }).click();
    await expect(page.getByRole("heading", { name: en.emptyState.title })).toHaveCount(0);
    await expect(cards(page, "en")).toHaveCount(TOTAL);
    await expect(card(page, "en", "AlternativeTo")).toBeVisible();
    await expect(page.getByRole("textbox", { name: en.filters.searchLabel })).toHaveValue("");
    await expect.poll(() => searchOf(page)).toBe("");
  });

  test("an empty state reached via URL params also recovers on reset", async ({ page }) => {
    // builders ∩ zh-TW ∩ keyword that only matches a global-en channel → nothing.
    await page.goto("/zh-Hant?audience=builders&region=zh-TW&q=AlternativeTo");
    await waitForDirectory(page, "zh-Hant");
    await expect(page.getByRole("heading", { name: zh.emptyState.title })).toBeVisible();
    await expect(cards(page, "zh-Hant")).toHaveCount(0);
    await page.getByRole("button", { name: zh.emptyState.reset }).click();
    await expect(cards(page, "zh-Hant")).toHaveCount(TOTAL);
    await expect.poll(() => searchOf(page)).toBe("");
  });

  for (const url of ["/zh-Hant/channels/does-not-exist", "/en/channels/does-not-exist", "/fr"]) {
    test(`unknown route ${url} returns 404 without channel content`, async ({ page, request }) => {
      const response = await page.goto(url);
      expect(response?.status()).toBe(404);
      // Note: with dynamicParams=false + per-locale root layouts, Next serves its built-in
      // 404 page here rather than [locale]/not-found.tsx; only assert observable 404-ness.
      await expect(page.getByRole("heading", { level: 1 })).toContainText(/404|找不到|not found/i);
      await expect(cards(page, "zh-Hant")).toHaveCount(0);
      await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
      // Not cached as a soft-200 for crawlers either.
      expect((await request.get(url)).status()).toBe(404);
    });
  }

  for (const locale of ["zh-Hant", "en"] as const) {
    test(`directory (${locale}) has CollectionPage JSON-LD, canonical and hreflang links`, async ({ page }) => {
      await page.goto(`/${locale}`);

      const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
      const nodes = scripts.map((s) => JSON.parse(s) as Record<string, unknown>);
      const ld = nodes.find((n) => n["@type"] === "CollectionPage") as
        | {
            "@context": string;
            url: string;
            inLanguage: string;
            mainEntity: { "@type": string; numberOfItems: number; itemListElement: { url: string; name: string }[] };
          }
        | undefined;
      expect(ld, "CollectionPage JSON-LD present").toBeDefined();
      expect(ld!["@context"]).toBe("https://schema.org");
      expect(ld!.url).toMatch(new RegExp(`/${locale}$`));
      expect(ld!.inLanguage).toBe(locale);
      expect(ld!.mainEntity["@type"]).toBe("ItemList");
      expect(ld!.mainEntity.numberOfItems).toBe(27);
      expect(ld!.mainEntity.itemListElement).toHaveLength(27);
      const ptt = ld!.mainEntity.itemListElement.find((i) => i.url.endsWith(`/${locale}/channels/ptt-ios`));
      expect(ptt?.name).toBe(locale === "en" ? "PTT iOS board" : "PTT iOS 板");

      const canonical = page.locator('link[rel="canonical"]');
      await expect(canonical).toHaveCount(1);
      await expect(canonical).toHaveAttribute("href", new RegExp(`/${locale}$`));
      for (const [lang, suffix] of [
        ["zh-Hant", /\/zh-Hant$/],
        ["en", /\/en$/],
        ["x-default", /\/zh-Hant$/],
      ] as const) {
        const link = page.locator(`link[rel="alternate"][hreflang="${lang}"]`);
        await expect(link).toHaveCount(1);
        await expect(link).toHaveAttribute("href", suffix);
      }
    });
  }

  test("serves the SVG brand icon instead of a 404 favicon", async ({ page, request }) => {
    await page.goto("/zh-Hant");
    const href = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute("href");
    expect(href).toMatch(/^\/icon\.svg/);
    const res = await request.get(href!);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/svg+xml");
    expect(await res.text()).toContain("<svg");
  });
});

test.describe("logo, app icons & manifest", () => {
  // First path of the retired lucide "layers" favicon.
  const OLD_LAYERS_PATH = "M12.83 2.18";

  test("/icon.svg is the folded-atlas favicon", async ({ request }) => {
    const res = await request.get("/icon.svg");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/svg+xml");
    const body = await res.text();
    expect(body).toContain("<svg");
    expect(body.match(/<polygon/g)).toHaveLength(3);
    expect(body).toContain("#18181b");
    expect(body).toContain("#ea580c");
    expect(body).not.toContain(OLD_LAYERS_PATH);
  });

  test("/manifest.webmanifest describes FirstAtlas with PNG app icons", async ({ request }) => {
    const res = await request.get("/manifest.webmanifest");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/application\/(manifest\+)?json/);
    const m = (await res.json()) as { name: string; theme_color: string; icons: { src: string }[] };
    expect(m.name).toBe("FirstAtlas");
    expect(m.theme_color).toBe("#ea580c");
    const srcs = m.icons.map((i) => i.src);
    expect(srcs).toContain("/icons/icon-192.png");
    expect(srcs).toContain("/icons/icon-512.png");
    for (const src of srcs) expect((await request.get(src)).status()).toBe(200);
  });

  for (const [path, type] of [
    ["/apple-icon.png", "image/png"],
    ["/icons/favicon-32x32.png", "image/png"],
    ["/icons/icon-192.png", "image/png"],
    ["/icons/icon-512.png", "image/png"],
    ["/brand/firstatlas-icon-light.svg", "image/svg+xml"],
    ["/brand/firstatlas-icon-dark.svg", "image/svg+xml"],
    ["/brand/firstatlas-avatar-light.png", "image/png"],
  ] as const) {
    test(`serves ${path} as ${type}`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toContain(type);
      expect((await res.body()).length).toBeGreaterThan(0);
    });
  }

  for (const locale of ["zh-Hant", "en"] as const) {
    test(`/${locale} head has exactly one svg icon, apple-touch-icon and manifest link, all resolving`, async ({
      page,
      request,
    }) => {
      await page.goto(`/${locale}`);
      const links = await page.locator("head link[rel]").evaluateAll((els) =>
        (els as HTMLLinkElement[]).map((el) => ({ rel: el.rel, href: el.href, type: el.type })),
      );
      const iconLinks = links.filter((l) => ["icon", "shortcut icon", "apple-touch-icon", "manifest"].includes(l.rel));

      // Ignore Next's cache keys when matching paths, but fetch the exact URLs used by the browser.
      expect(iconLinks).toHaveLength(3);
      for (const [rel, path] of [
        ["icon", "/icon.svg"],
        ["apple-touch-icon", "/apple-icon.png"],
        ["manifest", "/manifest.webmanifest"],
      ]) {
        const matches = iconLinks.filter((l) => l.rel === rel);
        expect(matches).toHaveLength(1);
        const link = matches[0];
        if (rel === "icon") expect(link.type).toBe("image/svg+xml");
        const url = new URL(link.href);
        expect(url.origin).toBe(new URL(page.url()).origin);
        expect(url.pathname).toBe(path);
        expect((await request.get(link.href)).status(), link.href).toBe(200);
      }
    });
  }
});

const BRAND_LOGO_PATH = "/brand/firstatlas-icon-light.svg";

/** Asserts `img` is the decorative, decoded, square folded-map logo sized within [min, max] px. */
async function expectBrandLogo(img: Locator, min: number, max: number) {
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute("alt", "");
  await expect(img).toHaveAttribute("aria-hidden", "true");
  const info = await img.evaluate(async (el: HTMLImageElement) => {
    await el.decode();
    return { src: el.currentSrc || el.src, naturalWidth: el.naturalWidth, naturalHeight: el.naturalHeight };
  });
  const url = new URL(info.src);
  expect(url.origin).toBe(new URL(img.page().url()).origin);
  expect(url.pathname).toBe(BRAND_LOGO_PATH);
  expect(info.naturalWidth).toBeGreaterThan(0);
  expect(info.naturalHeight).toBeGreaterThan(0);
  const box = (await img.boundingBox())!;
  expect(box).not.toBeNull();
  expect(Math.abs(box.width - box.height)).toBeLessThanOrEqual(1);
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(min);
  expect(Math.max(box.width, box.height)).toBeLessThanOrEqual(max);
}

test.describe("navbar & footer brand logo", () => {
  const detailSlug = "ptt-ios";
  for (const locale of ["zh-Hant", "en"] as const) {
    for (const [kind, path] of [
      ["directory", `/${locale}`],
      ["channel detail", `/${locale}/channels/${detailSlug}`],
    ] as const) {
      test(`${kind} (${locale}) renders the folded-map logo in header and footer without overflow`, async ({
        page,
      }) => {
        await page.goto(path);

        const brand = getDictionary(locale).site.brand;
        const brandLink = page.getByRole("banner").getByRole("link", { name: brand });
        await expect(brandLink).toHaveAttribute("href", `/${locale}`);
        const headerImgs = brandLink.locator("img");
        await expect(headerImgs).toHaveCount(1);
        await expectBrandLogo(headerImgs.first(), 24, 36);
        // The retired lucide Layers icon (or any inline svg) must not come back as a fallback.
        await expect(brandLink.locator("svg.lucide-layers")).toHaveCount(0);
        await expect(brandLink.locator("svg")).toHaveCount(0);

        const footerBrand = page.getByRole("contentinfo").locator("strong").filter({ hasText: brand });
        const footerImgs = footerBrand.locator("img");
        await expect(footerImgs).toHaveCount(1);
        await footerBrand.scrollIntoViewIfNeeded();
        await expectBrandLogo(footerImgs.first(), 16, 28);
        await expect(footerBrand.locator("svg")).toHaveCount(0);

        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
      });
    }
  }
});

test.describe("channel detail", () => {
  const channel = getChannelBySlug("ptt-ios")!;
  const locale: Locale = "zh-Hant";
  const path = `/${locale}/channels/${channel.slug}`;

  test("renders all required fields", async ({ page }) => {
    await page.goto(path);
    const main = page.locator("main");

    await expect(main.getByRole("heading", { level: 1 })).toHaveText(pickLocalized(channel.name, locale));

    const external = main.getByRole("link", { name: new RegExp(zh.channel.visitChannel) });
    await expect(external).toHaveAttribute("href", channel.url);
    await expect(external).toHaveAttribute("target", "_blank");
    await expect(external).toHaveAttribute("rel", "noopener noreferrer");

    // Platform label sits above the title; the remaining specs moved into the sticky sidebar.
    const header = main.locator("header");
    await expect(header.getByText(zh.enums.platform[channel.platform].label, { exact: true })).toBeVisible();
    const sidebar = main
      .locator("aside")
      .filter({ has: page.getByRole("link", { name: new RegExp(zh.channel.visitChannel) }) });
    await expect(sidebar.getByRole("heading", { name: zh.channel.quickSpecs.heading })).toBeVisible();
    for (const [term, value] of [
      [zh.channel.quickSpecs.audience, zh.enums.audienceType[channel.audienceType].label],
      [zh.channel.quickSpecs.promoFriendliness, zh.enums.promoFriendliness[channel.promoFriendliness].label],
      [zh.channel.quickSpecs.pricing, zh.enums.pricing[channel.pricing].label],
      [zh.channel.quickSpecs.localeRegion, zh.enums.localeRegion[channel.localeRegion].label],
    ]) {
      const row = sidebar.locator("dl > div").filter({ has: page.locator("dt", { hasText: term }) });
      await expect(row.locator("dd")).toBeVisible();
      await expect(row.locator("dd")).toContainText(value);
    }

    await expect(main.getByRole("heading", { name: zh.channel.targetAudience })).toBeVisible();
    await expect(main.getByText(pickLocalized(channel.targetAudience, locale))).toBeVisible();
    for (const p of channel.productTypes) {
      await expect(main.locator(".detail section").first().getByText(zh.enums.productType[p].label, { exact: true })).toBeVisible();
    }

    await expect(main.getByRole("heading", { name: zh.channel.promoRules })).toBeVisible();
    for (const rule of pickLocalizedList(channel.promoRules, locale)) {
      await expect(main.getByRole("listitem").filter({ hasText: rule })).toBeVisible();
    }

    await expect(main.getByRole("heading", { name: zh.channel.antiRemoval })).toBeVisible();
    for (const tip of pickLocalizedList(channel.antiRemovalTips.guidance!, locale)) {
      await expect(main.getByRole("listitem").filter({ hasText: tip })).toBeVisible();
    }

    await expect(main.getByRole("heading", { name: zh.channel.caseStudies, exact: true })).toBeVisible();
    const caseStudy = main.locator("article").filter({ hasText: pickLocalized(channel.caseStudies[0]!.summary, locale) });
    await expect(caseStudy).toBeVisible();
    await expect(caseStudy.getByRole("link", { name: new RegExp(zh.channel.source) })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    await expect(main.getByText(zh.channel.caseStudyExample)).toHaveCount(0);

    const verifiedRow = sidebar
      .locator("dl > div")
      .filter({ has: page.locator("dt", { hasText: zh.channel.quickSpecs.lastVerified }) });
    await expect(verifiedRow.locator(`time[datetime="${channel.lastVerifiedAt}"]`)).toBeVisible();

    await expect(main.getByRole("heading", { name: zh.channel.relatedChannels })).toBeVisible();
    const related = getRelatedChannels(channel, 3);
    expect(related.length).toBeGreaterThan(0);
    for (const r of related) {
      await expect(main.locator(`a[href="/${locale}/channels/${r.slug}"]`)).toBeVisible();
    }

    await expect(page.locator('aside[role="note"]')).toHaveCount(0);
  });

  test("has valid JSON-LD, canonical and hreflang links", async ({ page }) => {
    await page.goto(path);

    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(scripts.length).toBeGreaterThan(0);
    const graphs = scripts.map((s) => JSON.parse(s) as { "@context": string; "@graph": { "@type": string; url?: string }[] });
    const ld = graphs.find((g) => Array.isArray(g["@graph"]))!;
    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld["@graph"].map((n) => n["@type"])).toEqual(["WebPage", "Article", "FAQPage"]);
    expect(ld["@graph"][0]!.url).toMatch(/\/zh-Hant\/channels\/ptt-ios$/);

    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveCount(1);
    await expect(canonical).toHaveAttribute("href", /\/zh-Hant\/channels\/ptt-ios$/);

    const expectHreflang = async (lang: string, suffix: RegExp) => {
      const link = page.locator(`link[rel="alternate"][hreflang="${lang}"]`);
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute("href", suffix);
    };
    await expectHreflang("zh-Hant", /\/zh-Hant\/channels\/ptt-ios$/);
    await expectHreflang("en", /\/en\/channels\/ptt-ios$/);
    await expectHreflang("x-default", /\/zh-Hant\/channels\/ptt-ios$/);
  });
});

test.describe("machine-readable endpoints", () => {
  test("/sitemap.xml lists every channel in both locales", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("xml");
    const xml = await res.text();
    expect(xml).toContain("<urlset");
    for (const c of channels) {
      expect(xml).toContain(`/zh-Hant/channels/${c.slug}</loc>`);
      expect(xml).toContain(`/en/channels/${c.slug}</loc>`);
    }
    expect(xml).toMatch(/hreflang="x-default"/);
  });

  test("/robots.txt allows crawling and points to the sitemap", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const txt = await res.text();
    expect(txt).toMatch(/User-Agent: \*/i);
    expect(txt).toContain("Allow: /");
    expect(txt).toContain("Disallow: /api/");
    expect(txt).toMatch(/Sitemap: https?:\/\/\S+\/sitemap\.xml/);
  });

  test("/llms.txt describes all 27 real channels", async ({ request }) => {
    const res = await request.get("/llms.txt");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/plain");
    const txt = await res.text();
    expect(txt).toContain(`Channels: ${TOTAL}`);
    for (const c of channels) {
      expect(txt).toContain(`- slug: ${c.slug}`);
      expect(txt).toContain(`/en/channels/${c.slug}`);
      expect(txt).toContain(`- channel link: ${c.url}`);
    }
  });
});

test.describe("newsletter", () => {
  for (const locale of ["zh-Hant", "en"] as const) {
    test(`validates, subscribes and detects duplicates (${locale})`, async ({ page }, testInfo) => {
      const dict = getDictionary(locale).newsletter;
      await page.goto(`/${locale}`);
      const form = page.locator("#newsletter-signup form");
      const input = form.getByRole("textbox", { name: dict.emailLabel });
      const submit = form.getByRole("button", { name: dict.submit });
      await input.scrollIntoViewIfNeeded();

      // Invalid email → localized alert, and no request leaves the browser.
      const subscribeRequests: string[] = [];
      const onRequest = (r: { url(): string; method(): string }) => {
        if (r.method() === "POST" && new URL(r.url()).pathname === "/api/newsletter/subscribe") {
          subscribeRequests.push(r.url());
        }
      };
      page.on("request", onRequest);
      await input.fill("not-an-email");
      await submit.click();
      await expect(form.getByRole("alert")).toHaveText(dict.status.invalidEmail);
      await expect(input).toHaveAttribute("aria-invalid", "true");
      expect(subscribeRequests).toEqual([]);

      // Valid unique email → 201.
      const email = `e2e-${testInfo.project.name}-${locale}-${Date.now()}-${testInfo.workerIndex}@example.com`;
      await input.fill(email);
      await expect(form.getByRole("alert")).toHaveCount(0);
      const [created] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith("/api/newsletter/subscribe") && r.request().method() === "POST"),
        submit.click(),
      ]);
      expect(created.status()).toBe(201);
      // Exactly one POST so far: the invalid submit above sent nothing.
      expect(subscribeRequests).toHaveLength(1);
      await expect(form.getByRole("status")).toHaveText(dict.status.subscribed);

      // Same email (different case) again → 200 already subscribed.
      await input.fill(email.toUpperCase());
      const [duplicate] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith("/api/newsletter/subscribe") && r.request().method() === "POST"),
        submit.click(),
      ]);
      expect(duplicate.status()).toBe(200);
      expect(subscribeRequests).toHaveLength(2);
      page.off("request", onRequest);
      await expect(form.getByRole("status")).toHaveText(dict.status.alreadySubscribed);
      await expect(form.getByRole("alert")).toHaveCount(0);
    });
  }
});

/** Legacy brand names that must not appear in rendered chrome/titles (case-sensitive: "first users" is ordinary prose). */
const LEGACY_BRAND = /First[ -]Users|第一批用戶目錄/;
const EXPECTED_ORG = { "@type": "Organization", name: "FirstAtlas" };

async function jsonLdNodes(page: Page) {
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  return scripts.map((s) => JSON.parse(s) as Record<string, unknown>);
}

async function expectNoLegacyBrandInChrome(page: Page) {
  expect(await page.title()).not.toMatch(LEGACY_BRAND);
  expect(await page.getByRole("banner").innerText()).not.toMatch(LEGACY_BRAND);
  expect(await page.getByRole("contentinfo").innerText()).not.toMatch(LEGACY_BRAND);
}

test.describe("FirstAtlas branding", () => {
  for (const locale of ["zh-Hant", "en"] as const) {
    test(`directory (${locale}) title, header, footer and JSON-LD use FirstAtlas`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);

      await expect(page).toHaveTitle(
        locale === "en"
          ? "FirstAtlas — Distribution Channels for Indie Developers"
          : "FirstAtlas 首批用戶通路圖鑑｜獨立開發者推廣通路目錄",
      );

      const logo = page.getByRole("banner").getByRole("link").first();
      await expect(logo).toHaveAttribute("href", `/${locale}`);
      await expect(logo).toBeVisible();
      const brand = logo.getByText("FirstAtlas", { exact: false }).first();
      await expect(brand).toBeVisible();
      await expect(logo).toContainText("FirstAtlas", { useInnerText: true });
      // Both locales carry a subtitle; it is shown from sm up and hidden on narrow phones.
      const expectedSubtitle = locale === "zh-Hant" ? "首批用戶通路圖鑑" : "First-User Channel Atlas";
      expect(dict.site.brandSubtitle).toBe(expectedSubtitle);
      const subtitle = logo.getByText(expectedSubtitle, { exact: true });
      await expect(subtitle).toHaveCount(1);
      if ((page.viewportSize()?.width ?? 0) >= 640) {
        await expect(subtitle).toBeVisible();
        await expect(logo).toContainText(expectedSubtitle, { useInnerText: true });
      } else {
        await expect(subtitle).toBeHidden();
      }
      const otherSubtitle = locale === "zh-Hant" ? "First-User Channel Atlas" : "首批用戶通路圖鑑";
      await expect(logo).not.toContainText(otherSubtitle);

      const footerBrand = page.getByRole("contentinfo").locator("strong");
      await expect(footerBrand).toBeVisible();
      await expect(footerBrand).toHaveText(dict.site.brand, { useInnerText: true });
      await expect(footerBrand).toHaveText("FirstAtlas", { useInnerText: true });

      const ld = (await jsonLdNodes(page)).find((n) => n["@type"] === "CollectionPage") as
        | { publisher: Record<string, unknown> }
        | undefined;
      expect(ld?.publisher).toMatchObject(EXPECTED_ORG);

      await expectNoLegacyBrandInChrome(page);
    });
  }

  test("channel detail title ends with ' | FirstAtlas' and JSON-LD names the FirstAtlas org", async ({ page }) => {
    const channel = getChannelBySlug("ptt-ios")!;
    for (const locale of ["zh-Hant", "en"] as const) {
      await page.goto(`/${locale}/channels/${channel.slug}`);
      const title = await page.title();
      expect(title).toBe(`${getDictionary(locale).seo.channelTitle(pickLocalized(channel.name, locale))} | FirstAtlas`);
      expect(title.endsWith(" | FirstAtlas")).toBe(true);

      const logo = page.getByRole("banner").getByRole("link").first();
      await expect(logo).toBeVisible();
      await expect(logo).toContainText("FirstAtlas", { useInnerText: true });
      const subtitle = logo.getByText(getDictionary(locale).site.brandSubtitle, { exact: true });
      if ((page.viewportSize()?.width ?? 0) >= 640) await expect(subtitle).toBeVisible();
      else await expect(subtitle).toBeHidden();
      const footerBrand = page.getByRole("contentinfo").locator("strong");
      await expect(footerBrand).toBeVisible();
      await expect(footerBrand).toHaveText("FirstAtlas", { useInnerText: true });

      const graph = (await jsonLdNodes(page)).find((n) => Array.isArray(n["@graph"]))!["@graph"] as Record<
        string,
        unknown
      >[];
      const article = graph.find((n) => n["@type"] === "Article")!;
      expect(article.author).toMatchObject(EXPECTED_ORG);
      expect(article.publisher).toMatchObject(EXPECTED_ORG);

      await expectNoLegacyBrandInChrome(page);
    }
  });

  test("/llms.txt opens with the FirstAtlas heading", async ({ request }) => {
    const txt = await (await request.get("/llms.txt")).text();
    expect(txt.split("\n")[0]).toBe("# FirstAtlas (首批用戶通路圖鑑)");
    expect(txt).not.toMatch(LEGACY_BRAND);
  });
});

test.describe("clear-all filters button", () => {
  const clearAll = (page: Page, locale: Locale) =>
    page.getByRole("button", { name: getDictionary(locale).filters.clearAll, exact: true });
  /** DOM-level lookup (includes CSS/ARIA-hidden nodes): the contract is conditional rendering, not hiding. */
  const clearAllInDom = (page: Page, locale: Locale) =>
    page.locator("main button").filter({ hasText: getDictionary(locale).filters.clearAll });
  async function expectClearAllNotRendered(page: Page, locale: Locale) {
    await expect(clearAllInDom(page, locale)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: getDictionary(locale).filters.clearAll, exact: true, includeHidden: true }),
    ).toHaveCount(0);
  }

  for (const locale of ["zh-Hant", "en"] as const) {
    test(`(${locale}) hidden initially, shown for a facet or a query, hidden again after reset`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.clock.install();
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      await expect(page.getByText(statusText(locale, TOTAL))).toBeVisible();
      await expectClearAllNotRendered(page, locale);

      // Facet filter → visible; clicking it resets and hides it.
      await page
        .getByRole("group", { name: dict.filters.audienceType })
        .getByRole("button", { name: dict.enums.audienceType.builders.label })
        .click();
      await expect(clearAll(page, locale)).toBeVisible();
      await clearAll(page, locale).click();
      await expectClearAllNotRendered(page, locale);
      await expect(cards(page, locale)).toHaveCount(TOTAL);
      await expect.poll(() => searchOf(page)).toBe("");

      // Search query only → visible; reset hides it and clears the textbox.
      // Wait for the 250ms debounce to write ?q=ptt and for the results to narrow before resetting.
      const search = page.getByRole("textbox", { name: dict.filters.searchLabel });
      const pttCount = filterChannels(channels, { ...emptyFilterParams(), q: "ptt" }).length;
      expect(pttCount).toBeGreaterThan(0);
      expect(pttCount).toBeLessThan(TOTAL);
      await search.fill("ptt");
      await expect.poll(() => searchOf(page)).toBe("q=ptt");
      await expect(cards(page, locale)).toHaveCount(pttCount);
      await expect(page.getByText(statusText(locale, pttCount))).toBeVisible();
      await expect(clearAll(page, locale)).toBeVisible();
      await clearAll(page, locale).click();
      await expectClearAllNotRendered(page, locale);
      await expect(search).toHaveValue("");
      await expect(cards(page, locale)).toHaveCount(TOTAL);
      await expect.poll(() => searchOf(page)).toBe("");
      // Well past the debounce window: nothing may re-write the query.
      await page.clock.runFor(600);
      expect(searchOf(page)).toBe("");
      await expect(cards(page, locale)).toHaveCount(TOTAL);
    });

    test(`(${locale}) reset before the search debounce fires leaves the URL empty`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.clock.install();
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const search = page.getByRole("textbox", { name: dict.filters.searchLabel });
      await page.clock.pauseAt(new Date(Date.now() + 1000));
      await search.fill("ptt");
      await page.clock.runFor(249);
      expect(searchOf(page)).toBe("");
      await clearAll(page, locale).click();
      await expectClearAllNotRendered(page, locale);
      await expect(search).toHaveValue("");
      // A stale debounce timer would restore ?q=ptt after 250ms.
      await page.clock.runFor(600);
      expect(searchOf(page)).toBe("");
      await expect(cards(page, locale)).toHaveCount(TOTAL);
      await expectClearAllNotRendered(page, locale);
    });

    test(`(${locale}) visible when landing directly on a filtered URL`, async ({ page }) => {
      await page.goto(`/${locale}?region=zh-TW`);
      await waitForDirectory(page, locale);
      await expect(clearAll(page, locale)).toBeVisible();
      await clearAll(page, locale).click();
      await expectClearAllNotRendered(page, locale);
      await expect.poll(() => searchOf(page)).toBe("");

      await page.goto(`/${locale}?q=ptt`);
      await waitForDirectory(page, locale);
      await expect(clearAll(page, locale)).toBeVisible();
    });
  }
});

/**
 * Runs in the browser. Measures a card summary that is clamped to two lines with CSS:
 * returns the computed clamp, its line metrics, and whether ancestors clip the visible lines.
 */
function summaryMetrics(el: Element) {
  const style = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const lineHeight = parseFloat(style.lineHeight);
  const clips: string[] = [];
  if (el.scrollWidth > el.clientWidth + 1) clips.push(`own overflow ${el.scrollWidth}>${el.clientWidth}`);
  for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(a);
    const r = a.getBoundingClientRect();
    if (overflowY !== "visible" && (rect.top < r.top - 1 || rect.bottom > r.bottom + 1)) clips.push("vertical: " + a.tagName);
    if (overflowX !== "visible" && (rect.left < r.left - 1 || rect.right > r.right + 1)) clips.push(`<${a.tagName.toLowerCase()}>`);
  }
  return {
    lineClamp: style.webkitLineClamp,
    overflow: style.overflow,
    visible: style.display !== "none" && style.visibility === "visible" && rect.width > 0 && rect.height > 0,
    lineHeight,
    clientHeight: el.clientHeight,
    scrollHeight: el.scrollHeight,
    clips,
  };
}

test.describe("card summaries are clamped to two lines with CSS", () => {
  test("EN PTT EZsoft: full text is in the DOM (no JS truncation) but only two lines show", async ({ page }) => {
    const ezsoft = getChannelBySlug("ptt-ezsoft")!;
    await page.goto("/en");
    await waitForDirectory(page, "en");
    const summary = cardSummary(card(page, "en", ezsoft.name.en));
    await expect(summary).toHaveCount(1);
    await expect(summary).toHaveText(ezsoft.summary.en);
    const text = (await summary.textContent())!;
    expect(text.endsWith("under the [自製] tag.")).toBe(true);
    expect(text).not.toMatch(/…|\.\.\.$/);
    await expect(summary).toBeVisible();
    const m = await summary.evaluate(summaryMetrics);
    expect(m.lineClamp).toBe("2");
    expect(m.overflow).toBe("hidden");
    expect(m.clientHeight).toBeLessThanOrEqual(Math.ceil(2 * m.lineHeight) + 1);
    // This summary is longer than two lines, so the clamp actually hides the rest.
    expect(m.scrollHeight).toBeGreaterThan(m.clientHeight);
    expect(m.clips).toEqual([]);
  });

  for (const locale of ["zh-Hant", "en"] as const) {
    test(`every card summary on /${locale} is the full text, line-clamp-2, at most two lines tall`, async ({
      page,
    }) => {
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      await expect(cards(page, locale)).toHaveCount(TOTAL);
      for (const c of channels) {
        const summary = cardSummary(card(page, locale, pickLocalized(c.name, locale)));
        await expect(summary).toHaveCount(1);
        await expect(summary).toHaveText(pickLocalized(c.summary, locale));
        const m = await summary.evaluate(summaryMetrics);
        expect(m.visible, c.slug).toBe(true);
        expect(m.lineClamp, c.slug).toBe("2");
        expect(m.clientHeight, c.slug).toBeLessThanOrEqual(Math.ceil(2 * m.lineHeight) + 1);
        // Reserved height keeps one-line summaries from shrinking the card.
        expect(m.clientHeight, c.slug).toBeGreaterThanOrEqual(Math.floor(2 * m.lineHeight) - 1);
        expect(m.clips, c.slug).toEqual([]);
      }
    });
  }
});
