/**
 * E2E coverage for the Plan B "摺頁地圖" (Folded Map) UI: hero tri-fold SVG map, section order,
 * how-to-read / zoom-in / field-notes / index / verification sections, normal (non-pixel) number
 * fonts, the folded-map channel detail page, the mobile drawer + stacked map, and the logo.
 * Runs on both Playwright projects (desktop 1280px and mobile 390px) in zh-Hant and en.
 */
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Locator } from "@playwright/test";
import { getChannelBySlug } from "../../src/lib/channels";
import { emptyFilterParams, filterChannels, serializeFilterParams } from "../../src/lib/channel-filters";
import {
  getChannelFoldIndex,
  getDirectoryStats,
  getFeaturedChannel,
  getFoldLabel,
  getMapFolds,
  getSameFoldNeighbors,
  hasRealCaseStudy,
  isKeyPromoRule,
} from "../../src/lib/folded-map";
import { getDictionary, pickLocalized, pickLocalizedList } from "../../src/lib/i18n";
import { getPostingGuide } from "../../src/lib/posting-guides";
import {
  LOCALE_REGIONS,
  PLATFORMS,
  PRICING_TYPES,
  PRODUCT_TYPES,
  PROMO_FRIENDLINESS,
} from "../../src/lib/schema";
import {
  advancedToggle,
  cards,
  channels,
  expectNoHorizontalOverflow,
  headerNewsletterLink,
  isMobileNav,
  menuButton,
  quickFilters,
  searchOf,
  statusText,
  TOTAL,
  waitForDirectory,
} from "./helpers";

const LOCALES = ["zh-Hant", "en"] as const;
const stats = getDirectoryStats(channels);
const folds = getMapFolds(channels);
const SOURCED = channels.filter(hasRealCaseStudy);
/** Home featured channel per locale: ptt-ios (zh-Hant, fold 1) and reddit-macapps (en, fold 3). */
const FEATURED = { "zh-Hant": "ptt-ios", en: "reddit-macapps" } as const;
const FEATURED_FOLD = { "zh-Hant": 1, en: 3 } as const;

/** The folded-map SVG that is actually displayed (desktop tri-fold from md up, stacked below). */
function visibleMap(scope: Locator) {
  return scope.locator("svg.fmap:visible");
}
/** The three fold `<g data-fold>` groups of a map SVG, in fold order. */
function foldGroups(svg: Locator) {
  return svg.locator("g[data-fold]");
}
/** A single fold `<g>` by its 1-based `data-fold` index. */
function foldGroup(svg: Locator, fold: 1 | 2 | 3) {
  return svg.locator(`g[data-fold="${fold}"]`);
}
/** The ◎ marker: the two concentric circles drawn inside a tile (the dot pattern circle lives in <defs>). */
function markerCircles(scope: Locator) {
  return scope.locator("g.tile circle");
}
/** Case-study squares, tagged with an explicit `data-case-mark` attribute. */
function caseMarkers(scope: Locator) {
  return scope.locator('polygon[data-case-mark="true"]');
}
const slugOf = (href: string | null) => href?.split("/").pop();


/** Advanced-drawer options expected for the current 27-channel dataset, in canonical enum order. */
const EXPECTED_FACET_OPTIONS = {
  productType: ["saas", "mobile-app", "ai-tool", "b2b", "devtool", "consumer", "content-creator"],
  localeRegion: ["zh-TW", "global-en"],
  pricing: ["free", "paid", "freemium"],
  promoFriendliness: ["high", "medium", "strict"],
  platform: ["reddit", "threads", "directory", "forum", "community", "media"],
} as const;

const CANONICAL_FACET_ORDER = {
  productType: PRODUCT_TYPES,
  localeRegion: LOCALE_REGIONS,
  pricing: PRICING_TYPES,
  promoFriendliness: PROMO_FRIENDLINESS,
  platform: PLATFORMS,
} as const;

/** Facet values present in the raw channel JSON files, read straight from disk. */
function rawChannelFacets(): Record<keyof typeof EXPECTED_FACET_OPTIONS, Set<string>> {
  const dir = path.join(process.cwd(), "data", "channels");
  const out = {
    productType: new Set<string>(),
    localeRegion: new Set<string>(),
    pricing: new Set<string>(),
    promoFriendliness: new Set<string>(),
    platform: new Set<string>(),
  };
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".json"))) {
    const c = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as {
      productTypes: string[];
      localeRegion: string;
      pricing: string;
      promoFriendliness: string;
      platform: string;
    };
    c.productTypes.forEach((v) => out.productType.add(v));
    out.localeRegion.add(c.localeRegion);
    out.pricing.add(c.pricing);
    out.promoFriendliness.add(c.promoFriendliness);
    out.platform.add(c.platform);
  }
  return out;
}

test.describe("hero tri-fold map", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) 27 keyboard-reachable links in 3 folds, ◎ on ${FEATURED[locale]}, 10 case markers`, async ({ page }) => {
      const dict = getDictionary(locale);
      const h = dict.foldedMap.hero;
      await page.goto(`/${locale}`);

      const canvas = page.locator("#map #map-canvas");
      // One desktop + one stacked SVG are rendered; exactly one is displayed per breakpoint.
      await expect(canvas.locator("svg.fmap")).toHaveCount(2);
      const svg = visibleMap(canvas);
      await expect(svg).toHaveCount(1);
      await expect(svg).toHaveAttribute("role", "group");
      await expect(svg).toHaveAttribute("aria-label", h.mapAriaLabel(TOTAL));
      await expect(svg).toHaveAttribute("viewBox", isMobileNav(page) ? "-24 -6 688 1730" : "-28 -8 776 600");

      const links = svg.locator("a");
      await expect(links).toHaveCount(27);
      expect(new Set(await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).size).toBe(27);

      // Fold 1 = 9 Taiwan / zh-Hant, fold 2 = 9 global directories, fold 3 = 9 global communities.
      const groups = foldGroups(svg);
      await expect(groups).toHaveCount(3);
      expect(await groups.evaluateAll((gs) => gs.map((g) => g.getAttribute("data-fold")))).toEqual(["1", "2", "3"]);
      expect(folds.map((f) => f.length)).toEqual([9, 9, 9]);
      for (const [i, fold] of folds.entries()) {
        const g = foldGroup(svg, (i + 1) as 1 | 2 | 3);
        const hrefs = await g.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
        expect(hrefs).toEqual(fold.map((c) => `/${locale}/channels/${c.slug}`));
        for (const c of fold) {
          const inFold = [c.localeRegion !== "global-en", c.localeRegion === "global-en" && c.platform === "directory",
            c.localeRegion === "global-en" && c.platform !== "directory"][i];
          expect(inFold, c.slug).toBe(true);
        }
        await expect(g.locator("text.cap")).toHaveText(getFoldLabel((i + 1) as 1 | 2 | 3, locale, fold.length));
        await expect(g.locator("text.cap")).toHaveText(
          `${locale === "en" ? `Fold ${i + 1}` : `第 ${i + 1} 摺`} · ${dict.foldedMap.foldNames[i]} · 9`,
        );
      }
      expect(folds[0].filter((c) => c.localeRegion !== "global-en")).toHaveLength(stats.taiwan);
      expect(folds[1].length + folds[2].length).toBe(stats.globalEn);

      // Accessible names: channel · audience (· case-study badge when sourced).
      for (const c of channels) {
        const link = svg.locator(`a[href="/${locale}/channels/${c.slug}"]`);
        const label = [pickLocalized(c.name, locale), dict.enums.audienceType[c.audienceType].label];
        if (hasRealCaseStudy(c)) label.push(dict.foldedMap.index.hasCaseBadge);
        await expect(link, c.slug).toHaveAttribute("aria-label", label.join(" · "));
        await expect(link.locator("polygon.t-" + { "real-customers": "real", mixed: "mix", builders: "build" }[c.audienceType])).toHaveCount(1);
      }

      // ◎ marker sits only on the locale's featured channel.
      expect(getFeaturedChannel(channels, locale)?.slug).toBe(FEATURED[locale]);
      await expect(markerCircles(svg)).toHaveCount(2);
      await expect(markerCircles(svg.locator(`a[href="/${locale}/channels/${FEATURED[locale]}"]`))).toHaveCount(2);
      await expect(markerCircles(foldGroup(svg, FEATURED_FOLD[locale]))).toHaveCount(2);

      // Case-study squares on exactly the 10 sourced channels.
      expect(SOURCED).toHaveLength(10);
      await expect(caseMarkers(svg)).toHaveCount(10);
      for (const c of SOURCED) {
        await expect(caseMarkers(svg.locator(`a[href="/${locale}/channels/${c.slug}"]`)), c.slug).toHaveCount(1);
      }

      // Keyboard: focus the first plot of fold 1 explicitly, then Tab walks all 27 plots in fold order.
      const expectedOrder = folds.flat().map((c) => `/${locale}/channels/${c.slug}`);
      const firstPlot = foldGroup(svg, 1).locator("a").first();
      await expect(firstPlot).toHaveAttribute("href", expectedOrder[0]);
      await firstPlot.focus();
      await expect(firstPlot).toBeFocused();
      const activePlot = () =>
        page.evaluate(() => {
          const el = document.activeElement;
          const g = el?.closest("svg.fmap g[data-fold]");
          return g ? `${g.getAttribute("data-fold")}|${el!.getAttribute("href") ?? ""}` : `NOT-IN-MAP:${el?.tagName}`;
        });
      const visited: string[] = [await activePlot()];
      for (let i = 1; i < 27; i++) {
        await page.keyboard.press("Tab");
        visited.push(await activePlot());
      }
      expect(visited).toEqual(
        folds.flatMap((fold, i) => fold.map((c) => `${i + 1}|/${locale}/channels/${c.slug}`)),
      );
      // The next Tab leaves the map.
      await page.keyboard.press("Tab");
      expect(await activePlot()).toMatch(/^NOT-IN-MAP:/);
    });

    test(`(${locale}) proof stats, eyebrow and legend are computed from the data`, async ({ page }) => {
      const h = getDictionary(locale).foldedMap.hero;
      await page.goto(`/${locale}`);
      const hero = page.locator("#map");
      await expect(hero.getByRole("heading", { level: 1 })).toContainText(h.titleHighlight);
      await expect(hero.locator(".eyebrow")).toHaveText(h.eyebrow(27, stats.latestVerifiedDate));
      await expect(hero.locator(".lead")).toHaveText(h.lead(27));
      const proof = hero.locator(".hero-proof > div");
      await expect(proof).toHaveCount(3);
      const regionStat = stats[h.proofRegionStat];
      expect(regionStat).toBe(locale === "en" ? 18 : 9);
      await expect(proof.locator("b")).toHaveText(["27", "9", String(regionStat)]);
      expect([stats.total, stats.realCustomers, stats.taiwan, stats.globalEn]).toEqual([27, 9, 9, 18]);
      await expect(proof.nth(0)).toContainText(h.proofChannelsLabel);
      await expect(proof.nth(1)).toContainText(h.proofRealSub(6, 12));
      await expect(proof.nth(2)).toContainText(h.proofRegionLabel);
      await expect(proof.nth(2)).toContainText(h.proofRegionSub);

      const legend = hero.locator(".legend li");
      await expect(legend.nth(0)).toContainText(h.legendReal + "9");
      await expect(legend.nth(1)).toContainText(h.legendMix + "6");
      await expect(legend.nth(2)).toContainText(h.legendBuild + "12");
      const featuredName = pickLocalized(getChannelBySlug(FEATURED[locale])!.name, locale);
      await expect(legend.nth(3)).toHaveText(h.legendMarker(featuredName));

      // CTAs: primary → all-channels index (#dir), secondary → the featured channel's zoom.
      const cta = hero.locator(".cta a");
      await expect(cta).toHaveCount(2);
      await expect(cta.nth(0)).toHaveText(h.ctaBrowseAll(27));
      await expect(cta.nth(0)).toHaveAccessibleName(h.ctaBrowseAll(27));
      await expect(cta.nth(0)).toHaveAttribute("href", "#dir");
      await expect(cta.nth(1)).toHaveText(h.ctaStartWith(featuredName));
      await expect(cta.nth(1)).toHaveAccessibleName(h.ctaStartWith(featuredName));
      await expect(cta.nth(1)).toHaveAttribute("href", "#zoom");
      // Role/name lookup resolves to the same links, in the same order.
      await expect(hero.getByRole("link", { name: h.ctaBrowseAll(27), exact: true })).toHaveAttribute("href", "#dir");
      await expect(hero.getByRole("link", { name: h.ctaStartWith(featuredName), exact: true })).toHaveAttribute("href", "#zoom");
      await expect(hero.getByRole("link", { name: h.ctaOpenMap })).toHaveCount(0);
    });
  }

  test("clicking a plot opens that channel; Enter on a focused plot does too", async ({ page }) => {
    await page.goto("/zh-Hant");
    const svg = visibleMap(page.locator("#map-canvas"));
    await svg.locator('a[href="/zh-Hant/channels/product-hunt"]').click();
    await expect(page).toHaveURL("/zh-Hant/channels/product-hunt");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Product Hunt");

    await page.goto("/en");
    await visibleMap(page.locator("#map-canvas")).locator('a[href="/en/channels/reddit-macapps"]').focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/en/channels/reddit-macapps");
  });

  test("desktop folds sit side by side; mobile folds are stacked vertically", async ({ page }) => {
    await page.goto("/en");
    const groups = foldGroups(visibleMap(page.locator("#map-canvas")));
    const boxes = await Promise.all([0, 1, 2].map(async (i) => (await groups.nth(i).boundingBox())!));
    for (let i = 1; i < 3; i++) {
      if (isMobileNav(page)) {
        expect(boxes[i].y, `fold ${i + 1} below fold ${i}`).toBeGreaterThan(boxes[i - 1].y + boxes[i - 1].height * 0.8);
        expect(Math.abs(boxes[i].x - boxes[0].x)).toBeLessThan(2);
      } else {
        expect(boxes[i].x, `fold ${i + 1} right of fold ${i}`).toBeGreaterThan(boxes[i - 1].x + boxes[i - 1].width * 0.8);
        expect(Math.abs(boxes[i].y - boxes[0].y)).toBeLessThan(boxes[0].height * 0.2);
      }
    }
    const width = page.viewportSize()!.width;
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width);
    }
  });
});

test.describe("home section order", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) Hero → How to read → Zoom → Field notes → Directory → Verify → Newsletter → Footer`, async ({
      page,
    }) => {
      const f = getDictionary(locale).foldedMap;
      await page.goto(`/${locale}`);
      const order = await page.evaluate(() => {
        const main = document.querySelector("main")!;
        const sections = Array.from(main.children)
          .filter((el) => el.tagName === "SECTION")
          .map((el) => el.id || el.className);
        const news = main.nextElementSibling;
        return {
          sections,
          afterMain: news ? `${news.tagName}#${news.id}` : null,
          afterNews: news?.nextElementSibling?.tagName ?? null,
          last: document.body.lastElementChild?.tagName,
        };
      });
      expect(order.sections.map((s) => (s.includes("qs") ? "qs" : s))).toEqual(["map", "qs", "zoom", "cases", "dir", "verify"]);
      expect(order.afterMain).toBe("SECTION#newsletter-signup");
      expect(order.afterNews).toBe("FOOTER");

      // Visual order matches DOM order.
      const ids = ["#map", "main > section.qs", "#zoom", "#cases", "#dir", "#verify", "#newsletter-signup", "footer"];
      const tops = await Promise.all(ids.map(async (sel) => (await page.locator(sel).boundingBox())!.y));
      for (let i = 1; i < tops.length; i++) expect(tops[i], ids[i]).toBeGreaterThan(tops[i - 1]);

      // Section headings.
      await expect(page.locator("main > section.qs h2")).toHaveText(f.howToRead.heading);
      await expect(page.locator("#zoom h2")).toHaveText(
        f.zoom.heading(pickLocalized(getChannelBySlug(FEATURED[locale])!.name, locale)),
      );
      await expect(page.locator("#cases h2")).toHaveText(f.fieldNotes.heading);
      await expect(page.locator("#dir h2")).toHaveText(f.index.heading(27));
      await expect(page.locator("#verify h2")).toHaveText(f.verify.heading);
      await expect(page.locator("#newsletter-signup h2")).toContainText(f.newsletter.headlineLine1);
    });
  }

  test("orange newsletter banner and dark footer", async ({ page }) => {
    await page.goto("/zh-Hant");
    const bg = (sel: string) => page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(await bg("#newsletter-signup")).toBe("rgb(234, 88, 12)");
    expect(await bg("footer")).toBe("rgb(24, 24, 27)");
    await expect(page.locator("#newsletter-signup")).toHaveCount(1);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "llms.txt" })).toHaveAttribute("href", "/llms.txt");
    await expect(footer.getByRole("link", { name: "sitemap.xml" })).toHaveAttribute("href", "/sitemap.xml");
    await expect(footer.getByRole("link", { name: getDictionary("zh-Hant").footer.howWeVerify.heading })).toHaveAttribute(
      "href",
      "/zh-Hant#verify",
    );
  });

  for (const [kind, path] of [
    ["home", "/en"],
    ["detail", "/en/channels/product-hunt"],
  ] as const) {
    test(`header newsletter link scrolls to the banner (${kind})`, async ({ page }) => {
      await page.goto(path);
      const link = headerNewsletterLink(page, "en");
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "#newsletter-signup");
      await link.click();
      await expect(page.locator("#newsletter-signup")).toBeInViewport();
    });
  }
});

test.describe("how to read / zoom in / field notes / verify", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) 01/02/03 cards with data-driven audience counts`, async ({ page }) => {
      const q = getDictionary(locale).foldedMap.howToRead;
      await page.goto(`/${locale}`);
      const cardsQ = page.locator("main > section.qs article.q");
      await expect(cardsQ).toHaveCount(3);
      await expect(cardsQ.locator(".num")).toHaveText(["01", "02", "03"]);
      await expect(cardsQ.locator("h3")).toHaveText(q.cards.map((c) => c.title));
      await expect(cardsQ.nth(0).locator("p")).toHaveText(q.cards[0].body(9, 6, 12));
      await expect(cardsQ.nth(1).locator("p")).toHaveText(q.cards[1].body);
      await expect(cardsQ.nth(2).locator("p")).toHaveText(q.cards[2].body);
    });

    test(`(${locale}) #zoom shows ${FEATURED[locale]} with a non-interactive mini map and its rules`, async ({ page }) => {
      const dict = getDictionary(locale);
      const z = dict.foldedMap.zoom;
      const slug = FEATURED[locale];
      const ptt = getChannelBySlug(slug)!;
      const featuredFold = FEATURED_FOLD[locale];
      expect(getChannelFoldIndex(slug, channels)).toBe(featuredFold);
      const name = pickLocalized(ptt.name, locale);
      await page.goto(`/${locale}`);
      const zoom = page.locator("#zoom");

      const mini = visibleMap(zoom);
      await expect(mini).toHaveCount(1);
      await expect(mini).toHaveAttribute("role", "img");
      await expect(zoom.locator("svg.fmap a")).toHaveCount(0); // neither breakpoint variant has links
      await expect(zoom.locator("svg.fmap [tabindex]")).toHaveCount(0);
      for (const i of [1, 2, 3] as const) {
        await expect(markerCircles(foldGroup(mini, i)), `fold ${i}`).toHaveCount(i === featuredFold ? 2 : 0);
      }
      await expect(zoom.locator(".zoommap .note")).toHaveText(z.mapNote(getFoldLabel(featuredFold, locale), name));

      const place = zoom.locator("article.place");
      await expect(place.getByRole("heading", { level: 3 })).toHaveText(name);
      await expect(place.locator(".sum")).toHaveText(pickLocalized(ptt.summary, locale));
      const rules = pickLocalizedList(ptt.promoRules, locale);
      await expect(place.locator("ol.rules > li")).toHaveCount(rules.length);
      await expect(place.locator("ol.rules > li")).toHaveText(rules.map((r, i) => `${i + 1}${r}`));
      const key = place.locator("ol.rules > li.key");
      if (slug === "ptt-ios") {
        await expect(key).toHaveCount(1);
        await expect(key).toContainText(rules.find((r) => isKeyPromoRule("ptt-ios", r))!);
      } else {
        await expect(key).toHaveCount(0);
      }
      await expect(place).toContainText(z.verifiedMeta(ptt.lastVerifiedAt));
      const cta = place.getByRole("link", { name: z.ctaFullRules });
      await expect(cta).toHaveAttribute("href", `/${locale}/channels/${slug}`);
      await cta.click();
      await expect(page).toHaveURL(`/${locale}/channels/${slug}`);
    });

    test(`(${locale}) #cases shows 3 sourced postcards and dynamic counts`, async ({ page }) => {
      const f = getDictionary(locale).foldedMap.fieldNotes;
      await page.goto(`/${locale}`);
      const cases = page.locator("#cases");
      await expect(cases.locator(".sec-head p")).toHaveText(f.intro(10, 17));
      const postcards = cases.locator("article.case");
      await expect(postcards).toHaveCount(3);
      for (const [i, item] of f.featured.entries()) {
        const c = getChannelBySlug(item.slug)!;
        const study = c.caseStudies.find((s) => s.sourceUrl)!;
        const card = postcards.nth(i);
        await expect(card.locator(".stamp")).toContainText(pickLocalized(c.name, locale));
        await expect(card.locator(".src")).toHaveText(f.sourcedBadge);
        await expect(card.locator("h3 em")).toHaveText(item.headlineHighlight);
        await expect(card.locator("p")).toHaveText(pickLocalized(study.summary, locale));
        const source = card.getByRole("link", { name: `↗ ${item.sourceHost}` });
        await expect(source).toHaveAttribute("href", study.sourceUrl!);
        await expect(source).toHaveAttribute("target", "_blank");
        await expect(source).toHaveAttribute("rel", "noopener noreferrer");
        await expect(card.getByRole("link", { name: f.ctaInspectPlot })).toHaveAttribute("href", `/${locale}/channels/${c.slug}`);
      }
    });

    test(`(${locale}) #verify shows 4 dynamic stat cards`, async ({ page }) => {
      const v = getDictionary(locale).foldedMap.verify;
      await page.goto(`/${locale}`);
      const stat = page.locator("#verify .vlist .v");
      await expect(stat).toHaveCount(4);
      await expect(stat.locator("b")).toHaveText([stats.latestVerifiedDate!, "10", "17", "9 / 18"]);
      await expect(stat.locator("span")).toHaveText([v.statVerifiedSub, v.statSourcedSub, v.statUnsourcedSub, v.statRegionSub]);
      await expect(page.locator("#verify")).toContainText(v.body);
    });

    test(`(${locale}) numbers use the normal UI font, never a pixel font`, async ({ page }) => {
      await page.goto(`/${locale}`);
      const selectors = ["#map .hero-proof b", "main > section.qs .num", "#zoom .rules .n", "#verify .v b"];
      for (const sel of selectors) {
        const families = await page.locator(sel).evaluateAll((els) => els.map((el) => getComputedStyle(el).fontFamily));
        expect(families.length, sel).toBeGreaterThan(0);
        for (const family of families) {
          expect(family, sel).not.toMatch(/pixel|press start|silkscreen|vt323/i);
          expect(family, sel).toMatch(/Geist|Noto Sans|system-ui|sans-serif/);
        }
      }
      await page.goto(`/${locale}/channels/ptt-ios`);
      for (const family of await page.locator("main .rules .n").evaluateAll((els) => els.map((el) => getComputedStyle(el).fontFamily))) {
        expect(family).not.toMatch(/pixel/i);
      }
      // No pixel webfont is even registered on the page.
      const faces = await page.evaluate(() => Array.from(document.fonts).map((f) => f.family));
      expect(faces.filter((f) => /pixel/i.test(f))).toEqual([]);
    });
  }
});

test.describe("#dir quick filters, search and advanced filters", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) quick filters show live counts, sync to the URL and toggle`, async ({ page }) => {
      const idx = getDictionary(locale).foldedMap.index;
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const group = quickFilters(page, locale);
      const labels = [idx.filterAll(27), idx.filterReal(9), idx.filterMix(6), idx.filterBuild(12), idx.filterTw(9)];
      await expect(group.getByRole("button")).toHaveText(labels);
      const btn = (name: string) => group.getByRole("button", { name, exact: true });
      const btnStarting = (prefix: string) => group.getByRole("button", { name: new RegExp(`^${prefix}`) });
      await expect(btn(labels[0])).toHaveAttribute("aria-pressed", "true");

      for (const [prefix, query, count] of [
        [idx.filterReal(0).replace(/ 0$/, ""), "audience=real-customers", 9],
        [idx.filterMix(0).replace(/ 0$/, ""), "audience=mixed", 6],
        [idx.filterBuild(0).replace(/ 0$/, ""), "audience=builders", 12],
      ] as const) {
        await btnStarting(prefix).click();
        await expect(btnStarting(prefix)).toHaveAttribute("aria-pressed", "true");
        await expect(btnStarting(idx.filterAll(0).replace(/ 0$/, ""))).toHaveAttribute("aria-pressed", "false");
        await expect.poll(() => searchOf(page)).toBe(query);
        await expect(cards(page, locale)).toHaveCount(count);
        await expect(page.getByText(statusText(locale, count))).toBeVisible();
      }
      // Audience chips are single-select; Taiwan combines with them.
      await btnStarting(idx.filterTw(0).replace(/ 0$/, "")).click();
      await expect.poll(() => searchOf(page)).toBe("audience=builders&region=zh-TW");
      const both = filterChannels(channels, { ...emptyFilterParams(), audienceType: ["builders"], localeRegion: ["zh-TW"] });
      await expect(cards(page, locale)).toHaveCount(both.length);
      // Clicking an active chip toggles it off.
      await btnStarting(idx.filterBuild(0).replace(/ 0$/, "")).click();
      await expect.poll(() => searchOf(page)).toBe("region=zh-TW");
      await expect(cards(page, locale)).toHaveCount(9);
      await expect(btnStarting(idx.filterBuild(0).replace(/ 0$/, ""))).toHaveAttribute("aria-pressed", "false");
      // "All" resets everything.
      await btnStarting(idx.filterAll(0).replace(/ 0$/, "")).click();
      await expect.poll(() => searchOf(page)).toBe("");
      await expect(cards(page, locale)).toHaveCount(27);
      await expect(btn(labels[0])).toHaveAttribute("aria-pressed", "true");
    });

    test(`(${locale}) advanced panel toggles, counts facets, closes on Escape`, async ({ page }) => {
      const dict = getDictionary(locale);
      const adv = dict.filters.advanced;
      await page.goto(`/${locale}`);
      await waitForDirectory(page, locale);
      const toggle = advancedToggle(page);
      const panel = page.locator("#advanced-filters");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toHaveAccessibleName(adv.open);
      await expect(panel).toBeHidden();
      await toggle.click();
      await expect(toggle).toHaveAccessibleName(adv.close);
      await expect(panel).toBeVisible();

      // Only options used by at least one channel are offered, in canonical order.
      // Expected options are pinned literally and cross-checked against the raw JSON on disk
      // (filtered through the canonical enum order) — not derived from the app's own helper.
      const available = EXPECTED_FACET_OPTIONS;
      const raw = rawChannelFacets();
      for (const key of ["productType", "localeRegion", "pricing", "promoFriendliness", "platform"] as const) {
        const canonical = CANONICAL_FACET_ORDER[key] as readonly string[];
        expect(canonical.filter((v) => raw[key].has(v)), `${key} vs data/channels`).toEqual(available[key]);
        expect(available[key].length, key).toBeGreaterThan(0);
        const boxes = panel.getByRole("group", { name: dict.filters[key] }).getByRole("checkbox");
        await expect(boxes).toHaveCount(available[key].length);
        for (const [i, value] of available[key].entries()) {
          await expect(boxes.nth(i)).toHaveAccessibleName(
            (dict.enums[key] as Record<string, { label: string }>)[value].label,
          );
        }
      }
      expect(available.platform.length).toBeLessThan(PLATFORMS.length);
      expect(available.localeRegion.length).toBeLessThan(LOCALE_REGIONS.length);

      const region = panel
        .getByRole("group", { name: dict.filters.localeRegion })
        .getByRole("checkbox", { name: dict.enums.localeRegion["global-en"].label, exact: true });
      const pricing = panel
        .getByRole("group", { name: dict.filters.pricing })
        .getByRole("checkbox", { name: dict.enums.pricing.free.label, exact: true });
      await region.check();
      await pricing.check();
      const expected = { ...emptyFilterParams(), localeRegion: ["global-en" as const], pricing: ["free" as const] };
      await expect.poll(() => searchOf(page)).toBe(serializeFilterParams(expected));
      const n = filterChannels(channels, expected).length;
      await expect(cards(page, locale)).toHaveCount(n);
      await expect(toggle).toHaveAccessibleName(`${adv.close} · ${adv.activeCount(2)}`);

      // Search narrows further but is not an "advanced" facet.
      await page.getByRole("textbox", { name: dict.filters.searchLabel }).fill("reddit");
      const withQ = { ...expected, q: "reddit" };
      await expect.poll(() => searchOf(page)).toBe(serializeFilterParams(withQ));
      await expect(cards(page, locale)).toHaveCount(filterChannels(channels, withQ).length);
      await expect(toggle).toHaveAccessibleName(`${adv.close} · ${adv.activeCount(2)}`);

      await pricing.focus();
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
      await expect(toggle).toBeFocused();
      await expect(toggle).toHaveAccessibleName(`${adv.open} · ${adv.activeCount(2)}`);

      // Active filter chips are removable; Clear all sits in the same group.
      const chips = page.getByRole("group", { name: dict.filters.activeFilters });
      await expect(chips.getByRole("button")).toHaveCount(4);
      await chips.getByRole("button", { name: dict.filters.removeFilter(dict.enums.pricing.free.label) }).click();
      await expect.poll(() => searchOf(page)).toBe(serializeFilterParams({ ...withQ, pricing: [] }));
      await chips.getByRole("button", { name: dict.filters.removeFilter("reddit") }).click();
      await chips.getByRole("button", { name: dict.filters.removeFilter(dict.enums.localeRegion["global-en"].label) }).click();
      await expect.poll(() => searchOf(page)).toBe("");
      await expect(chips).toHaveCount(0);
      await expect(cards(page, locale)).toHaveCount(TOTAL);
    });
  }
});

test.describe("channel detail (folded map)", () => {
  for (const locale of LOCALES) {
    for (const slug of ["ptt-ios", "product-hunt", "reddit-macapps"] as const) {
      test(`(${locale}) ${slug}: breadcrumb, mini map fold, rules, tips, case study, checklist, spec, neighbors`, async ({
        page,
        context,
        baseURL,
      }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
        const dict = getDictionary(locale);
        const t = dict.foldedMap.detail;
        const channel = getChannelBySlug(slug)!;
        const name = pickLocalized(channel.name, locale);
        const fold = getChannelFoldIndex(slug, channels)!;
        expect(fold).toBe({ "ptt-ios": 1, "product-hunt": 2, "reddit-macapps": 3 }[slug]);
        await page.goto(`/${locale}/channels/${slug}`);
        const main = page.locator("main");

        // Breadcrumb: map ／ fold N · fold name ／ name (EN uses "/").
        const crumb = main.locator(".crumb");
        await expect(crumb.getByRole("link", { name: t.crumbRoot })).toHaveAttribute("href", `/${locale}#map`);
        const sep = t.crumbSeparator;
        expect(sep).toBe(locale === "en" ? "/" : "／");
        const crumbFold = getFoldLabel(fold, locale);
        expect(crumbFold).toBe(
          `${locale === "en" ? `Fold ${fold}` : `第 ${fold} 摺`} · ${dict.foldedMap.foldNames[fold - 1]}`,
        );
        await expect(crumb).toHaveText(`${t.crumbRoot} ${sep} ${crumbFold} ${sep} ${name}`);
        if (locale === "en") await expect(crumb).not.toContainText("／");
        await expect(main.getByRole("heading", { level: 1 })).toHaveText(name);
        await expect(main.getByRole("link", { name: t.backToMap })).toHaveAttribute("href", `/${locale}#map`);

        // Top-right mini map: non-interactive, ◎ only in the current fold, "you are here".
        const miniBox = main.locator(".dhero .mini");
        const mini = visibleMap(miniBox);
        await expect(mini).toHaveCount(1);
        await expect(mini).toHaveAttribute("role", "img");
        await expect(miniBox.locator("a")).toHaveCount(0);
        for (const i of [1, 2, 3] as const) {
          await expect(markerCircles(foldGroup(mini, i)), `fold ${i}`).toHaveCount(i === fold ? 2 : 0);
        }
        await expect(miniBox).toContainText(t.youAreHere(fold));
        if (!isMobileNav(page)) {
          // Desktop: mini map is to the right of the title, at the top.
          const h1 = (await main.getByRole("heading", { level: 1 }).boundingBox())!;
          const box = (await miniBox.boundingBox())!;
          expect(box.x).toBeGreaterThan(h1.x + 200);
          expect(box.y).toBeLessThan(h1.y + h1.height + 200);
        }

        // Promo rules: numbered; ptt-ios highlights its Monday rule.
        const block = (heading: string) =>
          main.locator("section.detail-block").filter({ has: page.getByRole("heading", { level: 2, name: heading, exact: true }) });
        const rules = pickLocalizedList(channel.promoRules, locale);
        const ruleItems = block(t.promoRulesTitle).locator("ol.rules > li");
        await expect(ruleItems).toHaveCount(rules.length);
        await expect(ruleItems.locator(".n")).toHaveText(rules.map((_, i) => String(i + 1)));
        await expect(block(t.promoRulesTitle).locator("li.key")).toHaveCount(slug === "ptt-ios" ? 1 : 0);

        // Anti-removal tips: every group present in the data.
        const tips = block(t.tipsTitle);
        const groups = (["guidance", "dos", "donts"] as const).filter((k) => channel.antiRemovalTips[k]);
        expect(groups.length).toBeGreaterThan(0);
        for (const k of groups) {
          await expect(tips.getByRole("heading", { level: 3, name: dict.channel[k], exact: true })).toBeVisible();
          for (const tip of pickLocalizedList(channel.antiRemovalTips[k]!, locale)) {
            await expect(tips.getByRole("listitem").filter({ hasText: tip }).first()).toBeVisible();
          }
        }

        // Sourced case study.
        expect(hasRealCaseStudy(channel)).toBe(true);
        const cs = block(t.caseStudySourcedTitle);
        await expect(cs).toHaveAttribute("id", "case-study");
        const sourced = channel.caseStudies.filter((s) => s.sourceUrl);
        for (const s of sourced) {
          const link = cs.getByRole("link", { name: t.sourceLinkPrefix + new URL(s.sourceUrl!).hostname }).first();
          await expect(link).toHaveAttribute("rel", "noopener noreferrer");
        }

        // Checklist: actionable to-dos, plus a labeled example template.
        const guide = getPostingGuide(slug)!;
        const todos = pickLocalizedList(guide.checklist, locale);
        const check = main.locator("aside.side section.check");
        await expect(check.getByRole("heading", { name: t.checklistTitle })).toBeVisible();
        await expect(check.getByRole("checkbox")).toHaveCount(todos.length);
        const template = main.locator("section#post-template");
        await expect(template.getByRole("heading", { name: t.postTemplateTitle })).toBeVisible();
        await expect(template).toContainText(pickLocalized(guide.template.title, locale));
        await check.getByRole("button", { name: dict.channel.copyChecklist.button }).click();
        await expect(check.getByRole("status")).toHaveText(dict.channel.copyChecklist.copied);
        const text = await page.evaluate(() => navigator.clipboard.readText());
        expect(text).toContain(dict.channel.checklistText.title(name));
        for (const todo of todos) expect(text).toContain(`- [ ] ${todo}`);
        expect(text).toContain(pickLocalized(guide.template.title, locale));

        // Spec box.
        const spec = main.locator("aside.side section.spec > div");
        await expect(spec.locator("span")).toHaveText([t.specAudience, t.specFriendliness, t.specPricing, t.specVerified]);
        await expect(spec.locator("b")).toHaveText([
          dict.enums.audienceType[channel.audienceType].label,
          dict.enums.promoFriendliness[channel.promoFriendliness].label,
          dict.enums.pricing[channel.pricing].label,
          channel.lastVerifiedAt,
        ]);

        // Same-fold neighbors.
        const near = main.locator("aside.side section.near");
        await expect(near.getByRole("heading", { name: t.nearbyTitle })).toBeVisible();
        const neighbors = getSameFoldNeighbors(channel, channels, 3);
        const hrefs = await near.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
        expect(hrefs).toEqual(neighbors.map((c) => `/${locale}/channels/${c.slug}`));
        for (const href of hrefs) expect(getChannelFoldIndex(slugOf(href)!, channels)).toBe(fold);

        await expectNoHorizontalOverflow(page);
      });
    }
  }
});

test.describe("every zh-Hant detail page (lightweight sweep)", () => {
  test("all 27 channels: 200 + h1, one #newsletter-signup, case-study block, mini map, same-fold neighbors", async ({ page }) => {
    test.slow();
    const t = getDictionary("zh-Hant").foldedMap.detail;
    expect(channels).toHaveLength(27);
    // The sweep must include unsourced channels, not just the 10 sourced ones.
    expect(channels.filter((c) => !hasRealCaseStudy(c)).length).toBe(17);
    for (const c of channels) {
      const res = await page.goto(`/zh-Hant/channels/${c.slug}`);
      expect(res?.status(), c.slug).toBe(200);
      const main = page.locator("main");
      await expect(main.getByRole("heading", { level: 1 }), c.slug).toHaveText(pickLocalized(c.name, "zh-Hant"));

      expect(await page.evaluate(() => document.querySelectorAll("#newsletter-signup").length), c.slug).toBe(1);

      const cs = main.locator("section#case-study");
      await expect(cs, c.slug).toHaveCount(1);
      await expect(cs.getByRole("heading", { level: 2 }), c.slug).toHaveText(
        hasRealCaseStudy(c) ? t.caseStudySourcedTitle : t.caseStudyTitle,
      );
      const studies = c.caseStudies.filter((s) => pickLocalized(s.summary, "zh-Hant").trim());
      expect(studies.length, c.slug).toBeGreaterThan(0);
      await expect(cs.locator("article.casebox"), c.slug).toHaveCount(studies.length);

      const fold = getChannelFoldIndex(c.slug, channels)!;
      const mini = visibleMap(main.locator(".dhero .mini"));
      await expect(mini, c.slug).toHaveCount(1);
      await expect(foldGroups(mini), c.slug).toHaveCount(3);
      await expect(markerCircles(foldGroup(mini, fold)), c.slug).toHaveCount(2);
      await expect(markerCircles(mini), c.slug).toHaveCount(2);

      const neighbors = getSameFoldNeighbors(c, channels, 3);
      expect(neighbors.length, c.slug).toBeGreaterThan(0);
      const hrefs = await main.locator("aside.side section.near a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      expect(hrefs, c.slug).toEqual(neighbors.map((n) => `/zh-Hant/channels/${n.slug}`));
    }
  });
});

test.describe("header navigation", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) desktop section nav or mobile hamburger drawer (Escape closes)`, async ({ page }) => {
      const dict = getDictionary(locale);
      const n = dict.foldedMap.nav;
      await page.goto(`/${locale}`);
      const banner = page.getByRole("banner");
      const sectionLinks = [
        [n.foldedMap, "map"],
        [n.zoomIn, "zoom"],
        [n.fieldNotes, "cases"],
        [n.allChannels, "dir"],
      ] as const;
      const toggle = menuButton(page, locale);

      if (!isMobileNav(page)) {
        await expect(toggle).toBeHidden();
        const nav = banner.getByRole("navigation", { name: dict.nav.pageSections });
        for (const [label, id] of sectionLinks) {
          await expect(nav.getByRole("link", { name: label })).toHaveAttribute("href", `/${locale}#${id}`);
        }
        await nav.getByRole("link", { name: n.fieldNotes }).click();
        await expect(page.locator("#cases")).toBeInViewport();
        return;
      }

      // Mobile: desktop nav hidden; hamburger opens the drawer.
      await expect(banner.getByRole("navigation", { name: dict.nav.pageSections })).toBeHidden();
      const drawer = page.locator("#drawer");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toHaveAttribute("aria-controls", "drawer");
      await expect(drawer).toBeHidden();
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(drawer).toBeVisible();
      const nav = drawer.getByRole("navigation", { name: dict.nav.mobileSections });
      for (const [label, id] of sectionLinks) {
        await expect(nav.getByRole("link", { name: label })).toHaveAttribute("href", `/${locale}#${id}`);
      }
      await expect(drawer.getByRole("navigation", { name: dict.nav.switchLanguage })).toBeVisible();
      await expectNoHorizontalOverflow(page);

      // Escape closes it and returns focus to the toggle.
      await nav.getByRole("link").first().focus();
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toBeFocused();

      // Following a drawer link closes it too.
      await toggle.click();
      await nav.getByRole("link", { name: n.allChannels }).click();
      await expect(drawer).toBeHidden();
      await expect(page.locator("#dir")).toBeInViewport();
    });
  }
});

test.describe("no horizontal overflow", () => {
  for (const path of [
    "/zh-Hant",
    "/en",
    "/zh-Hant?audience=real-customers&region=zh-TW",
    "/zh-Hant/channels/ptt-ios",
    "/en/channels/ptt-ios",
    "/zh-Hant/channels/product-hunt",
    "/en/channels/product-hunt",
    "/en/channels/hacker-news-show-hn",
    "/zh-Hant/channels/vocus-indie-dev-tag",
  ]) {
    test(path, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("main")).toBeVisible();
      await expectNoHorizontalOverflow(page);
      if (path.split("?")[0].split("/").length === 2) {
        await waitForDirectory(page, path.startsWith("/en") ? "en" : "zh-Hant");
        await advancedToggle(page).click();
        await expectNoHorizontalOverflow(page);
      }
    });
  }
});

test.describe("Fantasy Concept C logo", () => {
  for (const locale of LOCALES) {
    test(`(${locale}) light icon in the header, dark icon in the footer`, async ({ page, request }) => {
      await page.goto(`/${locale}`);
      const header = page.getByRole("banner").locator("a.brand img");
      const footer = page.getByRole("contentinfo").locator("a.brand img");
      await expect(header).toHaveAttribute("src", "/brand/firstatlas-icon-light.svg");
      await expect(footer).toHaveAttribute("src", "/brand/firstatlas-icon-dark.svg");
      await expect(header).toBeVisible();
      await footer.scrollIntoViewIfNeeded();
      await expect(footer).toBeVisible();
      for (const img of [header, footer]) {
        expect(await img.evaluate((el: HTMLImageElement) => el.decode().then(() => el.naturalWidth))).toBeGreaterThan(0);
      }
      // Light icon: charcoal folds; dark icon: off-white folds; both with the orange ◎ dot.
      const light = await (await request.get("/brand/firstatlas-icon-light.svg")).text();
      const dark = await (await request.get("/brand/firstatlas-icon-dark.svg")).text();
      expect(light).toContain('fill="#18181b"');
      expect(dark).toContain('fill="#fafaf9"');
      for (const svg of [light, dark]) {
        expect(svg.match(/<polygon/g)).toHaveLength(3);
        expect(svg).toContain("#ea580c");
      }
    });
  }
});
