/**
 * E2E coverage for the FirstAtlas UI redesign (TON-10): hero, quick-start presets,
 * sticky compact toolbar + advanced panel, redesigned cards, two-column channel
 * detail, dark newsletter banner, footer, mobile first fold and overflow.
 */
import { expect, test, type Page } from "@playwright/test";
import { getChannelBySlug } from "../../src/lib/channels";
import { emptyFilterParams, filterChannels, parseFilterParams, serializeFilterParams } from "../../src/lib/channel-filters";
import { getDictionary, pickLocalized, pickLocalizedList, type Locale } from "../../src/lib/i18n";
import { LOCALE_REGIONS, PLATFORMS, PRICING_TYPES, PRODUCT_TYPES, PROMO_FRIENDLINESS } from "../../src/lib/schema";
import {
  advancedToggle,
  card,
  cards,
  cardSummary,
  channels,
  decodedSearchOf,
  expectNoHorizontalOverflow,
  headerNewsletterLink,
  openAdvanced,
  searchOf,
  statusText,
  TOTAL,
  waitForDirectory,
} from "./helpers";

const LOCALES = ["zh-Hant", "en"] as const;
const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;

type ChipKey = keyof ReturnType<typeof getDictionary>["hero"]["quickStart"]["chips"];
const SHARED_PRESETS = [
  ["mobileApp", "product=mobile-app"],
  ["saasAi", "product=saas,ai-tool"],
  ["freeOnly", "pricing=free"],
] as const;
/** The first quick-start chip is locale-specific; the remaining three are shared. */
const PRESETS: Record<Locale, readonly (readonly [ChipKey, string])[]> = {
  "zh-Hant": [["taiwanZh", "region=zh-TW"], ...SHARED_PRESETS],
  en: [["realCustomersOnly", "audience=real-customers"], ...SHARED_PRESETS],
};

const countFor = (query: string) => filterChannels(channels, parseFilterParams(new URLSearchParams(query))).length;

function audienceControl(page: Page, locale: Locale) {
  return page.getByRole("group", { name: getDictionary(locale).filters.audienceType });
}

function presetGroup(page: Page, locale: Locale) {
  return page.getByRole("group", { name: getDictionary(locale).hero.quickStart.label });
}

// ---------------------------------------------------------------------------------------------
test.describe("hero", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) trust pill, data-driven metrics strip, no stat boxes`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}`);
      const hero = page.locator("main > header");
      await expect(hero.getByText(dict.hero.trustPill, { exact: true })).toBeVisible();
      await expect(hero.getByRole("heading", { level: 1 })).toContainText(dict.hero.title);
      await expect(hero.getByText(dict.hero.subtitle, { exact: true })).toBeVisible();

      // Metrics are computed from the data files.
      const total = channels.length;
      const realCustomers = channels.filter((c) => c.audienceType === "real-customers").length;
      const tw = channels.filter((c) => c.localeRegion !== "global-en").length;
      expect([total, realCustomers, tw]).toEqual([27, 9, 9]);
      expect(dict.hero.trustPill).toBe(
        locale === "zh-Hant"
          ? "2026 人工核對板規 · 拒收開發者自嗨清單"
          : "2026 rules manually verified · Skip builder echo chambers",
      );
      const metrics = dict.hero.metrics(total, realCustomers, tw);
      expect(metrics).toBe(
        locale === "zh-Hant"
          ? "精選 27 個有驗證規則的通路 · 9 個純真實客戶 · 9 個台灣繁中"
          : "27 curated channels · 9 real-customer · EN & zh-Hant",
      );
      await expect(hero.getByText(metrics, { exact: true })).toBeVisible();

      // The old three floating stat boxes (<dl> of number + label) are gone.
      await expect(hero.locator("dl, dt, dd")).toHaveCount(0);
      await expect(page.getByText(locale === "en" ? "Channels" : "收錄通路", { exact: true })).toHaveCount(0);
    });
  }
});

// ---------------------------------------------------------------------------------------------
test.describe("quick-start preset chips", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) each chip applies its exact preset, is highlighted, and toggles off`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const group = presetGroup(page, locale);
      const chips = group.getByRole("button");
      await expect(chips).toHaveCount(4);
      for (const chip of await chips.all()) await expect(chip).toHaveAttribute("aria-pressed", "false");

      // Exact labels in DOM order: locale-specific first chip, then the three shared ones.
      await expect(chips).toHaveText(PRESETS[locale].map(([key]) => dict.hero.quickStart.chips[key]));

      for (const [key, query] of PRESETS[locale]) {
        const chip = group.getByRole("button", { name: dict.hero.quickStart.chips[key], exact: true });
        await chip.click();
        await expect.poll(() => decodedSearchOf(page)).toBe(query);
        await expect(chip).toHaveAttribute("aria-pressed", "true");
        // Only the matched chip is highlighted.
        for (const [otherKey] of PRESETS[locale].filter(([k]) => k !== key)) {
          await expect(
            group.getByRole("button", { name: dict.hero.quickStart.chips[otherKey], exact: true }),
          ).toHaveAttribute("aria-pressed", "false");
        }
        await expect(page.getByText(statusText(locale, countFor(query)), { exact: true })).toBeVisible();
        await expect(cards(page, locale)).toHaveCount(countFor(query));

        // Clicking the active chip clears it back to no filters.
        await chip.click();
        await expect.poll(() => searchOf(page)).toBe("");
        await expect(chip).toHaveAttribute("aria-pressed", "false");
        await expect(cards(page, locale)).toHaveCount(TOTAL);
      }
    });
  }

  test("a preset replaces other filters, switching presets replaces the previous one, and Space activates", async ({
    page,
  }) => {
    const chipsT = getDictionary("zh-Hant").hero.quickStart.chips;
    await page.goto("/zh-Hant?q=ptt&platform=forum");
    await waitForDirectory(page, "zh-Hant");
    const group = presetGroup(page, "zh-Hant");
    for (const chip of await group.getByRole("button").all()) await expect(chip).toHaveAttribute("aria-pressed", "false");

    await group.getByRole("button", { name: chipsT.mobileApp }).click();
    await expect.poll(() => decodedSearchOf(page)).toBe("product=mobile-app");
    await expect(page.getByRole("textbox", { name: getDictionary("zh-Hant").filters.searchLabel })).toHaveValue("");

    const free = group.getByRole("button", { name: chipsT.freeOnly });
    await free.focus();
    await page.keyboard.press("Space");
    await expect.poll(() => decodedSearchOf(page)).toBe("pricing=free");
    await expect(free).toHaveAttribute("aria-pressed", "true");
    await expect(group.getByRole("button", { name: chipsT.mobileApp })).toHaveAttribute("aria-pressed", "false");
  });

  for (const [locale, query, key] of [
    ["en", "audience=real-customers", "realCustomersOnly"],
    ["zh-Hant", "region=zh-TW", "taiwanZh"],
  ] as const) {
    test(`(${locale}) landing on the first-chip URL highlights it; an extra filter un-highlights it`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}?${query}`);
      await waitForDirectory(page, locale);
      const chip = presetGroup(page, locale).getByRole("button", { name: dict.hero.quickStart.chips[key], exact: true });
      await expect(chip).toHaveAttribute("aria-pressed", "true");
      await expect(presetGroup(page, locale).locator('button[aria-pressed="true"]')).toHaveCount(1);
      const panel = await openAdvanced(page);
      await panel.getByRole("checkbox", { name: dict.enums.pricing.free.label, exact: true }).check();
      await expect(chip).toHaveAttribute("aria-pressed", "false");
    });
  }

  test("the legacy combined Taiwan real-customers URL highlights no chip", async ({ page }) => {
    await page.goto("/en?region=zh-TW&audience=real-customers");
    await waitForDirectory(page, "en");
    await expect(presetGroup(page, "en").locator('button[aria-pressed="true"]')).toHaveCount(0);
    await expect(
      presetGroup(page, "en").getByRole("button", { name: getDictionary("en").hero.quickStart.chips.taiwanRealCustomers }),
    ).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------------
test.describe("sticky compact toolbar", () => {
  test("stays pinned under the sticky header while scrolling", async ({ page }) => {
    const dict = getDictionary("zh-Hant");
    await page.goto("/zh-Hant");
    await waitForDirectory(page, "zh-Hant");
    const toolbar = page.getByRole("region", { name: dict.filters.heading });
    await expect(toolbar).toHaveCSS("position", "sticky");
    const headerHeight = (await page.getByRole("banner").boundingBox())!.height;
    await page.evaluate(() => window.scrollTo(0, 1500));
    await expect.poll(async () => Math.round((await toolbar.boundingBox())!.y)).toBe(Math.round(headerHeight));
    await expect(toolbar).toBeInViewport();
  });

  for (const locale of LOCALES) {
    test(`(${locale}) audience segmented control is single-select and 'All' clears it`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const control = audienceControl(page, locale);
      const all = control.getByRole("button", { name: dict.filters.all, exact: true });
      const button = (value: "real-customers" | "mixed" | "builders") =>
        control.getByRole("button", { name: dict.enums.audienceType[value].label, exact: true });
      await expect(control.getByRole("button")).toHaveCount(4);
      await expect(all).toHaveAttribute("aria-pressed", "true");

      for (const value of ["builders", "real-customers", "mixed"] as const) {
        await button(value).click();
        await expect.poll(() => searchOf(page)).toBe(`audience=${value}`);
        await expect(button(value)).toHaveAttribute("aria-pressed", "true");
        await expect(control.locator('button[aria-pressed="true"]')).toHaveCount(1);
        const expected = filterChannels(channels, { ...emptyFilterParams(), audienceType: [value] }).length;
        await expect(cards(page, locale)).toHaveCount(expected);
      }

      await all.click();
      await expect.poll(() => searchOf(page)).toBe("");
      await expect(all).toHaveAttribute("aria-pressed", "true");
      await expect(control.locator('button[aria-pressed="true"]')).toHaveCount(1);
      await expect(cards(page, locale)).toHaveCount(TOTAL);
    });

    test(`(${locale}) Filters button toggles the advanced panel; badge counts advanced filters; Escape closes`, async ({
      page,
    }) => {
      const dict = getDictionary(locale);
      const adv = dict.filters.advanced;
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);

      const toggle = advancedToggle(page);
      const panel = page.locator("#advanced-filters");
      await expect(toggle).toContainText(adv.toggle);
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toHaveAccessibleName(adv.open);
      await expect(panel).toBeHidden();

      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(toggle).toHaveAccessibleName(adv.close);
      await expect(panel).toBeVisible();

      // All five advanced facets with every option.
      for (const [key, values] of [
        ["productType", PRODUCT_TYPES],
        ["localeRegion", LOCALE_REGIONS],
        ["pricing", PRICING_TYPES],
        ["promoFriendliness", PROMO_FRIENDLINESS],
        ["platform", PLATFORMS],
      ] as const) {
        const group = panel.getByRole("group", { name: dict.filters[key] });
        await expect(group).toBeVisible();
        await expect(group.getByRole("checkbox")).toHaveCount(values.length);
        for (const value of values) {
          const options: Record<string, { label: string }> = dict.enums[key];
          await expect(group.getByRole("checkbox", { name: options[value]!.label, exact: true })).toBeVisible();
        }
      }
      await expect(panel.getByRole("checkbox")).toHaveCount(
        PRODUCT_TYPES.length + LOCALE_REGIONS.length + PRICING_TYPES.length + PROMO_FRIENDLINESS.length + PLATFORMS.length,
      );

      // Filtering via the panel.
      const region = panel
        .getByRole("group", { name: dict.filters.localeRegion })
        .getByRole("checkbox", { name: dict.enums.localeRegion["zh-TW"].label, exact: true });
      await region.check();
      await expect(toggle).toContainText("1");
      const pricing = panel
        .getByRole("group", { name: dict.filters.pricing })
        .getByRole("checkbox", { name: dict.enums.pricing.free.label, exact: true });
      await pricing.check();
      const expected = { ...emptyFilterParams(), localeRegion: ["zh-TW" as const], pricing: ["free" as const] };
      await expect.poll(() => searchOf(page)).toBe(serializeFilterParams(expected));
      await expect(cards(page, locale)).toHaveCount(filterChannels(channels, expected).length);
      await expect(page.getByText(statusText(locale, filterChannels(channels, expected).length))).toBeVisible();
      await expect(toggle).toHaveText(new RegExp(`${adv.toggle}\\s*2$`));
      await expect(toggle).toHaveAccessibleName(`${adv.close} · ${adv.activeCount(2)}`);

      // Audience and search are not "advanced" filters: badge stays at 2.
      await audienceControl(page, locale)
        .getByRole("button", { name: dict.enums.audienceType["real-customers"].label })
        .click();
      await expect.poll(() => searchOf(page)).toContain("audience=real-customers");
      await expect(toggle).toHaveAccessibleName(`${adv.close} · ${adv.activeCount(2)}`);

      // Escape closes and returns focus to the trigger (focus was inside the panel).
      await pricing.focus();
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toBeFocused();
      await expect(toggle).toHaveAccessibleName(`${adv.open} · ${adv.activeCount(2)}`);

      // Clicking again reopens with the selections intact; clicking once more closes.
      await toggle.click();
      await expect(panel).toBeVisible();
      await expect(region).toBeChecked();
      await toggle.click();
      await expect(panel).toBeHidden();
    });
  }

  test("advanced badge counts values across all five facets and excludes search and audience", async ({ page }) => {
    const adv = getDictionary("en").filters.advanced;
    await page.goto("/en?q=ptt&audience=builders&product=saas,ai-tool,bogus&region=zh-TW&pricing=free&promo=high&platform=forum,reddit");
    await waitForDirectory(page, "en");
    await expect(advancedToggle(page)).toHaveAccessibleName(`${adv.open} · ${adv.activeCount(7)}`);
    await expect(advancedToggle(page)).toContainText("7");
    await audienceControl(page, "en").getByRole("button", { name: "All", exact: true }).click();
    await expect.poll(() => decodedSearchOf(page)).toBe("q=ptt&platform=reddit,forum&product=saas,ai-tool&region=zh-TW&pricing=free&promo=high");
  });

  test("active filter chips are removable with ×, the count updates, and clear-all appears only with filters", async ({
    page,
  }) => {
    const dict = getDictionary("zh-Hant");
    const clearAll = page.getByRole("button", { name: dict.filters.clearAll, exact: true });

    await page.goto("/zh-Hant");
    await waitForDirectory(page, "zh-Hant");
    await expect(page.getByRole("group", { name: dict.filters.activeFilters })).toHaveCount(0);
    await expect(clearAll).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: statusText("zh-Hant", TOTAL) })).toBeVisible();

    await page.goto("/zh-Hant?q=ptt&audience=real-customers&region=zh-TW");
    await waitForDirectory(page, "zh-Hant");
    const chips = page.getByRole("group", { name: dict.filters.activeFilters });
    await expect(chips.getByRole("button")).toHaveCount(3);
    await expect(clearAll).toBeVisible();
    let state = { ...emptyFilterParams(), q: "ptt", audienceType: ["real-customers" as const], localeRegion: ["zh-TW" as const] };
    await expect(page.getByText(statusText("zh-Hant", filterChannels(channels, state).length))).toBeVisible();

    // Remove the region chip.
    await chips.getByRole("button", { name: dict.enums.localeRegion["zh-TW"].label }).click();
    state = { ...state, localeRegion: [] };
    await expect.poll(() => searchOf(page)).toBe(serializeFilterParams(state));
    await expect(chips.getByRole("button")).toHaveCount(2);
    await expect(cards(page, "zh-Hant")).toHaveCount(filterChannels(channels, state).length);
    await expect(page.getByText(statusText("zh-Hant", filterChannels(channels, state).length))).toBeVisible();

    // Remove the query chip, then the audience chip → no filters, chips row and clear-all disappear.
    await chips.getByRole("button", { name: "ptt" }).click();
    await expect.poll(() => searchOf(page)).toBe("audience=real-customers");
    await expect(page.getByRole("textbox", { name: dict.filters.searchLabel })).toHaveValue("");
    await chips.getByRole("button", { name: dict.enums.audienceType["real-customers"].label }).click();
    await expect.poll(() => searchOf(page)).toBe("");
    await expect(chips).toHaveCount(0);
    await expect(clearAll).toHaveCount(0);
    await expect(cards(page, "zh-Hant")).toHaveCount(TOTAL);
  });

  test("EN clear-all button label and behavior", async ({ page }) => {
    const dict = getDictionary("en");
    await page.goto("/en?pricing=free");
    await waitForDirectory(page, "en");
    const clearAll = page.getByRole("button", { name: "Clear all filters", exact: true });
    expect(dict.filters.clearAll).toBe("Clear all filters");
    await expect(clearAll).toBeVisible();
    await clearAll.click();
    await expect(clearAll).toHaveCount(0);
    await expect.poll(() => searchOf(page)).toBe("");
  });
});

// ---------------------------------------------------------------------------------------------
test.describe("redesigned channel cards", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) stone icon tile (no letter avatars), ≤3 product pills + "+N", case-study badge iff sourced`, async ({
      page,
    }) => {
      const dict = getDictionary(locale);
      const productLabels = new Set(Object.values(dict.enums.productType).map((v) => v.label));
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      await expect(cards(page, locale)).toHaveCount(TOTAL);

      const withSource = channels.filter((c) => c.caseStudies.some((cs) => Boolean(cs.sourceUrl)));
      expect(withSource.length).toBeGreaterThan(0);
      expect(withSource.length).toBeLessThan(TOTAL);

      for (const c of channels) {
        const el = card(page, locale, pickLocalized(c.name, locale));
        await expect(el).toHaveCount(1);

        // Icon tile: decorative, warm stone background, an SVG icon and no text (no "A"/"F"/"P" letters).
        const tile = el.locator(':scope > div > span[aria-hidden="true"]').first();
        await expect(tile).toHaveCSS("background-color", "rgb(245, 245, 244)");
        await expect(tile.locator("svg")).toHaveCount(1);
        expect((await tile.textContent())!.trim(), c.slug).toBe("");

        // Product pills: the first three types in data order, then "+N" for the rest.
        const spanTexts = await el.locator("span").evaluateAll((els) => els.map((e) => e.textContent?.trim() ?? ""));
        const pills = spanTexts.filter((t) => productLabels.has(t));
        const expected = c.productTypes.slice(0, 3).map((p) => dict.enums.productType[p].label);
        expect(pills, c.slug).toEqual(expected);
        const extra = c.productTypes.length - 3;
        const more = el.locator(`[aria-label="${dict.card.moreProductTypes(Math.max(extra, 1))}"]`);
        if (extra > 0) {
          await expect(more, c.slug).toBeVisible();
          await expect(more, c.slug).toHaveText(`+${extra}`);
        } else {
          await expect(more, c.slug).toHaveCount(0);
          expect(spanTexts.some((t) => /^\+\d+$/.test(t)), c.slug).toBe(false);
        }

        // Case-study badge iff the channel has a case study with a source URL.
        const badge = el.getByText(dict.card.caseStudyBadge, { exact: true });
        if (withSource.includes(c)) await expect(badge, c.slug).toBeVisible();
        else await expect(badge, c.slug).toHaveCount(0);
      }
    });
  }

  test("cards have no colored letter-avatar squares anywhere in the grid", async ({ page }) => {
    await page.goto("/zh-Hant");
    await waitForDirectory(page, "zh-Hant");
    await expect(cards(page, "zh-Hant")).toHaveCount(TOTAL);
    const offenders = await cards(page, "zh-Hant").evaluateAll((els) =>
      els.flatMap((a) =>
        [...a.querySelectorAll("span, div")]
          .filter((n) => /^[A-Z]$/.test(n.textContent?.trim() ?? "") && n.children.length === 0)
          .map((n) => `${a.getAttribute("href")}: ${n.outerHTML.slice(0, 80)}`),
      ),
    );
    expect(offenders).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
test.describe("channel detail redesign (/zh-Hant/channels/ptt-ios)", () => {
  const channel = getChannelBySlug("ptt-ios")!;
  const zh = getDictionary("zh-Hant");
  const name = pickLocalized(channel.name, "zh-Hant");
  const path = `/zh-Hant/channels/${channel.slug}`;
  const sidebarOf = (page: Page) =>
    page.locator("main aside").filter({ has: page.getByRole("link", { name: new RegExp(zh.channel.visitChannel) }) });

  test("two-column layout: sticky sidebar right of the main content on desktop, stacked after the title on mobile", async ({
    page,
  }) => {
    await page.goto(path);
    const sidebar = sidebarOf(page);
    await expect(sidebar.locator("time + span")).toBeVisible();
    const header = page.locator("main header").first();
    const content = page.locator("main .detail");
    await expect(sidebar).toBeVisible();
    const s = (await sidebar.boundingBox())!;
    const c = (await content.boundingBox())!;
    const h = (await header.boundingBox())!;

    if (isDesktop(page)) {
      await expect(sidebar).toHaveCSS("position", "sticky");
      expect(s.x).toBeGreaterThanOrEqual(c.x + c.width - 1);
      expect(s.y).toBeLessThanOrEqual(h.y + 1); // top-aligned with the title column
      // Main column ≈ 2/3, sidebar ≈ 1/3.
      expect(c.width / (c.width + s.width)).toBeGreaterThan(0.6);
      expect(c.width / (c.width + s.width)).toBeLessThan(0.72);
      // Sticky: after scrolling, the sidebar stays at its sticky offset while content scrolls by.
      const stickyTop = parseFloat(await sidebar.evaluate((el) => getComputedStyle(el).top));
      await page.evaluate(() => window.scrollTo(0, 600));
      await expect.poll(async () => Math.round((await sidebar.boundingBox())!.y)).toBe(Math.round(stickyTop));
    } else {
      await expect(sidebar).toHaveCSS("position", "static");
      expect(s.y).toBeGreaterThanOrEqual(h.y + h.height - 1); // after title + summary
      expect(c.y).toBeGreaterThanOrEqual(s.y + s.height - 1); // before the long sections
    }
  });

  test("sidebar: CTA, quick specs with freshness badge", async ({ page }) => {
    await page.clock.setFixedTime(new Date(channel.lastVerifiedAt));
    await page.goto(path);
    const sidebar = sidebarOf(page);
    const cta = sidebar.getByRole("link", { name: new RegExp(zh.channel.visitChannel) });
    await expect(cta).toHaveText(zh.channel.visitChannel);
    expect(zh.channel.visitChannel).toBe("前往這個通路");
    await expect(cta).toHaveAttribute("href", channel.url);
    await expect(cta).toHaveAttribute("target", "_blank");
    await expect(cta).toHaveAttribute("rel", /noopener/);
    await expect(cta).toHaveCSS("background-color", "rgb(234, 88, 12)");

    const spec = zh.channel.quickSpecs;
    await expect(sidebar.getByRole("heading", { name: spec.heading })).toBeVisible();
    const row = (term: string) => sidebar.locator("dl > div").filter({ has: page.locator("dt", { hasText: term }) });
    await expect(row(spec.audience).locator("dd")).toHaveText(zh.enums.audienceType[channel.audienceType].label);
    await expect(row(spec.promoFriendliness).locator("dd")).toHaveText(
      zh.enums.promoFriendliness[channel.promoFriendliness].label,
    );
    await expect(row(spec.pricing).locator("dd")).toHaveText(zh.enums.pricing[channel.pricing].label);
    await expect(row(spec.localeRegion).locator("dd")).toHaveText(zh.enums.localeRegion[channel.localeRegion].label);

    const verified = row(spec.lastVerified).locator("dd");
    await expect(verified.locator(`time[datetime="${channel.lastVerifiedAt}"]`)).toBeVisible();
    // FreshnessBadge renders client-side against the browser clock.

    await expect(verified.getByText(zh.freshness.fresh, { exact: true })).toBeVisible();
    await page.clock.setFixedTime(new Date(Date.parse(channel.lastVerifiedAt) + 91 * 86400000));
    await page.reload();
    await expect(verified.getByText(zh.freshness.stale, { exact: true })).toBeVisible();
  });

  test("copy checklist button copies a plain-text checklist and confirms in a status region", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await page.goto(path);
    const sidebar = sidebarOf(page);
    await expect(sidebar.locator("time + span")).toBeVisible();
    const button = sidebar.getByRole("button", { name: zh.channel.copyChecklist.button });
    // The copy button's own status region (the sidebar newsletter form has a separate one).
    const status = button.locator('xpath=following-sibling::*[@role="status"][1]');
    await expect(sidebar.getByRole("status")).toHaveCount(2);
    await expect(status).toHaveText("");
    await button.click();
    await expect(status).toHaveText(zh.channel.copyChecklist.copied);
    expect(zh.channel.copyChecklist.copied).toBe("已複製 ✓");

    const text = await page.evaluate(() => navigator.clipboard.readText());
    const t = zh.channel.checklistText;
    expect(text).toContain(t.title(name));
    expect(text).toContain(name);
    expect(text).toContain(channel.url);
    expect(text).toContain(t.channelLine(name, channel.url));
    expect(text).toContain(t.promoRules);
    for (const rule of pickLocalizedList(channel.promoRules, "zh-Hant")) expect(text).toContain(`- [ ] ${rule}`);
    expect(text).toContain(t.antiRemoval);
    for (const tip of pickLocalizedList(channel.antiRemovalTips.guidance!, "zh-Hant")) expect(text).toContain(`- [ ] ${tip}`);
    expect(text).toContain(t.attribution);
    expect(text).not.toMatch(/<[a-z][^>]*>/i); // plain text, no markup
  });

  test("promo rules, anti-removal and case study sections with a source button", async ({ page }) => {
    await page.goto(path);
    const content = page.locator("main .detail");
    const section = (heading: string) =>
      content.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: heading, exact: true }) });

    const promo = section(zh.channel.promoRules);
    await expect(promo).toBeVisible();
    // Light editorial cards: thin orange (rules) / emerald (tips) left border on white / #FAFAF9, no full fill.
    // Border hue and surface colors are asserted via computed styles in refine.spec.ts (group 4).
    await expect(promo).toHaveCSS("border-left-width", "2px");
    for (const rule of pickLocalizedList(channel.promoRules, "zh-Hant")) {
      await expect(promo.getByRole("listitem").filter({ hasText: rule })).toBeVisible();
    }

    const tips = section(zh.channel.antiRemoval);
    await expect(tips).toBeVisible();
    await expect(tips).toHaveCSS("border-left-width", "2px");
    for (const tip of pickLocalizedList(channel.antiRemovalTips.guidance!, "zh-Hant")) {
      await expect(tips.getByRole("listitem").filter({ hasText: tip })).toBeVisible();
    }

    const cases = section(zh.channel.caseStudies);
    await expect(cases.locator("article")).toHaveCount(channel.caseStudies.length);
    const cs = channel.caseStudies[0]!;
    expect(cs.sourceUrl).toBeTruthy();
    const source = cases.getByRole("link", { name: new RegExp(zh.channel.readCaseSource) });
    await expect(source).toHaveAttribute("href", cs.sourceUrl!);
    await expect(source).toHaveAttribute("target", "_blank");
    await expect(source).toHaveAttribute("rel", "noopener noreferrer");
  });
});

// ---------------------------------------------------------------------------------------------
test.describe("dark newsletter banner", () => {
  /** Element-children of the directory grid, as "card" / "banner" markers in DOM order. */
  async function gridOrder(page: Page) {
    return page
      .locator("main .cards")
      .first()
      .evaluate((grid) =>
        [...grid.children].map((el) => (el.id === "newsletter-signup" ? "banner" : el.tagName === "A" ? "card" : el.tagName)),
      );
  }

  for (const locale of LOCALES) {
    test(`(${locale}) #18181B banner with dark logo and headline sits after the first 6 cards`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const banner = page.locator("#newsletter-signup");
      await expect(banner).toHaveCount(1);
      await expect(banner).toHaveCSS("background-color", "rgb(24, 24, 27)");
      await expect(banner.getByRole("heading", { name: dict.newsletter.banner.headline })).toBeVisible();
      await expect(banner.getByText(dict.newsletter.banner.subcopy)).toBeVisible();

      const logo = banner.locator('img[src="/brand/firstatlas-icon-dark.svg"]');
      await expect(logo).toHaveCount(1);
      await expect(logo).toHaveAttribute("alt", "");
      await logo.scrollIntoViewIfNeeded();
      const natural = await logo.evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        return img.naturalWidth;
      });
      expect(natural).toBeGreaterThan(0);

      const order = await gridOrder(page);
      expect(order.indexOf("banner")).toBe(6);
      expect(order.filter((x) => x === "card")).toHaveLength(TOTAL);
      expect(order.filter((x) => x === "banner")).toHaveLength(1);

      // Spans the full grid width.
      const grid = (await page.locator("main .cards").first().boundingBox())!;
      const box = (await banner.boundingBox())!;
      expect(Math.abs(box.width - grid.width)).toBeLessThanOrEqual(1);

      // Footer has no second newsletter form.
      await expect(page.getByRole("contentinfo").locator("form, input[type=email]")).toHaveCount(0);
      await expect(page.locator("input[type=email]")).toHaveCount(1);
    });
  }

  test("with fewer than 6 results the banner follows the last card; with 0 results there is still exactly one", async ({
    page,
  }) => {
    const query = "audience=real-customers&region=zh-TW";
    expect(countFor(query)).toBeLessThan(6);
    await page.goto(`/zh-Hant?${query}`);
    await waitForDirectory(page, "zh-Hant");
    await expect(cards(page, "zh-Hant")).toHaveCount(countFor(query));
    const order = await gridOrder(page);
    expect(order).toEqual([...Array(countFor(query)).fill("card"), "banner"]);

    await page.goto("/zh-Hant?q=zzqx-no-such-channel");
    await waitForDirectory(page, "zh-Hant");
    await expect(cards(page, "zh-Hant")).toHaveCount(0);
    await expect(page.locator("#newsletter-signup")).toHaveCount(1);
  });

  test("detail page renders exactly one banner, above the footer", async ({ page }) => {
    await page.goto("/zh-Hant/channels/ptt-ios");
    const banner = page.locator("#newsletter-signup");
    await expect(banner).toHaveCount(1);
    await expect(banner).toHaveCSS("background-color", "rgb(24, 24, 27)");
    await expect(banner.locator('img[src="/brand/firstatlas-icon-dark.svg"]')).toHaveCount(1);
    await expect(page.locator("main #newsletter-signup")).toHaveCount(0);
    const bannerBox = (await banner.boundingBox())!;
    const footerBox = (await page.getByRole("contentinfo").boundingBox())!;
    expect(bannerBox.y + bannerBox.height).toBeLessThanOrEqual(footerBox.y);
    await expect(page.getByRole("contentinfo").locator("form, input[type=email]")).toHaveCount(0);
  });

  for (const [kind, path] of [
    ["directory", "/zh-Hant"],
    ["detail", "/zh-Hant/channels/ptt-ios"],
  ] as const) {
    test(`header Newsletter CTA scrolls to the banner and focuses the email input (${kind})`, async ({ page }) => {
      const zh = getDictionary("zh-Hant");
      await page.goto(path);
      if (kind === "directory") await waitForDirectory(page, "zh-Hant");
      const input = page.locator("#newsletter-signup input[type=email]");
      await expect(input).not.toBeInViewport();
      const cta = headerNewsletterLink(page, "zh-Hant");
      await expect(cta).toHaveAttribute("href", "#newsletter-signup");
      expect(zh.nav.newsletter).toBe("訂閱電子報");
      await cta.click();
      await expect(input).toBeFocused();
      await expect(input).toBeInViewport();
      // Not hidden behind the sticky header.
      const header = (await page.getByRole("banner").boundingBox())!;
      await expect.poll(async () => (await input.boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
    });
  }

  test("detail-page banner: invalid email error, then valid submit success", async ({ page }, testInfo) => {
    const t = getDictionary("en").newsletter;
    await page.goto("/en/channels/ptt-ios");
    const form = page.locator("#newsletter-signup form");
    const input = form.getByRole("textbox", { name: t.emailLabel });
    await input.scrollIntoViewIfNeeded();
    await input.fill("nope@");
    await form.getByRole("button", { name: t.submit }).click();
    await expect(form.getByRole("alert")).toHaveText(t.status.invalidEmail);
    await expect(form.getByRole("alert")).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");

    await input.fill(`e2e-detail-${testInfo.project.name}-${Date.now()}-${testInfo.workerIndex}@example.com`);
    const [response] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith("/api/newsletter/subscribe") && r.request().method() === "POST"),
      form.getByRole("button", { name: t.submit }).click(),
    ]);
    expect(response.status()).toBe(201);
    expect(response.request().postDataJSON()).toMatchObject({ locale: "en", source: "footer" });
    await expect(form.getByRole("status")).toHaveText(t.status.subscribed);
    await expect(form.getByRole("alert")).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------------
test.describe("footer", () => {
  for (const locale of LOCALES) {
    for (const path of [`/${locale}`, `/${locale}/channels/ptt-ios`]) {
      test(`(${path}) brand, language switch, how-we-verify note, llms.txt + sitemap links`, async ({ page }) => {
        const dict = getDictionary(locale);
        const other = locale === "en" ? "zh-Hant" : "en";
        await page.goto(path);
        const footer = page.getByRole("contentinfo");
        await expect(footer.locator("strong")).toHaveText(dict.site.brand);
        await expect(footer.getByText(dict.site.tagline)).toBeVisible();

        const lang = footer.getByRole("link", { name: dict.nav.switchLanguage });
        await expect(lang).toHaveAttribute("href", `/${other}`);
        await expect(lang).toHaveText(other === "en" ? "EN" : "繁中");

        await expect(footer.getByRole("heading", { name: dict.footer.howWeVerify.heading })).toBeVisible();
        expect(dict.footer.howWeVerify.heading).toBe(locale === "en" ? "How we verify channels" : "我們如何驗證通路");
        await expect(footer.getByText(dict.footer.howWeVerify.body)).toBeVisible();

        await expect(footer.getByRole("link", { name: dict.footer.llmsTxt })).toHaveAttribute("href", "/llms.txt");
        await expect(footer.getByRole("link", { name: dict.footer.sitemap })).toHaveAttribute("href", "/sitemap.xml");
        await expect(footer.locator("form, input")).toHaveCount(0);
      });
    }
  }

  test("footer language link goes to the other locale's home", async ({ page }) => {
    await page.goto("/zh-Hant/channels/ptt-ios");
    await page.getByRole("contentinfo").getByRole("link", { name: getDictionary("zh-Hant").nav.switchLanguage }).click();
    await expect(page).toHaveURL("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

// ---------------------------------------------------------------------------------------------
test.describe("mobile first fold (390×844)", () => {
  test.beforeEach(({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) > 400, "mobile-only check");
  });

  for (const locale of LOCALES) {
    test(`(${locale}) the first channel card is fully visible above the fold`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      await expect(page.locator("#advanced-filters")).toBeHidden();
      await expect(advancedToggle(page)).toHaveAttribute("aria-expanded", "false");
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const first = cards(page, locale).first();
      await expect(first).toHaveAttribute("href", `/${locale}/channels/${channels[0]!.slug}`);
      const box = (await first.boundingBox())!;
      const fold = page.viewportSize()!.height;
      expect(fold).toBe(844);
      expect(box.y).toBeGreaterThan(0);
      expect(box.y).toBeLessThan(fold);
      expect(box.y + box.height, `card spans ${box.y}–${box.y + box.height}`).toBeLessThanOrEqual(fold);
      await expect(first).toBeInViewport({ ratio: 1 });
    });
  }

  test("with active filter chips, the first card's header and summary are still above the fold", async ({ page }) => {
    await page.goto("/zh-Hant?audience=builders&pricing=free&region=zh-TW");
    await waitForDirectory(page, "zh-Hant");
    const first = cards(page, "zh-Hant").first();
    await expect(first.getByRole("heading")).toBeInViewport({ ratio: 1 });
    await expect(cardSummary(first)).toBeInViewport({ ratio: 1 });
  });
});

// ---------------------------------------------------------------------------------------------
test.describe("no horizontal overflow", () => {
  for (const path of [
    "/zh-Hant",
    "/en",
    "/zh-Hant?audience=real-customers&region=zh-TW",
    "/en?product=saas,ai-tool&q=ptt",
    "/zh-Hant/channels/ptt-ios",
    "/en/channels/product-hunt",
  ]) {
    test(path, async ({ page }) => {
      await page.goto(path);
      if (!path.includes("/channels/")) {
        await waitForDirectory(page, path.startsWith("/en") ? "en" : "zh-Hant");
        await expectNoHorizontalOverflow(page);
        await openAdvanced(page);
      }
      await expectNoHorizontalOverflow(page);
    });
  }
});
