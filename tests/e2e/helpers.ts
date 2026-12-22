import { expect, type Page } from "@playwright/test";
import { getAllChannels } from "../../src/lib/channels";
import { getDictionary, type Locale } from "../../src/lib/i18n";

export const channels = getAllChannels();
export const TOTAL = channels.length;

export function statusText(locale: Locale, shown: number, total = TOTAL) {
  return locale === "en"
    ? `Showing ${shown} of ${total} ${total === 1 ? "channel" : "channels"}`
    : `顯示 ${shown} / ${total} 個通路`;
}

/** Channel cards rendered in the directory grid. */
export function cards(page: Page, locale: Locale) {
  return page.locator(`main .cards > a[href^="/${locale}/channels/"]`);
}

/** A single directory card, located by its visible (localized) channel name. */
export function card(page: Page, locale: Locale, name: string) {
  return cards(page, locale).filter({ has: page.getByRole("heading", { name, exact: true }) });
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
