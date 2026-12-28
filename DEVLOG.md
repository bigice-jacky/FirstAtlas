# DEVLOG — First-Users Distribution Directory MVP

Development workflow followed ice big's standing CLI split:
- **Backend / Data / i18n / SEO & AEO / Newsletter API**: Written by **Claude Code**, reviewed by **Codex**, fixed by **Claude Code**.
- **Frontend / UI / Filter UX / Detail Page / Newsletter Form**: Written by **Codex**, reviewed by **Claude Code**, fixed by **Codex**.
- **Tests (Vitest + Playwright E2E) & Screenshot Script**: Written by **Claude Code**, reviewed by **Codex**, fixed by **Claude Code**.

---

## Phase 0 — Project Scaffold
- **Commit**: `1eddd16`
- **Stack**: Next.js 15.5.29 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Zod 4, Vitest 5, Playwright 1.66, tsx.

## Phase 1 — Backend, Schema, 27 Real Channels Import, i18n, SEO/AEO, Newsletter API
- **Author**: Claude Code (`.prompts/01-backend-claude.md`, `.prompts/01b-import-real-data-claude.md`)
- **Reviewer**: Codex (`.prompts/02-backend-review-codex.md`)
- **Fix Author**: Claude Code (`.prompts/03-backend-fixes-claude.md`)
- **Commits**: `b2ecbd8`, `(real data import)`, `6c4033a`
- **What was built**:
  - Strict Zod schema (`src/lib/schema.ts`) + Draft 2020-12 JSON Schema (`data/channels.schema.json`).
  - Idempotent batch importer (`scripts/import-channels.ts`, `npm run import:data`) converting `channels.json` (27 real verified channels: 18 global EN + 9 zh-Hant/TW) into `data/channels/<slug>.json` with `sampleData: false` and `isExample: false`, extending enums cleanly with `content-creator`, `community`, `media`, `social`.
  - Data validator (`scripts/validate-data.ts`, `npm run validate:data`) and `data/README.md`.
  - Bilingual i18n (`zh-Hant` default + `en`), pure client-safe filter engine (`src/lib/channel-filters.ts`), SEO/AEO helpers (`src/lib/seo.ts`: canonical, hreflang, JSON-LD with XSS escaping, `/sitemap.xml`, `/robots.txt`, `/llms.txt`).
  - Pluggable `NewsletterProvider` interface (`src/lib/newsletter.ts`) with local JSON fallback + `POST /api/newsletter/subscribe`.
- **Key Codex Review Findings Caught & Fixed**:
  1. **Empty import wipe risk (H1)**: Added `.min(1)` on `channels` in `import-channels.ts` so an empty export can never delete existing channel files.
  2. **Unsafe `CHANNELS_DIR` pruning (H2)**: Guarded against blank paths, repo root, parent dirs, and filesystem root; restricted cleanup to regular `*.json` files inside the verified directory + temp-file cleanup in `try/finally` (M4).
  3. **Late 4 KB body cap (H3)**: Enforced early `Content-Length` check (413 / 400 on malformed) and streaming chunk-by-chunk 4096-byte cap before buffering.
  4. **Loose `Content-Type` check (M1)**: Required exact `application/json` media type (rejecting missing header, `application/jsonp`, etc. with 415).
  5. **Silent overwrite on corrupt newsletter store (M3)**: Validated store with Zod and fail-closed on corruption instead of resetting to empty list.
  6. **`NEXT_PUBLIC_SITE_URL` & social metadata inheritance (M6, M7)**: Validated origin strictly and built complete per-page OpenGraph + Twitter metadata objects.

## Phase 2 — Frontend UI & UX
- **Author**: Codex (`.prompts/04-frontend-codex.md`)
- **Reviewer**: Claude Code (`.prompts/05-frontend-review-claude.md`)
- **Fix Author**: Codex (`.prompts/06-frontend-fixes-codex.md`)
- **Commits**: `(frontend)`, `98d102b`
- **What was built**:
  - Sticky `SiteHeader` with route- and query-preserving `繁中 / EN` switcher and smooth-scroll Newsletter CTA.
  - `DirectoryClient` with keyword search, prominent audience pills (`real-customers` / `mixed` / `builders`), 5 multi-select facet dropdowns, removable active filter chips, URL query sync, and empty state.
  - Channel detail page (`/[locale]/channels/[slug]`) with external link, semantic badges, target audience, product types, promo rules, anti-removal tips, real case studies, verified date + freshness indicator, and related channels.
  - Accessible `NewsletterForm` and `SiteFooter` with `/llms.txt` and `/sitemap.xml` links.
  - Conditional sample-data notice (hidden when all channels have `sampleData: false`) and conditional example badge on case studies (hidden when `isExample: false`).
- **Key Claude Code Review Findings Caught & Fixed**:
  1. **Build-time frozen freshness badge (H1)**: Moved 90-day freshness calculation into a client `FreshnessBadge` component computed in `useEffect` (zero SSR hydration mismatch).
  2. **Keystroke RSC round-trips & double-space input reset (H2, M1)**: Normalized whitespace identically in `serializeFilterParams`, switched URL updates to `window.history.replaceState` with 250ms debounce for `q` and immediate updates for facet toggles, keeping local state authoritative while typing.
  3. **Missing SSR language switcher & filter layout shift (M2, M3)**: Added `usePathname()` SSR fallback for the language switcher and a static filter bar placeholder in the directory `<Suspense>` fallback.
  4. **Newsletter form duplicate IDs & live-region role switching (M4, M5)**: Switched to `useId()`, fixed `role="status"` + separate conditional `role="alert"`, and converted header CTA to `<a href="#newsletter-signup">`.
  5. **Word-breaking & accessibility polish (M6, L1–L6)**: Changed `body` to `overflow-wrap: break-word`, added `role="group"` and localized `aria-label` on filter chips, facet selected counts, Safari disclosure marker hide, and `headingLevel="h3"` for Related channels.

## Phase 3 — Unit Tests, Playwright E2E, Favicon & Review Screenshots
- **Author**: Claude Code (`.prompts/07-tests-claude.md`)
- **Reviewer**: Codex (`.prompts/08-tests-review-codex.md`)
- **Fix Author**: Claude Code (`.prompts/09-tests-fixes-claude.md`)
- **What was built**:
  - 210 Vitest unit tests across 5 files (`schema`, `channel-filters`, `i18n`, `seo`, `newsletter`).
  - 40 Playwright E2E tests (20 desktop 1280×800 + 20 mobile 390×844) covering redirect, multi-facet filtering, query/slug-preserving language switching, channel detail fields & JSON-LD/canonical/hreflang, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, 404s, and newsletter validation/subscription.
  - `scripts/screenshots.ts` capturing 4 review screenshots into `screenshots-review/`.
  - Added `src/app/icon.svg` so `/favicon.ico` requests no longer trigger `[locale]` 404 logs.
- **Key Codex Review Findings Caught & Fixed**:
  1. **Stale build in E2E (H1)**: Chained `npm run build && npx next start` by default (only skipped with explicit `E2E_SKIP_BUILD=1`).
  2. **Unsafe E2E teardown path (H2)**: Restricted teardown strictly to the per-run `mkdtempSync` directory owned by the current PID.
  3. **Screenshot server port collision & signal cleanup (M1, M2)**: Switched to a free ephemeral port, required HTTP 200 readiness with timeout, disabled Playwright's premature signal exit, and routed SIGINT/SIGTERM through awaited cleanup.
  4. **Independent E2E assertions & expanded coverage (M3–M6)**: Added independent card assertions, hydrated switcher waits, POST request monitoring on invalid email, card-to-detail click flow, empty-state reset, 404 checks, directory JSON-LD checks, and boundary unit tests for `Content-Length` and schema whitespace/duplicates.

## Final Verification Results
- `npm run validate:data`: **PASS** (27/27 real channel JSON files valid, 27 unique slugs)
- `npm run typecheck`: **PASS**
- `npm run lint`: **PASS**
- `npm test`: **PASS** (210/210 unit tests across 5 files)
- `npm run build`: **PASS** (static generation clean, including `/icon.svg`)
- `E2E_SKIP_BUILD=1 npm run test:e2e`: **PASS** (40/40 Playwright E2E tests across desktop & mobile)
- `npm run screenshots`: **PASS** (4 PNGs captured and visually inspected)

## Phase 4 — Rebrand to FirstAtlas & UI Polish (2026-12-22)
- **Backend / i18n / SEO / docs**: Claude Code (`.prompts/10-rebrand-backend-claude.md`), reviewed by Codex (`.prompts/11-rebrand-backend-review-codex.md`), fixes by Claude Code (`.prompts/12-rebrand-backend-fixes-claude.md`) → commit `024f537`.
  - Added `site.brand` ("FirstAtlas") and `site.brandSubtitle` (zh-Hant "首批用戶通路圖鑑"; en "Distribution Channels for Indie Developers"). Updated site titles, shortTitle, copyright, directory titles, JSON-LD Organization name, `/llms.txt` heading (`# FirstAtlas (首批用戶通路圖鑑)`), `icon.svg` title, `DEFAULT_SITE_URL` → `https://firstatlas.example.com`, and `data/channels.schema.json` `$id`/description.
  - Codex findings fixed: shortened long EN/zh homepage SEO titles; title template now appends only ` | FirstAtlas`; de-duplicated `/llms.txt` heading.
- **Frontend**: Codex (`.prompts/13-frontend-codex.md`), reviewed by Claude Code (`.prompts/14-frontend-review-claude.md`), fixes by Codex (`.prompts/15-frontend-fixes-codex.md`) → commit `b5868d5`.
  - Header/footer logo text now `FirstAtlas` from the dictionary; zh-Hant header shows subtitle "首批用戶通路圖鑑" under the logo.
  - Card summaries: there was no JS truncation; the "[..." on EN PTT EZsoft came from the `line-clamp-3` CSS ellipsis landing after "[". Codex first moved to `line-clamp-4`, but review found other EN cards still clipped by ~1 word, so the clamp was removed entirely: summaries render in full, and grid rows stay equal height. Verified 324/324 summary renders (27 channels × 2 locales × 6 widths) are not clipped.
  - "清除全部篩選" / "Clear all filters" now renders only when `hasActiveFilters(filters)` is true.
- **Tests**: Claude Code (`.prompts/16-tests-claude.md`), reviewed by Codex (`.prompts/17-tests-review-codex.md`), fixes by Claude Code (`.prompts/18-tests-fixes-claude.md`).
  - Added brand assertions (titles, header/footer visibility, JSON-LD, `/llms.txt`, no legacy brand), clear-all visibility lifecycle (incl. direct filtered URLs and reset before debounce), and full/unclipped card summary checks.
- **Verification**: validate:data 27/27, typecheck, lint, build PASS; unit 223/223; Playwright e2e 66/66 (desktop + mobile).
- **Not done**: no deployment (per instruction).

## 2026-12-22 — Official FirstAtlas folded-map logo (local only, not deployed)

Approved assets from `/workspace/firstatlas-logo/final/` (Concept C「圖鑑摺頁」) integrated, replacing the lucide `Layers` icon and old layers favicon.

- **Metadata / icons / manifest / JSON-LD**: Claude Code (`.prompts/19-logo-meta-claude.md`), reviewed by Codex (`.prompts/20-logo-meta-review-codex.md`).
  - `src/app/icon.svg` replaced with `favicon.svg`; added `src/app/apple-icon.png` (180×180).
  - `public/icons/`: `favicon-32x32.png`, `icon-192.png`, `icon-512.png`. `public/brand/`: `firstatlas-icon-light.svg`, `firstatlas-icon-dark.svg`, `firstatlas-avatar-light.png`. All byte-identical to the source package.
  - New `src/app/manifest.ts` → `/manifest.webmanifest` (FirstAtlas, theme `#ea580c`, background `#fafaf9`, 192/512 icons).
  - `[locale]/layout.tsx` unchanged: Next file conventions emit exactly one svg icon, one apple-touch-icon and one manifest link per page.
  - JSON-LD Organization (`orgNode`) now has `logo` = `${getSiteUrl()}/brand/firstatlas-avatar-light.png`.
  - Codex review: one low test gap fixed (head-link checks now require exact origin/path and exactly three icon links).
- **Frontend**: Codex (`.prompts/21-logo-frontend-codex.md`), reviewed by Claude Code (`.prompts/22-logo-frontend-review-claude.md`).
  - Header brand link uses `/brand/firstatlas-icon-light.svg` at 28px (mobile) / 32px (sm+); footer brand `<strong>` had no icon before and now gets the same mark at 20px. Both decorative (`alt=""`, `aria-hidden="true"`), with width/height attributes added in review.
- **Tests**: Claude Code (`.prompts/23-logo-tests-claude.md`), reviewed by Codex (`.prompts/24-logo-tests-review-codex.md`).
  - E2E: asset endpoints 200 + content-type, manifest JSON, head icon links, header/footer logo decoded (`naturalWidth > 0`), square, sized, no inline svg fallback, no horizontal overflow. Codex review tightened size bounds on both axes, awaited `decode()`, and scoped selectors to brand text.
- **Verification**: validate:data 27/27, typecheck, lint, build PASS; unit 228/228; Playwright e2e 96/96 (desktop + mobile). Screenshots regenerated; desktop and 390px header and footer inspected visually.
- **Not done**: no deployment. Viewport `themeColor` stays `#ffffff` (unchanged).

## 2026-12-22 — Frontend UI redesign to public-product quality (local only, not deployed)

Six-point redesign brief (hero, slim sticky filters, cards, 2-column detail, dark newsletter banner + footer, polish). Brand palette and official folded-map logo kept.

- **i18n**: Claude Code (`.prompts/25-redesign-i18n-claude.md`), reviewed by Codex (`.prompts/26-redesign-i18n-review-codex.md`, fixed unsupported manual-verification claims in the footer note and EN result-count plural) → commit `b747483`. Added hero trust pill/metrics/quick-start chips, filter toolbar, card, detail quick-specs/copy-checklist, newsletter banner and footer strings in both locales.
- **Frontend**: Codex (`.prompts/27-redesign-frontend-codex.md`), reviewed by Claude Code (`.prompts/28-redesign-frontend-review-claude.md`, 7 small fixes: active chip tint, Escape focus jump, loading-placeholder heights, drawer id, empty checklist heading, detail spacing, card footer alignment) → commit `ab5c3b4`.
  - Hero: trust pill, dynamic metrics strip (27 / 10 / 9), 4 quick-start preset chips (toggle, URL-synced). Old stat boxes removed.
  - Sticky compact toolbar: search + single-select audience segments + `篩選` button with advanced-filter count; collapsible advanced panel (closed by default). Clear-all only when filters are active.
  - Cards: letter avatars replaced by warm-stone platform icon tiles; `line-clamp-2` summaries; audience + promo badges; max 3 product pills + `+N`; footer with pricing, verified date and `含實戰案例` / `Case study` badge.
  - Detail: left 2/3 content + right 1/3 sticky sidebar (visit CTA, quick specs with freshness badge, copy anti-ban checklist button); amber rules card, emerald tips card, editorial case-study cards with source button.
  - Dark `#18181B` newsletter banner inline after the first 6 cards (after the last card when fewer), and above the footer on detail pages; exactly one `#newsletter-signup` per page. `NewsletterForm` gained `variant="dark"`. Footer: brand, tagline, language link, "how we verify" note, llms.txt/sitemap links.
  - Decision: when a filter yields 0 results the banner still renders after the empty state, so every page keeps one `#newsletter-signup` target for the header CTA.
- **Tests & screenshots**: Claude Code (`.prompts/29-redesign-tests-claude.md`), reviewed by Codex (`.prompts/30-redesign-tests-review-codex.md`, tightened clamp/visibility checks, replaced timing sleeps, badge-count test now exercises real controls, screenshot cleanup limited to superseded files).
- **Verification**: validate:data 27/27, typecheck, lint, build PASS; unit 269/269; Playwright e2e 177 passed, 3 skipped (mobile-only first-fold checks skipped on desktop), 0 failed. 5 review screenshots regenerated and inspected; at 390×844 the first card is fully above the fold.
- **Known minor**: EN card title "PTT EZsoft (small software) board" wraps to two lines, so its summary/badges sit lower than neighbours in the same row (footers still align). Not deployed.

## 2026-12-22 — Pre-launch refinements, 5 groups (local only, not deployed)

Cross-bot review spec approved by ice big (copy/trust, EN navbar, cards, detail retention + mobile first fold, visual polish + filter count).

- **Data + i18n**: Claude Code (`.prompts/31-refine-data-i18n-claude.md`), reviewed by Codex (`.prompts/32-refine-data-i18n-review-codex.md`, approved; optional 版規/板規 consistency nit not applied since the site mostly uses 版規) → `5046603`.
  - `future-tools` audience `end_users` → `mixed` ("General users and AI enthusiasts"). `theresanaiforthat` kept `end_users` (own text: "mostly end users" searching by task). Real-customer count 10 → 9. `channels.json` is git-excluded; `data/channels/future-tools.json` regenerated and in sync.
  - Newsletter headline → `每週 1 個通路規則深拆＋不踩雷發文範本` / `1 channel rule deep-dive + anti-ban post template every week`; honest trust pill; curated metrics strip (EN global view); locale-specific first chip labels; EN navbar subtitle `First-User Channel Atlas`; mobile `週報`/`Weekly`; keys for card rule, case-study jump, compact sidebar newsletter, `進階篩選`/`More filters`.
- **Frontend**: Codex (`.prompts/33-refine-frontend-codex.md`), reviewed by Claude Code (`.prompts/34-refine-frontend-review-claude.md`, removed card link `aria-label` that hid card contents from screen readers) → `58c662a`.
  - Fixed `h-16` navbar, EN subtitle, `gap-2.5`, subtitle hidden < sm, mobile newsletter label.
  - Locale-specific first chip (zh `region=zh-TW`, EN `audience=real-customers`); mobile single-row horizontal-scroll chips; tighter mobile hero.
  - Cards: → in-site arrow, one-line key-rule snippet, borderless product tags, borderless orange case-study marker, aligned bottoms.
  - Detail: sidebar compact newsletter form (no `#newsletter-signup`; banner keeps the single id), `看實戰案例 ↓` → `#case-study`, 3 related cards, editorial `border-l-2` rules/tips cards.
  - All active filter states `#18181B`; zh hero dot aligned; filter button `進階篩選`/`More filters` counting drawer facets only.
- **Tests & screenshots**: Claude Code (`.prompts/35`, fixes `.prompts/37`), reviewed by Codex (`.prompts/36`, medium: rule-snippet test could pass with hidden/wrong text → fixed and mutation-checked).
  - Verification: import 27 unchanged, validate 27/27, typecheck, lint, build PASS; unit 280/280; Playwright e2e 260 passed, 6 skipped (viewport-specific), 0 failed.
  - Screenshot 02 now `/en?audience=real-customers`; 04 reframed to show title + jump link + rules card + full sidebar form.
- **Open decisions**: detail "看實戰案例 ↓" appears on every channel because every channel has a case-study entry (17 are "no verifiable case study" notes), while the card marker only shows for the 10 with a source link. Mobile chip row has no scroll affordance beyond the cut-off chip. Not deployed.

## Phase 7 — Plan B "摺頁地圖" (Folded Map) Frontend Rebuild (2026-12-22)
- **Direction**: Approved by ice big (Plan B template at `/workspace/firstatlas-plan-b/`). Local only — not deployed.
- **Stage 1 (i18n & folded-map helpers)**: Written by **Claude Code**, reviewed by **Codex**, fixed by **Claude Code** — commit `4e84469`.
  - Added `src/lib/folded-map.ts` (dynamic fold partitioning 9 TW / 18 Global EN, dynamic stats, same-fold neighbors, curated one-line key rules, prototype-safe `Map` lookups) and full zh-Hant + EN `foldedMap` copy in `src/lib/i18n.ts`.
- **Stage 2 (Plan B Frontend UI)**: Written by **Codex**, reviewed by **Claude Code**, fixed by **Codex** — commit `696198b`.
  - Rebuilt home, detail, navbar, orange newsletter banner, dark footer, interactive 3-fold SVG map (`FoldedMapSvg.tsx`), and brutalist thick-black-border / offset-shadow design system with normal sans-serif typography for all numbers (no pixel font). Kept Fantasy Concept C logo (`firstatlas-icon-light.svg` / `firstatlas-icon-dark.svg` / `icon.svg`), URL-synced search & filters, locale switching, newsletter API, and SEO/hreflang/sitemap/llms.txt.
- **Stage 3 (Tests, Screenshots & Semantic SVG Hooks)**: Written by **Claude Code**, reviewed by **Codex**, fixed by **Claude Code**.
  - Added `tests/unit/folded-map.test.ts` (35 unit tests), updated `tests/e2e/directory.spec.ts`, replaced pre-Plan-B specs with `tests/e2e/plan-b.spec.ts` (including all-27-channel detail sweep & keyboard traversal), and captured 7 review screenshots in `screenshots-plan-b/`.
- **Verification**: `validate:data` 27/27, `typecheck`, `lint`, `build` pass; Vitest **315/315** pass; Playwright E2E **190/190** pass (0 failed, 0 flaky); zero horizontal overflow at 390px and 1440px.

## 2026-12-23 — Audit fixes, 3 stages (local only, not deployed, not committed)

Audit spec: folds by market + channel type, root `/` locale redirect, Threads platform, hidden empty facets, EN featured channel, EN CJK hygiene, copy consistency.

- **Stage 1 (data / lib / i18n / SEO / middleware)**: written by **Claude Code**, reviewed by **Codex** → `74be60f`.
  - Folds: fold 1 台灣／繁中 (9), fold 2 全球發表目錄 / Global Directories (9), fold 3 全球討論社群 / Global Communities (9), via `classifyFold` and `getFoldLabel`.
  - `src/middleware.ts` + `src/lib/locale-redirect.ts`: `/` → 307 to `/zh-Hant` or `/en`, decided by cookie `fa_locale` → Accept-Language → `cf-ipcountry` / `x-vercel-ip-country` TW/HK/MO → en. Sends `Vary: Accept-Language, Cookie` and `Cache-Control: private, no-store`. x-default → `/en`.
  - Also: Threads platform, `getAvailableFacetValues`, `countAdvancedFilters`, `getFeaturedChannel`, plus EN copy and SEO / llms.txt cleanup.
- **Stage 2 (frontend wiring)**: written by **Codex**, reviewed by **Claude Code** → `eec4af5`.
  - New fold captions and breadcrumbs (EN uses `/`); EN home features Reddit r/MacApps; hero primary CTA → `#dir`; data-driven filter options; language links write `fa_locale`.
- **Stage 3 (tests, verification, screenshots, redirect evidence)**: written by **Claude Code** (`.prompts/47-audit-tests-claude.md`). Reviewed by **Codex** (`.prompts/48-audit-tests-review-codex.log`). Fixes by **Claude Code** (`.prompts/49-audit-tests-fixes-claude.md`).
  - Unit:
    - `middleware.test.ts` has a 16-case decision matrix (cookie / Accept-Language / country / none / invalid cookie), keeps the query string, and passes detail paths through.
    - `folded-map.test.ts` adds `classifyFold` and fold 3 neighbors.
  - E2E: new `tests/e2e/audit-fix.spec.ts`.
    - Request-level `/` redirects with `maxRedirects: 0` (status, Location, Vary, Cache-Control).
    - `/zh-Hant`, `/en` and detail pages are never redirected; x-default checked in the HTML.
    - `fa_locale` cookie set by the language switch and honored by `/`, tested under both zh-TW and en-US browser locales.
    - Threads filter, hidden empty options (and a URL-only `?platform=discord` that can still be unticked), advanced badge after the quick region filter.
    - EN featured channel, no CJK on the EN home + all 27 EN detail pages, hero CTA → `#dir`, EN h1 "map are".
  - Updated `plan-b.spec.ts`:
    - Fold membership, captions and ◎ per locale; proof stat 3 per locale.
    - CTAs and zoom follow the featured channel. CTA order, href and accessible name are checked in both locales.
    - Advanced options are pinned literally and cross-checked against the raw `data/channels/*.json` in canonical enum order, not taken from `getAvailableFacetValues`. The detail breadcrumb uses `getFoldLabel` and the locale separator; new reddit-macapps (fold 3) detail case.
  - `directory.spec.ts`: the `/` test now runs as a zh-TW browser. Chromium ignores `setExtraHTTPHeaders` Accept-Language on navigations, so `test.use({ locale })` is used instead.
- **Verification**:
  - import 27 unchanged; validate 27/27; typecheck and lint pass; build passes.
  - Vitest **354/354**.
  - Playwright **240 passed, 24 skipped, 0 failed**. The 24 skipped are request-level / server-text checks that run on desktop only by design. Before stage 3: 166 passed, 24 failed.
- **Artifacts**: `screenshots-audit-fix/01-05*.png` (inspected), `screenshots-audit-fix/redirect-results.txt` (curl evidence, 13 `/` cases + 12 no-redirect checks + x-default).
- **Codex review fixes**:
  - (Medium) Facet expectations are now independent of the app helper. They use the pinned lists plus the disk cross-check. `audit-stage1.test.ts` also pins `productType`, `pricing` and `promoFriendliness`; `platform` and `localeRegion` were already pinned.
  - (Low) New request-level case `en;q=0.5, zh-HK;q=0.8` → 307 `/zh-Hant`. It runs on desktop and is skipped on mobile, which gives +1 passed and +1 skipped.
  - (Low) Hero CTAs keep the order and href checks and add `toHaveAccessibleName` plus a role/name lookup for both links in both locales.
- **Open items**:
  - Under `next start`, the redirect `Location` is absolute with host `localhost:<port>`, whatever the Host header. A relative Location is rejected by Next's middleware adapter (500 `Invalid URL`), so it was reverted. Fine on Vercel; a self-hosted deploy behind a proxy needs a host-aware fix.
  - Copy nit: EN r/MacApps rules 2–4 start lowercase.

## 2026-12-24 — First-visit guidance (local only, not deployed, not pushed)

- Homepage hero: compact "第一次來，照這三步" / "First time here? Follow these 3 steps" box between the lead and the two CTAs, plus a one-line hint under the CTAs explaining both buttons (uses the locale's featured channel name).
- Channel detail hero: "看完這一頁，接下來" / "After this page, next steps" with jumps to `#promo-rules` → `#posting-tips` → `#checklist`, then the channel's existing outbound link. Added those three ids; no section removed or moved.
- Copy in `src/lib/i18n.ts` (`foldedMap.firstVisit`, `foldedMap.detail.nextSteps*`); styles appended to `globals.css`, reusing existing borders, palette and shadows.
- Verification: typecheck, lint pass; Vitest 354/354; Playwright 240 passed, 24 skipped; no horizontal overflow at 390px. Screenshots in `/workspace/firstatlas-guidance/screenshots/`.

## 2026-12-24 — Channel pages: say plainly what to do (all 27, local only, not deployed, not pushed)

- Shared channel template: the existing guide box now sits above the buttons and is titled "這一頁不會幫你發文" / "This page won't post for you", with one sentence saying the site only helps you prepare and you post on the channel yourself.
- Steps: 1 rules → 2 posting tips (only if the channel has tips) → 3 checklist → last step "按下面的「前往這個通路」" (text, not a second outbound link).
- The orange "前往這個通路" button now comes after the guide and carries the same last-step number. "回到地圖" changed from a ghost button to a plain text link so it no longer competes.
- No section removed; rules, tips, cases and checklist unchanged. Homepage first-visit box unchanged.
- Verification: typecheck, lint pass; Vitest 354/354; Playwright 240 passed, 24 skipped; all 54 channel pages (27 × 2 locales) checked for guide order, single guide, numbered button. Screenshots in `/workspace/firstatlas-guidance/screenshots-all/`.

## 2026-12-28 — First-time founder usability fixes

- Directory: active filter chips now have a visible heading, per-chip remove labels, and Clear all; quick-filter counts update from the other active filters (search, Taiwan, audience, advanced).
- PTT iOS: promo rules and tips now separate `[iAPP]` app intros from `[廣宣]` commercial / tutorial posts (Monday, one post, otherwise returned + 30-day ban) and keep referral/invite codes in the sticky thread, using only board rules v7.0 already in the data.
- Threads Taiwan: added search / reply / build-in-public posting angles. `caseStudies` still say no verifiable case was found.
- Channel pages: the sidebar checklist is now concise pre-post to-dos, and every channel has a labeled example title and post template. The visit button no longer repeats the guide's last step number.
- English hero stats keep spaces so extracted text reads `27 channels one plot, one rulebook`.
- Folded-map wording (`摺頁` / `地塊` / plot) is unchanged.
