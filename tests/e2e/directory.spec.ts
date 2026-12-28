import { expect, test, type Locator, type Page } from "@playwright/test";
import { getChannelBySlug } from "../../src/lib/channels";
import { emptyFilterParams, filterChannels, getQuickFilterCounts, serializeFilterParams } from "../../src/lib/channel-filters";
import { getKeyRuleLine, getSameFoldNeighbors, hasRealCaseStudy } from "../../src/lib/folded-map";
import { getDictionary, pickLocalized, pickLocalizedList, type Locale } from "../../src/lib/i18n";
import { getPostingGuide } from "../../src/lib/posting-guides";
import {
  card,
  cardRule,
  cards,
  channels,
  expectNoHorizontalOverflow,
  languageNav,
  openAdvanced,
  quickFilters,
  searchOf,
  statusText,
  TOTAL,
  waitForDirectory,
} from "./helpers";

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

/**
 * The results-row "clear all filters" button. The advanced panel carries its own copy of the
 * button (always rendered, hidden while the panel is closed), so it is excluded here.
 */
function clearAllButtons(page: Page, locale: Locale) {
  return page
    .locator("main #dir button:not(#advanced-filters button)")
    .filter({ hasText: getDictionary(locale).filters.clearAll });
}

test.describe("directory (zh-TW browser)", () => {
  test.use({ locale: "zh-TW" });

  test("/ redirects a zh-TW browser to /zh-Hant and lists all 27 real channels without a sample banner", async ({ page }) => {
    // Redirect decision details (cookie / Accept-Language / country / headers) live in audit-fix.spec.ts.
    const response = await page.goto("/");
    expect(response?.ok()).toBe(true);
    expect(response?.request().redirectedFrom()?.url()).toMatch(/\/$/);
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
});

test.describe("directory", () => {
  test("multi-facet filtering + keyword search updates URL and count; reset restores all", async ({ page }) => {
    await page.goto("/zh-Hant");
    await waitForDirectory(page, "zh-Hant");

    // 1) audience = real-customers via the "真實客戶 9" quick filter
    const realChip = quickFilters(page, "zh-Hant").getByRole("button", { name: zh.foldedMap.index.filterReal(9), exact: true });
    await realChip.click();
    await expect(realChip).toHaveAttribute("aria-pressed", "true");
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
    await clearAllButtons(page, "zh-Hant").click();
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
    const nav = await languageNav(page, "zh-Hant");
    const enLink = nav.getByRole("link", { name: "EN" });
    // The SSR fallback renders links without the query; wait for the hydrated version.
    await expect(enLink).toHaveAttribute("href", `/en?${query}`);
    await enLink.click();
    await expect(page).toHaveURL(`/en?${query}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await waitForDirectory(page, "en");
    await expect(page.getByText(statusText("en", count))).toBeVisible();

    // Change filters client-side, then switch back: the new query must carry over.
    // The audience quick filters are single-select, so "Builders" replaces "Real customers".
    // Counts are live, so after Taiwan + real-customers the Builders pill is no longer "Builders 12".
    const buildersAfterTw = filterChannels(channels, {
      ...emptyFilterParams(),
      audienceType: ["builders"],
      localeRegion: ["zh-TW"],
    }).length;
    await quickFilters(page, "en")
      .getByRole("button", { name: en.foldedMap.index.filterBuild(buildersAfterTw), exact: true })
      .click();
    const next = "audience=builders&region=zh-TW";
    await expect.poll(() => new URL(page.url()).search).toBe(`?${next}`);
    const enNav = await languageNav(page, "en");
    await expect(enNav.getByRole("link", { name: "繁中" })).toHaveAttribute("href", `/zh-Hant?${next}`);
    await enNav.getByRole("link", { name: "繁中" }).click();
    await expect(page).toHaveURL(`/zh-Hant?${next}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
  });

  test("language switcher on a channel page stays on the same channel", async ({ page }) => {
    const channel = getChannelBySlug("ptt-ios")!;
    await page.goto("/zh-Hant/channels/ptt-ios");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(channel.name.zhHant);

    const enLink = (await languageNav(page, "zh-Hant")).getByRole("link", { name: "EN" });
    await expect(enLink).toHaveAttribute("href", "/en/channels/ptt-ios");
    await enLink.click();
    await expect(page).toHaveURL("/en/channels/ptt-ios");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(channel.name.en);

    await (await languageNav(page, "en")).getByRole("link", { name: "繁中" }).click();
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
        ["x-default", /\/en$/],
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

const HEADER_LOGO_PATH = "/brand/firstatlas-icon-light.svg";
const FOOTER_LOGO_PATH = "/brand/firstatlas-icon-dark.svg";

/** Asserts `img` is the decorative (alt=""), decoded, square folded-map logo at `path`, sized within [min, max] px. */
async function expectBrandLogo(img: Locator, path: string, min: number, max: number) {
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute("alt", "");
  const info = await img.evaluate(async (el: HTMLImageElement) => {
    await el.decode();
    return { src: el.currentSrc || el.src, naturalWidth: el.naturalWidth, naturalHeight: el.naturalHeight };
  });
  const url = new URL(info.src);
  expect(url.origin).toBe(new URL(img.page().url()).origin);
  expect(url.pathname).toBe(path);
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
        await expectBrandLogo(headerImgs.first(), HEADER_LOGO_PATH, 30, 44);
        // The retired lucide Layers icon (or any inline svg) must not come back as a fallback.
        await expect(brandLink.locator("svg.lucide-layers")).toHaveCount(0);
        await expect(brandLink.locator("svg")).toHaveCount(0);

        const footerBrand = page.getByRole("contentinfo").getByRole("link", { name: brand });
        await expect(footerBrand).toHaveAttribute("href", `/${locale}`);
        const footerImgs = footerBrand.locator("img");
        await expect(footerImgs).toHaveCount(1);
        await footerBrand.scrollIntoViewIfNeeded();
        await expectBrandLogo(footerImgs.first(), FOOTER_LOGO_PATH, 24, 36);
        await expect(footerBrand.locator("svg")).toHaveCount(0);

        await expectNoHorizontalOverflow(page);
      });
    }
  }
});

test.describe("channel detail", () => {
  const channel = getChannelBySlug("ptt-ios")!;
  const locale: Locale = "zh-Hant";
  const path = `/${locale}/channels/${channel.slug}`;
  const t = zh.foldedMap.detail;

  /** A `.detail-block` main-column section, located by its h2. */
  const block = (page: Page, heading: string) =>
    page
      .locator("main section.detail-block")
      .filter({ has: page.getByRole("heading", { level: 2, name: heading, exact: true }) });

  test("renders all required fields", async ({ page }) => {
    await page.goto(path);
    const main = page.locator("main");

    await expect(main.getByRole("heading", { level: 1 })).toHaveText(pickLocalized(channel.name, locale));
    await expect(main.locator(".dhero .sum")).toHaveText(pickLocalized(channel.summary, locale));

    const external = main.getByRole("link", { name: new RegExp(zh.channel.visitChannel) });
    await expect(external).toHaveCount(1);
    await expect(external).toHaveAttribute("href", channel.url);
    await expect(external).toHaveAttribute("target", "_blank");
    await expect(external).toHaveAttribute("rel", "noopener noreferrer");

    // Chips under the title: audience, promo friendliness, platform, region, pricing and last verified.
    const chips = main.locator(".dhero .chips");
    for (const label of [
      zh.enums.audienceType[channel.audienceType].label,
      zh.enums.platform[channel.platform].label,
      zh.enums.localeRegion[channel.localeRegion].label,
      zh.enums.pricing[channel.pricing].label,
    ]) {
      await expect(chips.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(chips.getByText(zh.enums.promoFriendliness[channel.promoFriendliness].label, { exact: false })).toBeVisible();
    await expect(chips.locator(`time[datetime="${channel.lastVerifiedAt}"]`)).toHaveText(
      zh.foldedMap.zoom.verifiedMeta(channel.lastVerifiedAt),
    );

    // Promotion rules (numbered) + who is here.
    const rules = block(page, t.promoRulesTitle);
    await expect(rules).toBeVisible();
    const ruleList = pickLocalizedList(channel.promoRules, locale);
    await expect(rules.locator("ol.rules > li")).toHaveCount(ruleList.length);
    for (const [i, rule] of ruleList.entries()) {
      const li = rules.locator("ol.rules > li").nth(i);
      await expect(li).toContainText(rule);
      await expect(li.locator(".n")).toHaveText(String(i + 1));
    }
    await expect(rules).toContainText(t.whoIsHerePrefix + pickLocalized(channel.targetAudience, locale));

    // Anti-removal tips.
    const tips = block(page, t.tipsTitle);
    await expect(tips.getByRole("heading", { level: 3, name: zh.channel.guidance })).toBeVisible();
    for (const tip of pickLocalizedList(channel.antiRemovalTips.guidance!, locale)) {
      await expect(tips.getByRole("listitem").filter({ hasText: tip })).toBeVisible();
    }

    // Sourced case study with an external source link.
    expect(hasRealCaseStudy(channel)).toBe(true);
    const cases = block(page, t.caseStudySourcedTitle);
    await expect(cases).toHaveAttribute("id", "case-study");
    const caseStudy = cases.locator("article").filter({ hasText: pickLocalized(channel.caseStudies[0]!.summary, locale) });
    await expect(caseStudy).toBeVisible();
    const source = caseStudy.getByRole("link", { name: new RegExp(t.sourceLinkPrefix) });
    await expect(source).toHaveAttribute("href", channel.caseStudies[0]!.sourceUrl!);
    await expect(source).toHaveAttribute("rel", "noopener noreferrer");
    await expect(source).toHaveAttribute("target", "_blank");
    await expect(main.getByText(zh.channel.caseStudyExample)).toHaveCount(0);

    // Spec box.
    const spec = main.locator("aside.side section.spec");
    for (const [term, value] of [
      [t.specAudience, zh.enums.audienceType[channel.audienceType].label],
      [t.specFriendliness, zh.enums.promoFriendliness[channel.promoFriendliness].label],
      [t.specPricing, zh.enums.pricing[channel.pricing].label],
      [t.specVerified, channel.lastVerifiedAt],
    ]) {
      const row = spec.locator("> div").filter({ has: page.locator("span", { hasText: term }) });
      await expect(row.locator("b")).toHaveText(value);
    }

    // Same-fold neighbors.
    const near = main.locator("aside.side section.near");
    await expect(near.getByRole("heading", { name: t.nearbyTitle })).toBeVisible();
    const related = getSameFoldNeighbors(channel, channels, 3);
    expect(related.length).toBe(3);
    await expect(near.locator("a")).toHaveCount(related.length);
    for (const r of related) {
      await expect(near.locator(`a[href="/${locale}/channels/${r.slug}"]`)).toBeVisible();
    }

    await expect(page.locator('aside[role="note"]')).toHaveCount(0);
  });

  test("checklist lists actionable to-dos and the copy button includes the example template", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await page.goto(path);
    const check = page.locator("aside.side section.check");
    await expect(check.getByRole("heading", { name: t.checklistTitle })).toBeVisible();
    const guide = getPostingGuide(channel.slug)!;
    const todos = pickLocalizedList(guide.checklist, locale);
    await expect(check.getByRole("checkbox")).toHaveCount(todos.length);
    for (const todo of todos) await expect(check.getByRole("checkbox", { name: todo, exact: true })).toBeVisible();
    // Items are tickable.
    const first = check.getByRole("checkbox").first();
    await first.check();
    await expect(first).toBeChecked();

    const button = check.getByRole("button", { name: zh.channel.copyChecklist.button });
    const status = check.getByRole("status");
    await expect(status).toHaveText("");
    await button.click();
    await expect(status).toHaveText(zh.channel.copyChecklist.copied);

    const text = await page.evaluate(() => navigator.clipboard.readText());
    const name = pickLocalized(channel.name, locale);
    const c = zh.channel.checklistText;
    expect(text).toContain(c.title(name));
    expect(text).toContain(c.channelLine(name, channel.url));
    expect(text).toContain(c.todos);
    for (const todo of todos) expect(text).toContain(`- [ ] ${todo}`);
    expect(text).toContain(c.templateTitle);
    expect(text).toContain(pickLocalized(guide.template.title, locale));
    expect(text).toContain(c.templateBody);
    expect(text).toContain(pickLocalized(guide.template.body, locale));
    expect(text).toContain(c.attribution);
    expect(text).not.toContain(pickLocalizedList(channel.promoRules, locale)[0]);
    expect(text).not.toMatch(/<[a-z][^>]*>/i); // plain text, no markup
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
    await expectHreflang("x-default", /\/en\/channels\/ptt-ios$/);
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

  test("/llms.txt carries no legacy weekly promise (每週 3 個 / 3 channels)", async ({ request }) => {
    const res = await request.get("/llms.txt");
    expect(res.status()).toBe(200);
    const txt = await res.text();
    expect(txt).not.toMatch(/每週\s*3\s*個/);
    // Lookbehind so "13 channels" / "23 channels" style counts are not false positives.
    expect(txt).not.toMatch(/(?<!\d)3\s+channels/i);
    expect(txt).not.toMatch(/3 tested channels|3 channels (a|per|every) week/i);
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

  for (const locale of ["zh-Hant", "en"] as const) {
    test(`maps mocked API responses to localized feedback and posts the right payload (${locale})`, async ({ page }) => {
      const dict = getDictionary(locale).newsletter;
      const queue: ({ status: number } | "abort")[] = [{ status: 201 }, { status: 200 }, { status: 400 }, { status: 500 }, "abort"];
      const bodies: unknown[] = [];
      await page.route("**/api/newsletter/subscribe", async (route) => {
        bodies.push(route.request().postDataJSON());
        const next = queue.shift()!;
        if (next === "abort") return route.abort("failed");
        return route.fulfill({ status: next.status, contentType: "application/json", body: "{}" });
      });
      await page.goto(`/${locale}`);
      const form = page.locator("#newsletter-signup form");
      const input = form.getByRole("textbox", { name: dict.emailLabel });
      const submit = form.getByRole("button", { name: dict.submit });
      await input.scrollIntoViewIfNeeded();

      // Empty and malformed input never reach the API.
      await submit.click();
      await expect(form.getByRole("alert")).toHaveText(dict.status.invalidEmail);
      await input.fill("a@b");
      await submit.click();
      await expect(form.getByRole("alert")).toHaveText(dict.status.invalidEmail);
      expect(bodies).toEqual([]);

      const expectations: [string, "status" | "alert"][] = [
        [dict.status.subscribed, "status"],
        [dict.status.alreadySubscribed, "status"],
        [dict.status.invalidEmail, "alert"],
        [dict.status.error, "alert"],
        [dict.status.network, "alert"],
      ];
      for (const [i, [message, role]] of expectations.entries()) {
        await input.fill(`  mock-${i}@example.com `);
        await submit.click();
        await expect(form.getByRole(role).filter({ hasText: message })).toHaveText(message);
        await expect(input).toHaveAttribute("aria-invalid", role === "alert" ? "true" : "false");
        if (role === "status") await expect(form.getByRole("alert")).toHaveCount(0);
        await expect(submit).toBeEnabled();
      }
      expect(bodies).toEqual(
        expectations.map((_, i) => ({ email: `mock-${i}@example.com`, locale, source: "directory" })),
      );
    });
  }

  test("detail-page banner posts with source \"footer\"", async ({ page }) => {
    const bodies: unknown[] = [];
    await page.route("**/api/newsletter/subscribe", async (route) => {
      bodies.push(route.request().postDataJSON());
      await route.fulfill({ status: 201, contentType: "application/json", body: "{}" });
    });
    const dict = en.newsletter;
    await page.goto("/en/channels/product-hunt");
    await expect(page.locator("#newsletter-signup")).toHaveCount(1);
    const form = page.locator("#newsletter-signup form");
    await form.getByRole("textbox", { name: dict.emailLabel }).fill("detail@example.com");
    await form.getByRole("button", { name: dict.submit }).click();
    await expect(form.getByRole("status")).toHaveText(dict.status.subscribed);
    expect(bodies).toEqual([{ email: "detail@example.com", locale: "en", source: "footer" }]);
  });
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

      const footerBrand = page.getByRole("contentinfo").locator("a.brand");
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
      const footerBrand = page.getByRole("contentinfo").locator("a.brand");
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
  /**
   * DOM-level lookup (includes CSS/ARIA-hidden nodes): the contract is conditional rendering, not hiding.
   * Only the advanced panel's own (hidden while closed) reset button may remain in the DOM.
   */
  async function expectClearAllNotRendered(page: Page, locale: Locale) {
    await expect(clearAllButtons(page, locale)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: getDictionary(locale).filters.clearAll, exact: true, includeHidden: true }),
    ).toHaveCount(1);
    await expect(page.locator("#advanced-filters")).toBeHidden();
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
      await quickFilters(page, locale)
        .getByRole("button", { name: dict.foldedMap.index.filterBuild(12), exact: true })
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

test.describe("index cards", () => {
  for (const locale of ["zh-Hant", "en"] as const) {
    test(`every card on /${locale} links to its channel with name, audience, meta and one-line key rule`, async ({
      page,
    }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      await expect(cards(page, locale)).toHaveCount(TOTAL);
      for (const c of channels) {
        const el = card(page, locale, pickLocalized(c.name, locale));
        await expect(el, c.slug).toHaveCount(1);
        await expect(el).toHaveAttribute("href", `/${locale}/channels/${c.slug}`);
        await expect(el.locator(".aud")).toHaveText(dict.enums.audienceType[c.audienceType].label);
        const meta = el.locator(".meta");
        await expect(meta).toContainText(dict.enums.platform[c.platform].label);
        await expect(meta).toContainText(dict.enums.pricing[c.pricing].label);
        if (hasRealCaseStudy(c)) await expect(meta).toContainText(dict.foldedMap.index.hasCaseBadge);
        else await expect(meta).not.toContainText(dict.foldedMap.index.hasCaseBadge);
        const rule = cardRule(el);
        await expect(rule).toHaveText(getKeyRuleLine(c, locale));
      }
    });
  }
});

test.describe("first-visit usability fixes", () => {
  for (const locale of ["zh-Hant", "en"] as const) {
    test(`(${locale}) stacked filters show removable chips, clear all, and live quick-filter counts`, async ({ page }) => {
      const dict = getDictionary(locale);
      const idx = dict.foldedMap.index;
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);

      await quickFilters(page, locale)
        .getByRole("button", { name: new RegExp(`^${idx.filterTw(0).replace(/ 0$/, "")}`) })
        .click();
      await quickFilters(page, locale)
        .getByRole("button", { name: new RegExp(`^${idx.filterReal(0).replace(/ 0$/, "")}`) })
        .click();

      const stacked = { ...emptyFilterParams(), audienceType: ["real-customers" as const], localeRegion: ["zh-TW" as const] };
      const counts = getQuickFilterCounts(channels, stacked);
      expect(counts.realCustomers).toBe(filterChannels(channels, stacked).length);
      expect(counts.realCustomers).toBeLessThan(9);
      await expect(quickFilters(page, locale).getByRole("button", { name: idx.filterReal(counts.realCustomers), exact: true })).toBeVisible();
      await expect(quickFilters(page, locale).getByRole("button", { name: idx.filterTw(counts.taiwan), exact: true })).toBeVisible();

      const active = page.getByRole("group", { name: dict.filters.activeFilters });
      await expect(active).toBeVisible();
      await expect(active.getByRole("button", { name: dict.filters.removeFilter(dict.enums.audienceType["real-customers"].label) })).toBeVisible();
      await expect(active.getByRole("button", { name: dict.filters.removeFilter(dict.enums.localeRegion["zh-TW"].label) })).toBeVisible();
      await expect(active.getByRole("button", { name: dict.filters.clearAll, exact: true })).toBeVisible();

      await page.getByRole("textbox", { name: dict.filters.searchLabel }).fill("iOS");
      await expect.poll(() => searchOf(page)).toContain("q=iOS");
      const withQuery = { ...stacked, q: "iOS" };
      const queryCounts = getQuickFilterCounts(channels, withQuery);
      await expect(quickFilters(page, locale).getByRole("button", { name: idx.filterTw(queryCounts.taiwan), exact: true })).toBeVisible();
      await expect(active.getByRole("button", { name: dict.filters.removeFilter("iOS") })).toBeVisible();
      await expect(card(page, locale, locale === "en" ? "Reddit r/iOSApps" : "Reddit r/iOSApps")).toHaveCount(0);

      await active.getByRole("button", { name: dict.filters.removeFilter(dict.enums.audienceType["real-customers"].label) }).click();
      await expect.poll(() => searchOf(page)).toBe("q=iOS&region=zh-TW");
      await active.getByRole("button", { name: dict.filters.clearAll, exact: true }).click();
      await expect(cards(page, locale)).toHaveCount(TOTAL);
    });

    test(`(${locale}) channel visit button does not repeat the guide step number`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}/channels/ptt-ios`);
      const visit = page.getByRole("link", { name: new RegExp(dict.channel.visitChannel) });
      await expect(visit).toHaveCount(1);
      await expect(visit.locator(".step-badge")).toHaveCount(0);
      await expect(page.locator(".next-steps-final b")).toHaveText("4");
    });
  }

  test("English hero stats keep spaces between the number, label and subtitle", async ({ page }) => {
    await page.goto("/en");
    const proof = page.locator("#map .hero-proof > div").first();
    const text = ((await proof.textContent()) ?? "").replace(/\s+/g, " ").trim();
    expect(text).toMatch(/^27 channels one plot, one rulebook$/);
    expect(text).not.toContain("channelsone");
  });

  test("PTT iOS page distinguishes iAPP from promo-category posts using verified v7.0 rules", async ({ page }) => {
    await page.goto("/zh-Hant/channels/ptt-ios");
    const rules = page.locator("#promo-rules");
    await expect(rules).toContainText("[iAPP]");
    await expect(rules).toContainText("[廣宣]");
    await expect(rules).toContainText("週一");
    await expect(rules).toContainText("置底專區");
    await expect(page.locator("#post-template")).toContainText("發文範本（範例）");
    await expect(page.locator("#post-template")).toContainText("[iAPP]");
  });
});
