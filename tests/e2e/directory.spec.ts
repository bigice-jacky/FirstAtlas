import { expect, test, type Page } from "@playwright/test";
import { getAllChannels, getChannelBySlug, getRelatedChannels } from "../../src/lib/channels";
import { emptyFilterParams, filterChannels, serializeFilterParams } from "../../src/lib/channel-filters";
import { getDictionary, pickLocalized, pickLocalizedList, type Locale } from "../../src/lib/i18n";

const channels = getAllChannels();
const TOTAL = channels.length;
const zh = getDictionary("zh-Hant");
const en = getDictionary("en");

function statusText(locale: Locale, shown: number, total = TOTAL) {
  return locale === "en" ? `Showing ${shown} of ${total} channels` : `顯示 ${shown} / ${total} 個通路`;
}

/** Channel cards rendered in the directory grid. */
function cards(page: Page, locale: Locale) {
  return page.locator(`main .cards > a[href^="/${locale}/channels/"]`);
}

/** Waits until the interactive (client) directory replaced the SSR fallback. */
async function waitForDirectory(page: Page, locale: Locale) {
  const dict = getDictionary(locale);
  await expect(page.getByRole("textbox", { name: dict.filters.searchLabel })).toBeVisible();
}

async function pickFacet(page: Page, locale: Locale, facet: "localeRegion", value: "zh-TW") {
  const dict = getDictionary(locale);
  const panel = page.getByRole("region", { name: dict.filters.heading });
  await panel.locator("summary", { hasText: dict.filters[facet] }).click();
  const checkbox = panel.getByRole("checkbox", { name: dict.enums[facet][value].label });
  await checkbox.check();
  await expect(checkbox).toBeChecked();
}

function searchOf(page: Page) {
  return new URL(page.url()).searchParams.toString();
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
    await expect(page.getByText(statusText("zh-Hant", count))).toBeVisible();
    await expect(cards(page, "zh-Hant")).toHaveCount(count);
    await expect.poll(() => searchOf(page)).toBe(serializeFilterParams(expected));

    // 2) + region = zh-TW
    await pickFacet(page, "zh-Hant", "localeRegion", "zh-TW");
    expected = { ...expected, localeRegion: ["zh-TW"] } as typeof expected;
    count = filterChannels(channels, expected).length;
    expect(count).toBeGreaterThan(1);
    expect(count).toBeLessThan(TOTAL);
    await expect(page.getByText(statusText("zh-Hant", count))).toBeVisible();
    await expect(cards(page, "zh-Hant")).toHaveCount(count);
    await expect.poll(() => searchOf(page)).toBe("audience=real-customers&region=zh-TW");

    // 3) + keyword with double spaces (debounced URL write, normalized q)
    const rawQuery = "  ptt   IOS ";
    await page.getByRole("textbox", { name: zh.filters.searchLabel }).fill(rawQuery);
    const withQuery = { ...expected, q: rawQuery };
    const matches = filterChannels(channels, withQuery);
    expect(matches.map((c) => c.slug)).toContain("ptt-ios");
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
    await nav.getByRole("link", { name: "EN" }).click();
    await expect(page).toHaveURL(`/en?${query}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await waitForDirectory(page, "en");
    await expect(page.getByText(statusText("en", count))).toBeVisible();

    // Change filters client-side, then switch back: the new query must carry over.
    await page
      .getByRole("group", { name: en.filters.audienceType })
      .getByRole("button", { name: en.enums.audienceType.builders.label })
      .click();
    const next = "audience=real-customers%2Cbuilders&region=zh-TW";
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

    await page.getByRole("navigation", { name: zh.nav.switchLanguage }).getByRole("link", { name: "EN" }).click();
    await expect(page).toHaveURL("/en/channels/ptt-ios");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(channel.name.en);

    await page.getByRole("navigation", { name: en.nav.switchLanguage }).getByRole("link", { name: "繁中" }).click();
    await expect(page).toHaveURL("/zh-Hant/channels/ptt-ios");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(channel.name.zhHant);
  });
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

    const header = main.locator("header");
    for (const label of [
      zh.enums.platform[channel.platform].label,
      zh.enums.localeRegion[channel.localeRegion].label,
      zh.enums.pricing[channel.pricing].label,
      zh.enums.audienceType[channel.audienceType].label,
      zh.enums.promoFriendliness[channel.promoFriendliness].label,
    ]) {
      await expect(header.getByText(label, { exact: true })).toBeVisible();
    }

    await expect(main.getByRole("heading", { name: zh.channel.targetAudience })).toBeVisible();
    await expect(main.getByText(pickLocalized(channel.targetAudience, locale))).toBeVisible();
    for (const p of channel.productTypes) {
      await expect(main.locator("section").first().getByText(zh.enums.productType[p].label, { exact: true })).toBeVisible();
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

    await expect(header.getByText(zh.channel.lastVerified)).toBeVisible();
    await expect(header.locator(`time[datetime="${channel.lastVerifiedAt}"]`)).toBeVisible();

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

      // Invalid email → localized alert, no request.
      await input.fill("not-an-email");
      await submit.click();
      await expect(form.getByRole("alert")).toHaveText(dict.status.invalidEmail);
      await expect(input).toHaveAttribute("aria-invalid", "true");

      // Valid unique email → 201.
      const email = `e2e-${testInfo.project.name}-${locale}-${Date.now()}-${testInfo.workerIndex}@example.com`;
      await input.fill(email);
      await expect(form.getByRole("alert")).toHaveCount(0);
      const [created] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith("/api/newsletter/subscribe") && r.request().method() === "POST"),
        submit.click(),
      ]);
      expect(created.status()).toBe(201);
      await expect(form.getByRole("status")).toHaveText(dict.status.subscribed);

      // Same email (different case) again → 200 already subscribed.
      await input.fill(email.toUpperCase());
      const [duplicate] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith("/api/newsletter/subscribe") && r.request().method() === "POST"),
        submit.click(),
      ]);
      expect(duplicate.status()).toBe(200);
      await expect(form.getByRole("status")).toHaveText(dict.status.alreadySubscribed);
      await expect(form.getByRole("alert")).toHaveCount(0);
    });
  }
});
