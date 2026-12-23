/**
 * Audit-fix E2E: root `/` locale redirect (request level, no redirect following), language-switch
 * cookie, Threads platform filter, hidden empty facet options, advanced badge vs. quick filters,
 * EN featured channel, EN CJK hygiene, hero CTA → #dir and the EN h1 spacing.
 */
import { expect, test, type APIRequestContext } from "@playwright/test";
import { emptyFilterParams, filterChannels, serializeFilterParams } from "../../src/lib/channel-filters";
import { getDictionary, pickLocalized } from "../../src/lib/i18n";
import { PLATFORMS, LOCALE_REGIONS } from "../../src/lib/schema";
import {
  advancedToggle,
  cards,
  channels,
  languageNav,
  openAdvanced,
  quickFilters,
  searchOf,
  statusText,
  waitForDirectory,
} from "./helpers";

const zh = getDictionary("zh-Hant");
const en = getDictionary("en");
/** CJK ideographs, CJK punctuation and full-width forms. */
const CJK = /[　-〿㐀-鿿＀-￯]/;

/** Request-only tests don't depend on the viewport; run them once. */
function desktopOnly() {
  test.skip(test.info().project.name !== "desktop-chrome", "request-level check, viewport-independent");
}

async function getRoot(request: APIRequestContext, headers: Record<string, string>, path = "/") {
  const res = await request.get(path, { headers, maxRedirects: 0 });
  const location = res.headers()["location"];
  return { res, location: location ? new URL(location) : null };
}

test.describe("root / locale redirect (request level)", () => {
  test.beforeEach(() => desktopOnly());

  const CASES: [string, Record<string, string>, "/zh-Hant" | "/en"][] = [
    ["Accept-Language zh-TW,zh;q=0.9", { "accept-language": "zh-TW,zh;q=0.9" }, "/zh-Hant"],
    ["Accept-Language en-US,en;q=0.9", { "accept-language": "en-US,en;q=0.9" }, "/en"],
    ["Accept-Language en;q=0.9, zh-TW;q=0.8", { "accept-language": "en;q=0.9, zh-TW;q=0.8" }, "/en"],
    // Highest weight listed second: an implementation that ignores q-values would pick /en.
    ["Accept-Language en;q=0.5, zh-HK;q=0.8", { "accept-language": "en;q=0.5, zh-HK;q=0.8" }, "/zh-Hant"],
    ["Accept-Language ja-JP, no country", { "accept-language": "ja-JP" }, "/en"],
    ["Accept-Language en + cf-ipcountry TW", { "accept-language": "en", "cf-ipcountry": "TW" }, "/en"],
    ["Accept-Language ja-JP + cf-ipcountry HK", { "accept-language": "ja-JP", "cf-ipcountry": "HK" }, "/zh-Hant"],
    ["Accept-Language ja-JP + x-vercel-ip-country MO", { "accept-language": "ja-JP", "x-vercel-ip-country": "MO" }, "/zh-Hant"],
    ["no Accept-Language, no country", {}, "/en"],
    // Discriminates "no Accept-Language was sent" from "a default en-US was sent".
    ["no Accept-Language + cf-ipcountry TW", { "cf-ipcountry": "TW" }, "/zh-Hant"],
    ["cookie fa_locale=en + Accept-Language zh-TW", { cookie: "fa_locale=en", "accept-language": "zh-TW" }, "/en"],
    ["cookie fa_locale=zh-Hant + Accept-Language en", { cookie: "fa_locale=zh-Hant", "accept-language": "en" }, "/zh-Hant"],
    ["cookie fa_locale=en + zh-TW + cf-ipcountry TW", { cookie: "fa_locale=en", "accept-language": "zh-TW", "cf-ipcountry": "TW" }, "/en"],
    ["invalid cookie fa_locale=fr + Accept-Language zh-TW", { cookie: "fa_locale=fr", "accept-language": "zh-TW" }, "/zh-Hant"],
  ];

  for (const [name, headers, expected] of CASES) {
    test(`/ → ${expected} (${name})`, async ({ request }) => {
      const { res, location } = await getRoot(request, headers);
      expect(res.status()).toBe(307);
      expect(location?.pathname).toBe(expected);
      expect(location?.search).toBe("");
      expect(res.headers()["vary"]).toBe("Accept-Language, Cookie");
      expect(res.headers()["cache-control"]).toBe("private, no-store");
    });
  }

  test("/ keeps the query string on the redirect", async ({ request }) => {
    const { res, location } = await getRoot(request, { "accept-language": "zh-TW" }, "/?audience=builders");
    expect(res.status()).toBe(307);
    expect(location?.pathname).toBe("/zh-Hant");
    expect(location?.search).toBe("?audience=builders");
  });

  for (const path of ["/zh-Hant", "/en", "/zh-Hant/channels/ptt-ios", "/en/channels/ptt-ios"]) {
    test(`${path} is never redirected`, async ({ request }) => {
      const variants: Record<string, string>[] = [
        { "accept-language": "en" },
        { "accept-language": "zh-TW" },
        { "accept-language": "zh-TW", cookie: "fa_locale=en", "cf-ipcountry": "TW" },
        { "accept-language": "en", cookie: "fa_locale=zh-Hant" },
      ];
      for (const headers of variants) {
        const { res, location } = await getRoot(request, headers, path);
        expect(res.status(), JSON.stringify(headers)).toBe(200);
        expect(location, JSON.stringify(headers)).toBeNull();
        expect(res.headers()["content-type"]).toContain("text/html");
      }
    });
  }

  for (const path of ["/zh-Hant", "/en", "/zh-Hant/channels/ptt-ios", "/en/channels/reddit-macapps"]) {
    test(`${path} HTML has an x-default hreflang pointing at /en`, async ({ request }) => {
      const html = await (await request.get(path, { maxRedirects: 0 })).text();
      const links = html.match(/<link[^>]*hrefLang="x-default"[^>]*>/gi) ?? [];
      expect(links).toHaveLength(1);
      const href = links[0]!.match(/href="([^"]+)"/)![1]!;
      expect(new URL(href).pathname).toBe(path.replace(/^\/zh-Hant/, "/en"));
    });
  }
});

test.describe("language switch persists fa_locale (zh-TW browser)", () => {
  test.use({ locale: "zh-TW" });

  test("without a cookie / lands on /zh-Hant; clicking EN writes fa_locale=en and / then lands on /en", async ({
    page,
    context,
    baseURL,
  }) => {
    const root = new URL("/", baseURL).href;
    await page.goto(root);
    await expect(page).toHaveURL(/\/zh-Hant$/);
    expect((await context.cookies(baseURL)).find((c) => c.name === "fa_locale")).toBeUndefined();

    await page.goto("/zh-Hant");
    await waitForDirectory(page, "zh-Hant");
    await (await languageNav(page, "zh-Hant")).getByRole("link", { name: "EN" }).click();
    await expect(page).toHaveURL("/en");
    const cookie = (await context.cookies(baseURL)).find((c) => c.name === "fa_locale");
    expect(cookie?.value).toBe("en");
    expect(cookie?.path).toBe("/");
    expect(cookie?.sameSite).toBe("Lax");
    const days = (cookie!.expires * 1000 - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(364);
    expect(days).toBeLessThan(366);

    // The cookie beats the zh-TW Accept-Language.
    const res = await page.goto(root);
    expect(res?.request().redirectedFrom()?.url()).toBe(root);
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test.describe("language switch persists fa_locale (en-US browser)", () => {
  test.use({ locale: "en-US" });

  test("without a cookie / lands on /en; clicking 繁中 writes fa_locale=zh-Hant and / then lands on /zh-Hant", async ({
    page,
    context,
    baseURL,
  }) => {
    const root = new URL("/", baseURL).href;
    await page.goto(root);
    await expect(page).toHaveURL(/\/en$/);

    await page.goto("/en/channels/reddit-macapps");
    await (await languageNav(page, "en")).getByRole("link", { name: "繁中" }).click();
    await expect(page).toHaveURL("/zh-Hant/channels/reddit-macapps");
    expect((await context.cookies(baseURL)).find((c) => c.name === "fa_locale")?.value).toBe("zh-Hant");

    await page.goto(root);
    await expect(page).toHaveURL(/\/zh-Hant$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
  });
});

test.describe("filters after the audit", () => {
  for (const locale of ["zh-Hant", "en"] as const) {
    test(`(${locale}) Threads platform filter returns the Threads channel`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const panel = await openAdvanced(page);
      await panel
        .getByRole("group", { name: dict.filters.platform })
        .getByRole("checkbox", { name: dict.enums.platform.threads.label, exact: true })
        .check();
      const expected = { ...emptyFilterParams(), platform: ["threads" as const] };
      await expect.poll(() => searchOf(page)).toBe(serializeFilterParams(expected));
      const matches = filterChannels(channels, expected);
      expect(matches.map((c) => c.slug)).toEqual(["threads-zh-indie-dev"]);
      await expect(cards(page, locale)).toHaveCount(1);
      await expect(cards(page, locale).first()).toHaveAttribute("href", `/${locale}/channels/threads-zh-indie-dev`);
      await expect(page.getByText(statusText(locale, 1))).toBeVisible();
    });

    test(`(${locale}) empty facet options are hidden; a URL-only value stays listed so it can be cleared`, async ({ page }) => {
      const dict = getDictionary(locale);
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const panel = await openAdvanced(page);
      const platform = panel.getByRole("group", { name: dict.filters.platform });
      const region = panel.getByRole("group", { name: dict.filters.localeRegion });
      const used = new Set(channels.map((c) => c.platform));
      const unused = PLATFORMS.filter((p) => !used.has(p));
      expect(unused).toEqual(expect.arrayContaining(["x", "fb-group", "discord", "newsletter", "social"]));
      for (const p of PLATFORMS) {
        await expect(platform.getByRole("checkbox", { name: dict.enums.platform[p].label, exact: true }), p).toHaveCount(
          used.has(p) ? 1 : 0,
        );
      }
      expect(channels.some((c) => c.localeRegion === "both")).toBe(false);
      await expect(region.getByRole("checkbox", { name: dict.enums.localeRegion.both.label, exact: true })).toHaveCount(0);
      await expect(region.getByRole("checkbox")).toHaveCount(LOCALE_REGIONS.length - 1);

      // ?platform=discord: shown (checked) so the user can untick it, and the empty state recovers.
      await page.goto(`/${locale}?platform=discord`);
      await waitForDirectory(page, locale);
      await expect(cards(page, locale)).toHaveCount(0);
      const panel2 = await openAdvanced(page);
      const discord = panel2
        .getByRole("group", { name: dict.filters.platform })
        .getByRole("checkbox", { name: dict.enums.platform.discord.label, exact: true });
      await expect(discord).toBeChecked();
      await discord.uncheck();
      await expect.poll(() => searchOf(page)).toBe("");
      await expect(cards(page, locale)).toHaveCount(channels.length);
    });

    test(`(${locale}) quick region filter does not bump the advanced badge`, async ({ page }) => {
      const dict = getDictionary(locale);
      const adv = dict.filters.advanced;
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const toggle = advancedToggle(page);
      await quickFilters(page, locale)
        .getByRole("button", { name: dict.foldedMap.index.filterTw(9), exact: true })
        .click();
      await expect.poll(() => searchOf(page)).toBe("region=zh-TW");
      await expect(cards(page, locale)).toHaveCount(9);
      await expect(toggle).toHaveAccessibleName(adv.open);
      await expect(toggle).not.toContainText(/\d/);

      // The region checkbox in the drawer mirrors the quick filter; a drawer-only value does count.
      const panel = await openAdvanced(page);
      const regionGroup = panel.getByRole("group", { name: dict.filters.localeRegion });
      await expect(regionGroup.getByRole("checkbox", { name: dict.enums.localeRegion["zh-TW"].label, exact: true })).toBeChecked();
      await expect(toggle).toHaveAccessibleName(adv.close);
      await panel
        .getByRole("group", { name: dict.filters.pricing })
        .getByRole("checkbox", { name: dict.enums.pricing.free.label, exact: true })
        .check();
      await expect(toggle).toHaveAccessibleName(`${adv.close} · ${adv.activeCount(1)}`);
    });
  }
});

test.describe("EN home after the audit", () => {
  test("features Reddit r/MacApps (not PTT iOS) in the hero, legend and zoom", async ({ page }) => {
    const h = en.foldedMap.hero;
    const macapps = channels.find((c) => c.slug === "reddit-macapps")!;
    const name = pickLocalized(macapps.name, "en");
    expect(name).toBe("Reddit r/MacApps");
    await page.goto("/en");
    const hero = page.locator("#map");
    await expect(hero.getByRole("link", { name: h.ctaStartWith(name) })).toHaveAttribute("href", "#zoom");
    await expect(hero.locator(".legend li").nth(3)).toHaveText(h.legendMarker(name));
    const zoom = page.locator("#zoom");
    await expect(zoom.locator("h2")).toHaveText(en.foldedMap.zoom.heading(name));
    await expect(zoom.locator("article.place h3")).toHaveText(name);
    await expect(zoom.getByRole("link", { name: en.foldedMap.zoom.ctaFullRules })).toHaveAttribute(
      "href",
      "/en/channels/reddit-macapps",
    );
    // The mini map still labels every plot (incl. PTT); the zoomed-in place card must not be PTT.
    await expect(zoom.locator("article.place")).not.toContainText("PTT");
    await expect(zoom.locator(".zoommap .note")).toHaveText(en.foldedMap.zoom.mapNote("Fold 3 · Global Communities", name));
    await expect(hero.locator(".cta")).not.toContainText("PTT");
    // zh-Hant keeps PTT iOS.
    await page.goto("/zh-Hant");
    await expect(page.locator("#zoom article.place h3")).toHaveText("PTT iOS 板");
  });

  test("h1 reads 'Where on the map are …' with a space across the line break", async ({ page }) => {
    await page.goto("/en");
    const h1 = page.locator("#map h1");
    await expect(h1).toContainText("map are");
    const text = (await h1.textContent())!;
    expect(text).toMatch(/map\s+are/);
    expect(text).not.toMatch(/mapare/);
    expect(await h1.innerText()).not.toMatch(/mapare/);
  });

  test("hero primary CTA scrolls to the all-channels index (#dir)", async ({ page }) => {
    for (const [locale, dict] of [
      ["en", en],
      ["zh-Hant", zh],
    ] as const) {
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const cta = page.locator("#map .cta a").first();
      await expect(cta).toHaveText(dict.foldedMap.hero.ctaBrowseAll(channels.length));
      await expect(cta).toHaveAttribute("href", "#dir");
      await expect(page.locator("#dir")).not.toBeInViewport();
      await cta.click();
      await expect(page).toHaveURL(new RegExp(`/${locale}#dir$`));
      await expect(page.locator("#dir h2")).toBeInViewport();
    }
  });
});

test.describe("EN pages contain no CJK", () => {
  test("EN home and all 27 EN detail pages: <main> (incl. hidden map text) and header/footer minus the 繁中 switcher", async ({
    page,
  }) => {
    test.slow();
    test.skip(test.info().project.name !== "desktop-chrome", "server-rendered text is viewport-independent");
    const paths = ["/en", ...channels.map((c) => `/en/channels/${c.slug}`)];
    expect(paths).toHaveLength(28);
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator("main")).toBeVisible();
      const main = (await page.locator("main").textContent()) ?? "";
      expect(main.length, path).toBeGreaterThan(500);
      const badMain = main.match(new RegExp(`.{0,20}${CJK.source}.{0,20}`, "u"));
      expect(badMain?.[0] ?? null, `${path} <main>`).toBeNull();
      // Visible chrome text: header + footer + newsletter, with the language link "繁中" removed.
      const chrome = await page.evaluate(() =>
        ["header", "footer", "#newsletter-signup"]
          .map((sel) => (document.querySelector(sel) as HTMLElement | null)?.innerText ?? "")
          .join("\n"),
      );
      const badChrome = chrome.replaceAll("繁中", "").match(new RegExp(`.{0,20}${CJK.source}.{0,20}`, "u"));
      expect(badChrome?.[0] ?? null, `${path} chrome`).toBeNull();
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    }
  });
});
