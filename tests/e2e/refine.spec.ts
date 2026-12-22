/**
 * E2E coverage for the pre-launch refinements (.prompts/refine-spec.md, groups 1–5):
 * sustainable newsletter copy, honest trust/metrics copy, locale-specific first chip,
 * bilingual fixed-height navbar, de-noised cards, detail-page retention (sidebar signup,
 * case-study jump link, related cards, light editorial cards), unified charcoal active
 * states, unambiguous "More filters" badge, and the 390×844 first fold.
 *
 * Runs in both the desktop (1280×800) and mobile (390×844) projects unless noted.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { getChannelBySlug, getRelatedChannels } from "../../src/lib/channels";
import { filterChannels, parseFilterParams } from "../../src/lib/channel-filters";
import { getDictionary, pickLocalized, type Locale } from "../../src/lib/i18n";
import {
  advancedToggle,
  cardRule,
  cards,
  channels,
  decodedSearchOf,
  expectNoHorizontalOverflow,
  headerNewsletterLink,
  openAdvanced,
  statusText,
  TOTAL,
  waitForDirectory,
} from "./helpers";

const LOCALES = ["zh-Hant", "en"] as const;
const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 640;

/** Copy that over-promised before the pre-launch calibration and must not come back. */
const LEGACY_COPY = /每週\s*3|3\s*個實測|實測帶出|實測通路|實測驗證|3 tested channels|tested channels|verified channels|Verified for 2026/i;

type Rgba = { r: number; g: number; b: number; a: number; raw: string };

/**
 * Computed color of `prop`, normalized to sRGB 0–255 through a 1px canvas. Tailwind 4 emits
 * oklch() for palette colors, so getComputedStyle alone can't be compared with rgb() literals.
 */
async function rgbOf(locator: Locator, prop: "backgroundColor" | "color" | "borderLeftColor"): Promise<Rgba> {
  return locator.evaluate((el, p) => {
    const raw = getComputedStyle(el)[p];
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return { r: r!, g: g!, b: b!, a: a!, raw };
  }, prop);
}

function expectRgb(actual: Rgba, expected: [number, number, number], what: string, tolerance = 2) {
  expect(actual.a, `${what} alpha (${actual.raw})`).toBe(255);
  const diff = Math.max(...[actual.r, actual.g, actual.b].map((v, i) => Math.abs(v - expected[i]!)));
  expect(diff, `${what}: got rgb(${actual.r}, ${actual.g}, ${actual.b}) from ${actual.raw}`).toBeLessThanOrEqual(tolerance);
}

const CHARCOAL: [number, number, number] = [24, 24, 27]; // #18181B
const WHITE: [number, number, number] = [255, 255, 255];

async function expectCharcoalActive(locator: Locator, what: string) {
  expectRgb(await rgbOf(locator, "backgroundColor"), CHARCOAL, `${what} background`);
  expectRgb(await rgbOf(locator, "color"), WHITE, `${what} text`);
}

function presetGroup(page: Page, locale: Locale) {
  return page.getByRole("group", { name: getDictionary(locale).hero.quickStart.label });
}

function audienceControl(page: Page, locale: Locale) {
  return page.getByRole("group", { name: getDictionary(locale).filters.audienceType });
}

const countFor = (query: string) => filterChannels(channels, parseFilterParams(new URLSearchParams(query))).length;

// =============================================================================================
// Group 1 — copy & trust calibration
// =============================================================================================
test.describe("group 1: sustainable, honest copy", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) banner headline, trust pill and metrics strip are the exact new copy`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const hero = page.locator("main > header");
      const zh = locale === "zh-Hant";
      await expect(
        hero.getByText(zh ? "2026 人工核對板規 · 拒收開發者自嗨清單" : "2026 rules manually verified · Skip builder echo chambers", {
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        hero.getByText(
          zh ? "精選 27 個有驗證規則的通路 · 9 個純真實客戶 · 9 個台灣繁中" : "27 curated channels · 9 real-customer · EN & zh-Hant",
          { exact: true },
        ),
      ).toBeVisible();

      const banner = page.locator("#newsletter-signup");
      await expect(
        banner.getByRole("heading", {
          level: 2,
          name: zh ? "每週 1 個通路規則深拆＋不踩雷發文範本" : "1 channel rule deep-dive + anti-ban post template every week",
          exact: true,
        }),
      ).toBeAttached();
    });

    test(`(${locale}) detail page banner and sidebar use the new copy`, async ({ page }) => {
      const t = getDictionary(locale).newsletter;
      await page.goto(`/${locale}/channels/ptt-ios`);
      await expect(page.locator("#newsletter-signup").getByRole("heading", { name: t.banner.headline, exact: true })).toBeAttached();
      const aside = page.locator("main aside");
      await expect(aside.getByRole("heading", { name: t.compact.heading, exact: true })).toBeVisible();
      await expect(aside.getByText(t.compact.subcopy, { exact: true })).toBeVisible();
    });
  }

  for (const path of ["/zh-Hant", "/en", "/zh-Hant/channels/ptt-ios", "/en/channels/future-tools", "/en?audience=real-customers"]) {
    test(`no legacy "3 channels a week" / "verified channels" copy on ${path}`, async ({ page }) => {
      await page.goto(path);
      const text = await page.locator("body").evaluate((b) => b.textContent ?? "");
      expect(text).not.toMatch(LEGACY_COPY);
      // Also the document metadata (title/description).
      expect(await page.title()).not.toMatch(LEGACY_COPY);
      const description = (await page.locator('meta[name="description"]').getAttribute("content")) ?? "";
      expect(description).not.toMatch(LEGACY_COPY);
    });
  }

  test("/llms.txt carries no legacy weekly promise", async ({ request }) => {
    const res = await request.get("/llms.txt");
    expect(res.status()).toBe(200);
    expect(await res.text()).not.toMatch(LEGACY_COPY);
  });

  test("Future Tools is shown as a mixed-audience channel", async ({ page }) => {
    const ft = getChannelBySlug("future-tools")!;
    expect(ft.audienceType).toBe("mixed");
    const zh = getDictionary("zh-Hant");
    await page.goto("/zh-Hant/channels/future-tools");
    const row = page.locator("main aside dl > div").filter({ has: page.locator("dt", { hasText: zh.channel.quickSpecs.audience }) });
    await expect(row.locator("dd")).toHaveText(zh.enums.audienceType.mixed.label);
  });
});

// =============================================================================================
// Group 1.4 — locale-specific first quick-start chip
// =============================================================================================
test.describe("group 1.4: locale-specific first quick-start chip", () => {
  const FIRST = {
    "zh-Hant": { label: "台灣繁中通路", query: "region=zh-TW" },
    en: { label: "Real customers only", query: "audience=real-customers" },
  } as const;
  const OTHERS = {
    "zh-Hant": ["推廣 Mobile App", "推廣 SaaS／AI 工具", "只看免費通路"],
    en: ["Promote Mobile App", "SaaS & AI tools", "Free channels only"],
  } as const;

  for (const locale of LOCALES) {
    test(`(${locale}) first chip "${FIRST[locale].label}" → ?${FIRST[locale].query}, 9 results, aria-pressed`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const chips = presetGroup(page, locale).getByRole("button");
      await expect(chips).toHaveText([FIRST[locale].label, ...OTHERS[locale]]);

      const first = chips.first();
      await expect(first).toHaveAttribute("aria-pressed", "false");
      await first.click();
      await expect.poll(() => decodedSearchOf(page)).toBe(FIRST[locale].query);
      expect(countFor(FIRST[locale].query)).toBe(9);
      await expect(cards(page, locale)).toHaveCount(9);
      await expect(page.getByText(statusText(locale, 9), { exact: true })).toBeVisible();
      await expect(first).toHaveAttribute("aria-pressed", "true");
      await expect(presetGroup(page, locale).locator('button[aria-pressed="true"]')).toHaveCount(1);

      // Toggle off again.
      await first.click();
      await expect.poll(() => decodedSearchOf(page)).toBe("");
      await expect(first).toHaveAttribute("aria-pressed", "false");
      await expect(cards(page, locale)).toHaveCount(TOTAL);
    });
  }

  test("(en) Taiwan / zh-Hant is still reachable through the advanced region filter", async ({ page }) => {
    const dict = getDictionary("en");
    await page.goto("/en");
    await waitForDirectory(page, "en");
    const panel = await openAdvanced(page);
    await panel
      .getByRole("group", { name: dict.filters.localeRegion })
      .getByRole("checkbox", { name: dict.enums.localeRegion["zh-TW"].label, exact: true })
      .check();
    await expect.poll(() => decodedSearchOf(page)).toBe("region=zh-TW");
    await expect(cards(page, "en")).toHaveCount(9);
  });
});

// =============================================================================================
// Group 2 — bilingual navbar
// =============================================================================================
test.describe("group 2: navbar", () => {
  test("is exactly 64px tall in zh-Hant and en (no vertical jump when switching)", async ({ page }) => {
    const heights: number[] = [];
    for (const locale of LOCALES) {
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      heights.push((await page.getByRole("banner").boundingBox())!.height);
    }
    expect(heights).toEqual([64, 64]);
  });

  for (const locale of LOCALES) {
    test(`(${locale}) subtitle, logo gap and newsletter button text match the breakpoint`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const header = page.getByRole("banner");
      const logo = header.getByRole("link").first();
      await expect(logo).toHaveCSS("column-gap", "10px");

      const subtitle = logo.getByText(dict.site.brandSubtitle, { exact: true });
      expect(dict.site.brandSubtitle).toBe(locale === "en" ? "First-User Channel Atlas" : "首批用戶通路圖鑑");
      if (isMobile(page)) {
        await expect(subtitle).toBeHidden();
      } else {
        await expect(subtitle).toBeVisible();
        await expect(subtitle).toHaveCSS("font-size", "11px");
      }

      const cta = headerNewsletterLink(page, locale);
      await expect(cta).toBeVisible();
      await expect(cta.locator("svg")).toBeVisible();
      await expect(cta).toHaveAttribute("title", dict.nav.newsletter);
      // Never icon-only: concise text on mobile, the full CTA on desktop.
      const visibleText = (await cta.innerText()).trim();
      const expectedLabel = isMobile(page)
        ? locale === "en" ? "Weekly" : "週報"
        : locale === "en" ? "Newsletter" : "訂閱電子報";
      expect(visibleText).toBe(expectedLabel);

      // Mail icon and text sit side by side on one line.
      const icon = (await cta.locator("svg").boundingBox())!;
      const label = (await cta.locator("span:visible").boundingBox())!;
      expect(label.x).toBeGreaterThanOrEqual(icon.x + icon.width - 1);
      expect(Math.abs(icon.y + icon.height / 2 - (label.y + label.height / 2))).toBeLessThanOrEqual(3);

      await expectNoHorizontalOverflow(page);
    });
  }
});

// =============================================================================================
// Group 3 — channel cards
// =============================================================================================
test.describe("group 3: channel cards", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) → arrow, one-line key rule, borderless product tags and case-study marker`, async ({ page }) => {
      const dict = getDictionary(locale);
      const productLabels = Object.values(dict.enums.productType).map((v) => v.label);
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const all = cards(page, locale);
      await expect(all).toHaveCount(TOTAL);

      // In-site arrow everywhere, ↗ nowhere in the grid.
      await expect(page.locator("main .cards svg.lucide-arrow-right")).toHaveCount(TOTAL);
      await expect(page.locator("main .cards svg.lucide-arrow-up-right")).toHaveCount(0);
      expect(await page.locator("main .cards").first().textContent()).not.toContain("↗");

      let sawCaseStudy = false;
      for (const el of await all.all()) {
        const href = (await el.getAttribute("href"))!;
        // The arrow sits in the card header row, decorative.
        const arrow = el.locator(":scope > div").first().locator("svg.lucide-arrow-right");
        await expect(arrow, href).toHaveCount(1);
        await expect(arrow, href).toHaveAttribute("aria-hidden", "true");

        // 1-line key rule with a shield icon, clamped by CSS. The snippet text itself must be
        // rendered (visible, non-zero box) and must equal the channel's localized first promo rule
        // (or first anti-removal tip), read straight from data/channels — not from the DOM.
        const slug = href.split("/").pop()!;
        const expectedRule = expectedCardRule(slug, locale);
        const rule = cardRule(el, locale);
        await expect(rule, href).toHaveCount(1);
        await expect(rule.locator("svg.lucide-shield-check"), href).toHaveCount(1);
        const snippet = rule.locator("span.line-clamp-1");
        await expect(snippet, href).toHaveCount(1);
        await expect(snippet, href).toBeVisible();
        await expect(snippet, href).toHaveText(expectedRule, { useInnerText: true });
        const m = await snippet.evaluate((n) => {
          const s = getComputedStyle(n);
          const r = n.getBoundingClientRect();
          return {
            clamp: s.webkitLineClamp,
            overflow: s.overflow,
            height: r.height,
            width: r.width,
            lineHeight: parseFloat(s.lineHeight),
            visibility: s.visibility,
            opacity: parseFloat(s.opacity),
          };
        });
        expect(m.height, `${href} snippet height`).toBeGreaterThan(0);
        expect(m.width, `${href} snippet width`).toBeGreaterThan(0);
        expect(m.visibility, href).toBe("visible");
        expect(m.opacity, href).toBeGreaterThan(0);
        expect(m.clamp, href).toBe("1");
        expect(m.overflow, href).toBe("hidden");
        expect(m.height, href).toBeLessThanOrEqual(m.lineHeight * 1.5);
        await expect(rule, href).toHaveAttribute("title", expectedRule);

        // Product tags: no border, a subtle (non-transparent) fill.
        const tags = el.locator("span").filter({ hasText: new RegExp(`^(${productLabels.map(escape).join("|")}|\\+\\d+)$`) });
        const n = await tags.count();
        expect(n, href).toBeGreaterThan(0);
        for (let i = 0; i < n; i++) {
          const tag = tags.nth(i);
          await expect(tag).toHaveCSS("border-top-width", "0px");
          await expect(tag).toHaveCSS("border-left-width", "0px");
          const bg = await rgbOf(tag, "backgroundColor");
          expect(bg.a, `${href} tag background ${bg.raw}`).toBeGreaterThan(0);
          expect(Math.min(bg.r, bg.g, bg.b), `${href} tag background is light`).toBeGreaterThan(200);
        }

        // Case-study marker: orange text + icon, no box.
        const marker = el.locator("span").filter({ hasText: new RegExp(`^${escape(dict.card.caseStudyBadge)}$`) });
        if ((await marker.count()) > 0) {
          sawCaseStudy = true;
          await expect(marker).toHaveCSS("border-top-width", "0px");
          expect((await rgbOf(marker, "backgroundColor")).a, `${href} marker background`).toBe(0);
          expectRgb(await rgbOf(marker, "color"), [234, 88, 12], `${href} marker color`);
          await expect(marker.locator("svg")).toHaveCount(1);
        }
      }
      expect(sawCaseStudy).toBe(true);
    });
  }

  test("(en, desktop) bottom metadata rows align across each 3-card row, incl. rows with a 2-line title", async ({ page }) => {
    test.skip(!isDesktop(page), "multi-column grid only on desktop");
    await page.goto("/en");
    await waitForDirectory(page, "en");
    await expect(cards(page, "en")).toHaveCount(TOTAL);
    const rows = await cards(page, "en").evaluateAll((els) => {
      const data = els.map((a) => {
        const r = a.getBoundingClientRect();
        const meta = a.lastElementChild!.getBoundingClientRect();
        const h = a.querySelector("h2, h3")!;
        const titleLines = Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight));
        return { href: a.getAttribute("href")!, top: r.top, bottom: r.bottom, metaBottom: meta.bottom, metaTop: meta.top, titleLines };
      });
      const groups: (typeof data)[] = [];
      for (const d of data) {
        const g = groups.find((x) => Math.abs(x[0]!.top - d.top) <= 2);
        if (g) g.push(d);
        else groups.push([d]);
      }
      return groups;
    });
    expect(rows.length).toBeGreaterThanOrEqual(9);
    expect(rows.every((r) => r.length <= 3)).toBe(true);
    let checkedTwoLine = false;
    for (const row of rows) {
      if (row.length < 2) continue;
      const bottoms = row.map((c) => c.metaBottom);
      expect(Math.max(...bottoms) - Math.min(...bottoms), row.map((c) => c.href).join(", ")).toBeLessThanOrEqual(2);
      const tops = row.map((c) => c.metaTop);
      expect(Math.max(...tops) - Math.min(...tops), `meta row tops ${row.map((c) => c.href).join(", ")}`).toBeLessThanOrEqual(2);
      if (row.some((c) => c.titleLines >= 2) && row.some((c) => c.titleLines === 1)) checkedTwoLine = true;
    }
    expect(checkedTwoLine, "at least one row mixes a 2-line and a 1-line title").toBe(true);
  });
});

type RawLocalizedList = { zhHant: string[]; en: string[] };
type RawChannel = {
  promoRules: RawLocalizedList;
  antiRemovalTips: { guidance?: RawLocalizedList; dos?: RawLocalizedList; donts?: RawLocalizedList };
};

/** First localized promo rule, else first anti-removal tip (guidance → dos → donts), from the raw JSON. */
function expectedCardRule(slug: string, locale: Locale): string {
  const raw = JSON.parse(readFileSync(path.join(process.cwd(), "data", "channels", `${slug}.json`), "utf8")) as RawChannel;
  const key = locale === "en" ? "en" : "zhHant";
  const { guidance, dos, donts } = raw.antiRemovalTips;
  const first = [raw.promoRules, guidance, dos, donts].map((l) => l?.[key]?.[0]?.trim()).find(Boolean);
  expect(first, `${slug} has a promo rule or anti-removal tip`).toBeTruthy();
  return first!;
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// =============================================================================================
// Group 4 — channel detail retention
// =============================================================================================
test.describe("group 4: channel detail", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) case-study jump link scrolls #case-study into view below the sticky header`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}/channels/ptt-ios`);
      const section = page.locator("#case-study");
      await expect(section).toHaveCount(1);
      await expect(section).toHaveCSS("scroll-margin-top", "96px");
      await expect(section.getByRole("heading", { level: 2, name: dict.channel.caseStudies, exact: true })).toBeVisible();

      const jump = page.locator("main").getByRole("link", { name: dict.channel.jumpToCaseStudy, exact: true });
      await expect(jump).toHaveAttribute("href", "#case-study");
      await expect(jump).toHaveText(locale === "en" ? "Jump to case study ↓" : "看實戰案例 ↓");
      await expect(section).not.toBeInViewport();
      await jump.click();
      await expect(page).toHaveURL(/#case-study$/);
      await expect(section).toBeInViewport();
      const header = (await page.getByRole("banner").boundingBox())!;
      await expect
        .poll(async () => Math.round((await section.boundingBox())!.y))
        .toBeGreaterThanOrEqual(Math.floor(header.y + header.height));
      const top = (await section.boundingBox())!.y;
      expect(top).toBeLessThanOrEqual(96 + 4);
    });

    test(`(${locale}) compact sidebar signup sits below the copy-checklist button, outside #newsletter-signup`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}/channels/ptt-ios`);
      const aside = page.locator("main aside");
      const copy = aside.getByRole("button", { name: dict.channel.copyChecklist.button });
      const form = aside.locator("form");
      await expect(form).toHaveCount(1);
      const input = form.getByRole("textbox", { name: dict.newsletter.emailLabel });
      await expect(input).toHaveAttribute("type", "email");
      await expect(form.getByRole("button", { name: dict.newsletter.submit })).toBeAttached();

      // DOM order and geometry: form follows the copy button.
      const follows = await copy.evaluate((btn) => {
        const f = btn.closest("aside")!.querySelector("form")!;
        return Boolean(btn.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(follows).toBe(true);
      const c = (await copy.boundingBox())!;
      const f = (await form.boundingBox())!;
      expect(f.y).toBeGreaterThanOrEqual(c.y + c.height);

      // Unique id: exactly one #newsletter-signup (the dark banner), and the sidebar form isn't in it.
      expect(await page.evaluate(() => document.querySelectorAll("#newsletter-signup").length)).toBe(1);
      await expect(aside.locator("#newsletter-signup")).toHaveCount(0);
      await expect(page.locator("#newsletter-signup")).toHaveCSS("background-color", "rgb(24, 24, 27)");
      await expect(page.locator("input[type=email]")).toHaveCount(2);
      // No duplicate ids anywhere on the page.
      const dupes = await page.evaluate(() => {
        const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
        return ids.filter((id, i) => ids.indexOf(id) !== i);
      });
      expect(dupes).toEqual([]);
    });

    test(`(${locale}) sidebar signup posts with source "channel-sidebar"`, async ({ page }, testInfo) => {
      const t = getDictionary(locale).newsletter;
      await page.goto(`/${locale}/channels/ptt-ios`);
      const form = page.locator("main aside form");
      const input = form.getByRole("textbox", { name: t.emailLabel });
      await input.fill(`e2e-sidebar-${locale}-${testInfo.project.name}-${Date.now()}-${testInfo.workerIndex}@example.com`);
      const [response] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith("/api/newsletter/subscribe") && r.request().method() === "POST"),
        form.getByRole("button", { name: t.submit }).click(),
      ]);
      expect(response.status()).toBe(201);
      expect(response.request().postDataJSON()).toMatchObject({ locale, source: "channel-sidebar" });
      await expect(form.getByRole("status")).toHaveText(t.status.subscribed);
    });

    test(`(${locale}) header newsletter button scrolls to and focuses the banner email on a detail page`, async ({ page }) => {
      await page.goto(`/${locale}/channels/future-tools`);
      const input = page.locator("#newsletter-signup input[type=email]");
      await expect(input).not.toBeInViewport();
      await headerNewsletterLink(page, locale).click();
      await expect(input).toBeFocused();
      await expect(input).toBeInViewport();
      // Focus did not land on the sidebar form.
      await expect(page.locator("main aside input[type=email]")).not.toBeFocused();
    });
  }

  test("every zh-Hant detail page: one #newsletter-signup, jump link iff a case study renders, 2–3 related cards", async ({
    page,
  }) => {
    test.slow();
    const zh = getDictionary("zh-Hant");
    for (const c of channels) {
      await page.goto(`/zh-Hant/channels/${c.slug}`);
      expect(await page.evaluate(() => document.querySelectorAll("#newsletter-signup").length), c.slug).toBe(1);

      const hasStudy = c.caseStudies.some((cs) => pickLocalized(cs.summary, "zh-Hant").trim());
      await expect(page.locator("#case-study"), c.slug).toHaveCount(hasStudy ? 1 : 0);
      const jump = page.locator('main a[href="#case-study"]');
      await expect(jump, c.slug).toHaveCount(hasStudy ? 1 : 0);
      if (hasStudy) await expect(jump, c.slug).toHaveText(zh.channel.jumpToCaseStudy);

      const related = page
        .locator("main section")
        .filter({ has: page.getByRole("heading", { level: 2, name: zh.channel.relatedChannels, exact: true }) });
      const relatedCards = related.locator('.cards > a[href^="/zh-Hant/channels/"]');
      const n = await relatedCards.count();
      expect(n, c.slug).toBeGreaterThanOrEqual(2);
      expect(n, c.slug).toBeLessThanOrEqual(3);
      expect(n, c.slug).toBe(getRelatedChannels(c, 3).length);
      await expect(related.locator(`a[href="/zh-Hant/channels/${c.slug}"]`), c.slug).toHaveCount(0);
    }
  });

  test("(zh-Hant) related cards render cleanly: headings, → arrow, key rule, inside the viewport width", async ({ page }) => {
    const zh = getDictionary("zh-Hant");
    await page.goto("/zh-Hant/channels/ptt-ios");
    const related = page
      .locator("main section")
      .filter({ has: page.getByRole("heading", { level: 2, name: zh.channel.relatedChannels, exact: true }) });
    const items = related.locator(".cards > a");
    const viewport = page.viewportSize()!;
    for (const item of await items.all()) {
      await item.scrollIntoViewIfNeeded();
      await expect(item.getByRole("heading", { level: 3 })).toBeVisible();
      await expect(item.locator("svg.lucide-arrow-right")).toHaveCount(1);
      await expect(cardRule(item, "zh-Hant")).toBeVisible();
      const box = (await item.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    }
    await expectNoHorizontalOverflow(page);
  });

  test("(zh-Hant) editorial cards: white / #FAFAF9 surface, thin orange (rules) / emerald (tips) left border, colored icons", async ({
    page,
  }) => {
    const zh = getDictionary("zh-Hant");
    await page.goto("/zh-Hant/channels/ptt-ios");
    const section = (heading: string) =>
      page
        .locator("main .detail section")
        .filter({ has: page.getByRole("heading", { level: 2, name: heading, exact: true }) });

    for (const [heading, hue] of [
      [zh.channel.promoRules, "orange"],
      [zh.channel.antiRemoval, "emerald"],
    ] as const) {
      const card = section(heading);
      await expect(card).toHaveCount(1);
      const bg = await rgbOf(card, "backgroundColor");
      const surface = [bg.r, bg.g, bg.b].join(",");
      expect(bg.a, heading).toBe(255);
      expect(["255,255,255", "250,250,249"], `${heading} surface ${bg.raw}`).toContain(surface);
      await expect(card).toHaveCSS("border-left-width", "2px");
      await expect(card).toHaveCSS("border-left-style", "solid");
      const border = await rgbOf(card, "borderLeftColor");
      const icon = await rgbOf(card.getByRole("heading").locator("svg"), "color");
      for (const [c, what] of [
        [border, "border"],
        [icon, "icon"],
      ] as const) {
        if (hue === "orange") {
          // Tailwind orange-500: a saturated orange (r high, g mid, b low).
          expect(c.r, `${heading} ${what} ${c.raw}`).toBeGreaterThan(220);
          expect(c.g, `${heading} ${what} ${c.raw}`).toBeGreaterThan(70);
          expect(c.g, `${heading} ${what} ${c.raw}`).toBeLessThan(140);
          expect(c.b, `${heading} ${what} ${c.raw}`).toBeLessThan(60);
        } else {
          // Tailwind emerald-600/700: green dominant.
          expect(c.g, `${heading} ${what} ${c.raw}`).toBeGreaterThan(c.r + 60);
          expect(c.g, `${heading} ${what} ${c.raw}`).toBeGreaterThan(c.b);
        }
      }
    }
  });
});

// =============================================================================================
// Group 5 — unified charcoal active states + unambiguous filter count
// =============================================================================================
test.describe("group 5: active states and filter count", () => {
  test("(zh-Hant) active quick-start chip, audience segment and drawer option are #18181B with white text", async ({ page }) => {
    const zh = getDictionary("zh-Hant");
    await page.goto("/zh-Hant");
    await waitForDirectory(page, "zh-Hant");

    const chip = presetGroup(page, "zh-Hant").getByRole("button").first();
    const inactiveChip = presetGroup(page, "zh-Hant").getByRole("button").nth(1);
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expectCharcoalActive(chip, "active quick-start chip");
    expect((await rgbOf(inactiveChip, "backgroundColor")).r, "inactive chip stays light").toBeGreaterThan(200);

    const segment = audienceControl(page, "zh-Hant").getByRole("button", {
      name: zh.enums.audienceType.builders.label,
      exact: true,
    });
    await segment.click();
    await expect(segment).toHaveAttribute("aria-pressed", "true");
    await expectCharcoalActive(segment, "active audience segment");

    const panel = await openAdvanced(page);
    const free = panel.getByRole("checkbox", { name: zh.enums.pricing.free.label, exact: true });
    const option = free.locator("xpath=ancestor::label[1]");
    await free.check();
    await expectCharcoalActive(option, "active drawer option");
    const paid = panel
      .getByRole("checkbox", { name: zh.enums.pricing.paid.label, exact: true })
      .locator("xpath=ancestor::label[1]");
    expect((await rgbOf(paid, "backgroundColor")).r, "inactive drawer option stays light").toBeGreaterThan(200);
  });

  test("(en) active first chip (Real customers only) and the audience segment it implies are charcoal", async ({ page }) => {
    const en = getDictionary("en");
    await page.goto("/en?audience=real-customers");
    await waitForDirectory(page, "en");
    const chip = presetGroup(page, "en").getByRole("button", { name: en.hero.quickStart.chips.realCustomersOnly, exact: true });
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expectCharcoalActive(chip, "active EN first chip");
    const segment = audienceControl(page, "en").getByRole("button", {
      name: en.enums.audienceType["real-customers"].label,
      exact: true,
    });
    await expect(segment).toHaveAttribute("aria-pressed", "true");
    await expectCharcoalActive(segment, "active EN audience segment");
  });

  for (const locale of LOCALES) {
    test(`(${locale}) "${getDictionary(locale).filters.advanced.toggle}" badge counts drawer facets only`, async ({ page }) => {
      const adv = getDictionary(locale).filters.advanced;
      const dict = getDictionary(locale);
      expect(adv.toggle).toBe(locale === "en" ? "More filters" : "進階篩選");
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const toggle = advancedToggle(page);
      await expect(toggle).toHaveText(adv.toggle);
      await expect(toggle).toHaveAccessibleName(adv.open);

      // Audience lives outside the drawer: no badge.
      await audienceControl(page, locale)
        .getByRole("button", { name: dict.enums.audienceType["real-customers"].label, exact: true })
        .click();
      await expect.poll(() => decodedSearchOf(page)).toBe("audience=real-customers");
      await expect(toggle).toHaveText(adv.toggle);
      await expect(toggle).toHaveAccessibleName(adv.open);

      // A drawer facet increments it.
      const panel = await openAdvanced(page);
      await panel.getByRole("checkbox", { name: dict.enums.pricing.free.label, exact: true }).check();
      await expect(toggle).toHaveText(new RegExp(`^${escape(adv.toggle)}\\s*1$`));
      await expect(toggle).toHaveAccessibleName(`${adv.close} · ${adv.activeCount(1)}`);

      // Switching audience again leaves the drawer badge untouched.
      await audienceControl(page, locale)
        .getByRole("button", { name: dict.enums.audienceType.mixed.label, exact: true })
        .click();
      await expect.poll(() => decodedSearchOf(page)).toBe("audience=mixed&pricing=free");
      await expect(toggle).toHaveText(new RegExp(`^${escape(adv.toggle)}\\s*1$`));
    });
  }
});

// =============================================================================================
// Mobile 390×844 first fold + overflow
// =============================================================================================
test.describe("mobile 390×844 first fold", () => {
  test.beforeEach(({ page }) => {
    test.skip(!isMobile(page), "mobile-only check");
  });

  for (const locale of LOCALES) {
    test(`(${locale}) quick-start chips form one horizontal scroll row; first card fully above the fold`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const group = presetGroup(page, locale);
      await expect(group).toHaveCSS("flex-wrap", "nowrap");
      expect(["auto", "scroll"]).toContain(await group.evaluate((el) => getComputedStyle(el).overflowX));
      expect(await group.evaluate((el) => getComputedStyle(el).scrollbarWidth)).toBe("none");

      const chips = group.getByRole("button");
      await expect(chips).toHaveCount(4);
      const tops = await chips.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
      expect(Math.max(...tops) - Math.min(...tops), `chip tops ${tops.join(",")}`).toBeLessThanOrEqual(1);
      // Chips don't wrap their own labels either.
      for (const chip of await chips.all()) await expect(chip).toHaveCSS("white-space", "nowrap");
      // The row scrolls inside itself rather than widening the page.
      await expectNoHorizontalOverflow(page);

      const first = cards(page, locale).first();
      const box = (await first.boundingBox())!;
      expect(box.y).toBeGreaterThan(0);
      expect(box.y + box.height, `card spans ${box.y}–${box.y + box.height}`).toBeLessThanOrEqual(844);
      await expect(first).toBeInViewport({ ratio: 1 });
    });
  }
});

test.describe("no horizontal overflow (390 + 1280)", () => {
  for (const path of [
    "/zh-Hant?region=zh-TW",
    "/en?audience=real-customers",
    "/en/channels/future-tools",
    "/zh-Hant/channels/reddit-smallbusiness",
  ]) {
    test(path, async ({ page }) => {
      const width = page.viewportSize()!.width;
      expect([390, 1280]).toContain(width);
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
