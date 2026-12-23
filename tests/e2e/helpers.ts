import { expect, type Locator, type Page } from "@playwright/test";
import { getAllChannels } from "../../src/lib/channels";
import { getDictionary, type Locale } from "../../src/lib/i18n";

export const channels = getAllChannels();
export const TOTAL = channels.length;

export function statusText(locale: Locale, shown: number, total = TOTAL) {
  return locale === "en"
    ? `Showing ${shown} of ${total} ${total === 1 ? "channel" : "channels"}`
    : `顯示 ${shown} / ${total} 個通路`;
}

/** Index cards rendered in the "All channels" (#dir) grid. */
export function cards(page: Page, locale: Locale) {
  return page.locator(`main #dir .dgrid > a[href^="/${locale}/channels/"]`);
}

/** A single directory card, located by its visible (localized) channel name. */
export function card(page: Page, locale: Locale, name: string) {
  return cards(page, locale).filter({ has: page.getByRole("heading", { name, exact: true }) });
}

/** The card's one-line key rule (Plan B index cards show this instead of a summary). */
export function cardRule(cardLocator: Locator) {
  return cardLocator.locator(".rule");
}

/** Below `md` (768px) the header collapses into the hamburger drawer. */
export function isMobileNav(page: Page) {
  return (page.viewportSize()?.width ?? 0) < 768;
}

/** The header's newsletter CTA: the short "週報 / Weekly" link on mobile, the full button from md up. */
export function headerNewsletterLink(page: Page, locale: Locale) {
  const nav = getDictionary(locale).nav;
  return page
    .getByRole("banner")
    .getByRole("link", { name: isMobileNav(page) ? nav.newsletterShort : nav.newsletter, exact: true });
}

/** The hamburger toggle (mobile only). */
export function menuButton(page: Page, locale: Locale) {
  return page.getByRole("banner").getByRole("button", { name: getDictionary(locale).foldedMap.nav.menuLabel });
}

/**
 * The visible header language switcher. On mobile it lives in the hamburger drawer, so the
 * drawer is opened first (clicking a link inside it closes it again).
 */
export async function languageNav(page: Page, locale: Locale) {
  if (isMobileNav(page)) {
    const toggle = menuButton(page, locale);
    if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
    await expect(page.locator("#drawer")).toBeVisible();
  }
  return page.getByRole("banner").getByRole("navigation", { name: getDictionary(locale).nav.switchLanguage });
}

/** The "quick filter" chip row above the toolbar (All / Real customers / Mixed / Builders / Taiwan). */
export function quickFilters(page: Page, locale: Locale) {
  return page.getByRole("group", { name: getDictionary(locale).hero.quickStart.label });
}

/** Waits until the interactive (client) directory replaced the SSR fallback. */
export async function waitForDirectory(page: Page, locale: Locale) {
  const dict = getDictionary(locale);
  await expect(page.getByRole("textbox", { name: dict.filters.searchLabel })).toBeVisible();
}

/** The compact toolbar's advanced-filters toggle (its accessible name flips between open/close labels). */
export function advancedToggle(page: Page) {
  return page.locator('button[aria-controls="advanced-filters"]');
}

/** Opens the advanced filter panel (closed by default) and returns it. */
export async function openAdvanced(page: Page) {
  const toggle = advancedToggle(page);
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const panel = page.locator("#advanced-filters");
  await expect(panel).toBeVisible();
  return panel;
}

/** Current query string of the page, decoded (so `saas%2Cai-tool` reads as `saas,ai-tool`). */
export function searchOf(page: Page) {
  return new URL(page.url()).searchParams.toString();
}

export function decodedSearchOf(page: Page) {
  return decodeURIComponent(searchOf(page));
}

export async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, `scrollWidth ${scrollWidth} > clientWidth ${clientWidth}`).toBeLessThanOrEqual(clientWidth);
}
