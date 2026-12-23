# Audit stage 2 handoff (from stage 1: data / lib / i18n / SEO / middleware)

Stage 1 changed only the non-UI layer. Typecheck stays green: every old key/export still exists (deprecated where it should no longer be used). The UI is **not yet wired** to the new helpers, so until stage 2 lands, the home page still shows old fold captions, PTT iOS as the EN featured channel, and so on.

## 1. Folds (`src/lib/folded-map.ts`)

The folds are now classified by market and channel type, 9 / 9 / 9 from data:
fold 1 `localeRegion !== "global-en"`, fold 2 `global-en && platform === "directory"`, fold 3 any other `global-en`.

| Export | Signature | Use in |
|---|---|---|
| `classifyFold` | `(channel: Channel) => FoldIndex` | (internal / tests) |
| `getMapFolds` | unchanged signature, new grouping | already used |
| `getSameFoldNeighbors` | unchanged, uses the new folds | already used on the detail page |
| `getFoldLabel` | `(fold: FoldIndex, locale: Locale, count?: number) => string` | see below |

`getFoldLabel(2, "zh-Hant", 9)` returns `第 2 摺 · 全球發表目錄 · 9`. `getFoldLabel(2, "en")` returns `Fold 2 · Global Directories` (breadcrumb form).

- **`src/components/FoldedMapSvg.tsx` ~L213**: replace `hero.foldCaption(i + 1, enums.localeRegion[i ? "global-en" : "zh-TW"].label, folds[i].length)` with `getFoldLabel((i + 1) as FoldIndex, locale, folds[i].length)`. This covers both the desktop and the stacked/mobile views. Keep the count computed from `folds[i].length`.
- **`src/app/[locale]/channels/[slug]/page.tsx` ~L134**: change the crumb to `getFoldLabel(fold, locale)` (no count).
- **`src/app/[locale]/page.tsx` ~L170**: change the zoom `mapNote` arg to `getFoldLabel(fold, locale)`.
- New i18n key `foldedMap.foldNames: [string, string, string]`. You don't normally need it directly.
- `hero.mapAriaLabel` already says 「依市場與通路型態分成三摺」 / "by market and channel type".

## 2. Featured home channel (EN must not feature PTT iOS)

- `getFeaturedChannel(channels: readonly Channel[], locale: Locale): Channel | null` returns `ptt-ios` for zh-Hant and `reddit-macapps` for en. If the preferred slug is missing, it falls back deterministically to the best real-customer channel of that market.
- **`src/app/[locale]/page.tsx` L64**: replace `channels.find((c) => c.slug === "ptt-ios")` with `getFeaturedChannel(channels, locale)`. It drives `highlightSlug`, the legend marker, the zoom section and the CTA.
- Hero secondary CTA: use `h.ctaStartWith(name)` instead of `h.ctaInspectPtt` (now `@deprecated`). EN gives "Start with Reddit r/MacApps →"; zh gives 「先看 PTT iOS 板 →」. `name` = `pickLocalized(featured.name, locale)`.
- Third hero proof item: use `stats[h.proofRegionStat]` with `h.proofRegionLabel` / `h.proofRegionSub` instead of `stats.taiwan` with `proofTwLabel` / `proofTwSub` (deprecated).
  - zh: `9 個台灣／繁中 · 在第 1 摺`
  - en: `18 global channels · directories & communities`
- EN home for reddit-macapps: `Rules` / `Chips` already work with any channel. The EN key rule for r/MacApps is curated, with no CJK.

## 3. Primary hero CTA target

- Recommendation (decided): link the primary CTA to **`#dir`** (the id exists on the all-channels index section in `page.tsx`) and use `h.ctaBrowseAll(stats.total)`:
  - zh: 「瀏覽全部 27 個通路 ↓」
  - en: "Browse all 27 channels ↓"
- `h.ctaOpenMap` (`#map-canvas`) is deprecated because on desktop the map sits beside the button, so the link barely scrolls.

## 4. Breadcrumb separator

- `foldedMap.detail.crumbSeparator`: zh 「／」, en `/`.
- Detail page L133–134 hardcodes ` ／ `. Render `{" "}{t.crumbSeparator}{" "}` instead.

## 5. Filters (`src/lib/channel-filters.ts`, used by `src/components/DirectoryClient.tsx`)

- `getAvailableFacetValues(channels, selected?: Partial<ChannelFilterParams>): AvailableFacetValues` returns, per facet (`audienceType`, `platform`, `productType`, `localeRegion`, `pricing`, `promoFriendliness`), only the values used by at least one channel, in canonical order. Values in `selected` stay listed so a value from a URL can still be unticked.
  - With today's data: platform → reddit, threads, directory, forum, community, media (X, FB group, Discord, newsletter and social are hidden); localeRegion → zh-TW, global-en (`both` / 中英皆可 is hidden).
  - In DirectoryClient, render `available[key]` instead of the static `PRODUCT_TYPES` / `LOCALE_REGIONS` / … arrays in the `facets` loop. Compute it with `useMemo`: `getAvailableFacetValues(channels, filters)`. Hide a fieldset if its list is empty.
- `countAdvancedFilters(params: ChannelFilterParams): number` is the badge count for 「進階篩選」/ "More filters".
  - It counts selections in `ADVANCED_FILTER_KEYS` (`productType`, `localeRegion`, `pricing`, `promoFriendliness`, `platform`) except values exposed as quick buttons (`QUICK_FILTER_VALUES`: all audience types, plus `localeRegion: "zh-TW"`).
  - So clicking the quick 「台灣繁中 9」 button gives 0, while region=global-en picked in the drawer gives 1.
  - Replace L138 `facets.reduce(...)` with `countAdvancedFilters(filters)`. Use the same value in the aria-label.
- `threads-zh-indie-dev` now has `platform: "threads"`, so the Threads platform filter returns 1 channel. It stays in fold 1.

## 6. Language cookie (root `/` redirect)

- `src/middleware.ts` (matcher `["/"]` only) decides `/` → 307 to `/zh-Hant` or `/en`, with `Vary: Accept-Language, Cookie` and `Cache-Control: private, no-store`.
  - Decision order: cookie `fa_locale` → Accept-Language → `cf-ipcountry` / `x-vercel-ip-country` TW/HK/MO → en.
  - Languages excluded with q=0 (`zh…;q=0`, `en…;q=0`, `*;q=0`) stay excluded in the country/default fallbacks: if the fallback candidate is excluded the other locale is used; if both are excluded the result is `/en`. E.g. `ja, zh;q=0` + TW → `/en`; `fr, en;q=0` → `/zh-Hant`.
  - Entries with a malformed q (not an RFC 9110 qvalue: non-numeric, negative, >1, >3 decimals) are discarded entirely.
  - Because Next compiles `matcher: ["/"]` to also hit `/index`, `/index.json` and `/_next/data/<build>/index.json`, the middleware passes through anything whose pathname isn't exactly `/`, plus data requests (`nextUrl.buildId` set or an `x-nextjs-data` header).
  - The logic lives in `src/lib/locale-redirect.ts` (new export `parseAcceptLanguageEntries`, `excludedLocales`). Unit tests: `tests/unit/audit-stage1.test.ts`, `tests/unit/middleware.test.ts`.
- **Stage 2 must persist the manual choice.** In `src/components/SiteHeader.tsx` `LanguageLinks`, add to each `<Link>`:
  ```tsx
  onClick={() => { document.cookie = localeCookieString(lang); }}
  ```
  `localeCookieString` is exported from `@/lib/locale-redirect` and is client-safe. It produces exactly:
  `fa_locale=zh-Hant; path=/; max-age=31536000; SameSite=Lax` (or `fa_locale=en; …`).
  `LanguageLinks` is shared by the header, drawer and footer, so one change covers all of them. No other client JS is needed.

## 7. Copy already fixed in i18n (no UI change needed)

- EN h1: `titleLine1` is now `"Where on the map "` (trailing space, so DOM text reads "map are"). If you restructure the h1, keep a space or `{" "}` before `<br />`.
- Promo-friendliness explanation (how-to-read card 02) now uses the real labels: 宣傳友善、有條件允許、嚴格禁止廣告 / Promo-friendly, Conditional, Strict.
- Verification wording is unified ("checked against official rules and help pages", no "manual" or "automated" claims) in: trust pill, verify body, `statVerifiedSub`, footer `howWeVerify.body`, and llms.txt.
- SEO / site descriptions and llms.txt no longer claim FB groups, Discord, X or newsletters.
- `x-default` hreflang now points to `/en`.
- EN key-rule lines and EN data have no CJK. PTT board tags are described in plain English, not romanized (e.g. "Promo-category posts on Mondays only", "the commercial bulletin", "the monthly info-sharing threads", "a software post"). The literal ASCII tag `[iAPP]` is kept.

## 8. Tests stage 3 should know about

- E2E `tests/e2e/directory.spec.ts:45` (`/ redirects to /zh-Hant`) will fail, because Playwright's default Accept-Language is English, so `/` now goes to `/en`. Rewrite it to cover the cookie, Accept-Language and country cases.
- The x-default E2E expectations were already updated to `/en`.
- Any E2E that asserts EN home featuring PTT iOS, the old fold captions 「全球／英文」, or the advanced badge = 1 after the quick region filter will need updating once stage 2 lands.
