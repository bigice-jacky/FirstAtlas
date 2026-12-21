You are implementing Phase 3 (Vitest Unit Tests, Playwright E2E Tests, and Screenshot Script) for /workspace/first-users-directory.

Note: On this Linux box, `/usr/bin/google-chrome` is installed (there is no `~/.cache/ms-playwright` chromium download). Configure Playwright to use `executablePath: process.env.PLAYWRIGHT_CHROME_PATH || "/usr/bin/google-chrome"` (falling back gracefully if absent) so `npm run test:e2e` and `npm run screenshots` work reliably without downloading browsers.

Implement:

1. **Vitest Unit Tests (`tests/unit/`)**:
   - `tests/unit/schema.test.ts`:
     - Validates all 27 real files in `data/channels/*.json` pass `ChannelSchema` and have `sampleData: false`.
     - Rejects invalid calendar date (`2026-02-31`), `javascript:` URL, invalid slug, duplicate tags/productTypes, unknown fields, and `antiRemovalTips` with neither `guidance` nor `dos`/`donts`.
   - `tests/unit/channel-filters.test.ts`:
     - Tests `parseFilterParams` & `serializeFilterParams` round-trip idempotency (including double spaces in `q`, repeated params, comma-separated params, unknown values ignored).
     - Tests OR within a facet, AND across facets, `both` region matching `zh-TW` and `global-en`, and bilingual case-insensitive keyword search.
   - `tests/unit/i18n.test.ts`:
     - Tests `isValidLocale`, `pickLocalized`, `pickLocalizedList`, `formatVerifiedDate`, and verifies every enum value (including `content-creator`, `community`, `media`, `social`) has non-empty labels in both `zh-Hant` and `en`.
   - `tests/unit/seo.test.ts`:
     - Tests `getSiteUrl` (fallback when unset, accepts valid origin, rejects credentials/query/hash/path), `buildAlternates` (`zh-Hant`, `en`, `x-default`), `safeJsonLd` XSS escaping, `buildDirectoryJsonLd`, `buildChannelJsonLd`, and `generateLlmsTxt` (includes all 27 channels & URLs).
   - `tests/unit/newsletter.test.ts`:
     - Tests `LocalJsonNewsletterProvider` in an isolated `os.tmpdir()` directory: new subscribe, duplicate subscribe, email trim+lowercase normalization, fail-closed on corrupt JSON.
     - Tests `POST /api/newsletter/subscribe` handler directly: 201 new, 200 duplicate, 400 invalid email, 400 malformed JSON, 415 missing/wrong Content-Type (`application/jsonp`, `text/plain; x=application/json`), 413 body > 4 KB. Always cleans up temp files in `afterEach`.

2. **Playwright Config (`playwright.config.ts`) & E2E Tests (`tests/e2e/directory.spec.ts`)**:
   - Configure `playwright.config.ts` with `webServer` running `npx next start -H 127.0.0.1 -p 3210` (assuming `npm run build` was run, or build if needed) with `NEWSLETTER_STORAGE_PATH` set to a temp file inside `os.tmpdir()` (so repo `data/subscribers.local.json` is never modified).
   - Two projects: `desktop-chrome` (1280x800) and `mobile-chrome` (390x844, mobile viewport).
   - Test all required user journeys:
     - `/` redirects to `/zh-Hant` and renders `<html lang="zh-Hant">` with 27 real channels and NO sample-data banner.
     - Multi-facet filtering (e.g. `real-customers` + `zh-TW` + keyword search including double spaces) updates URL and count accurately; reset restores all 27 channels.
     - Language switcher on directory preserves active query params (`/zh-Hant?...` <-> `/en?...`); language switcher on channel detail (`/zh-Hant/channels/ptt-ios` <-> `/en/channels/ptt-ios`) stays on the exact same channel.
     - Channel detail page renders all required fields (name, external link with `target="_blank" rel="noopener noreferrer"`, badges, target audience, product types, promo rules, anti-removal tips, case study without example badge, last verified date, related channels), valid parseable `<script type="application/ld+json">`, canonical link, and `hreflang` links (`zh-Hant`, `en`, `x-default`).
     - `/sitemap.xml`, `/robots.txt`, and `/llms.txt` return HTTP 200 with expected content referencing the real channels.
     - Newsletter form: rejects invalid email with localized `role="alert"` error; accepts valid unique email (201 + success message); submitting same email again shows already-subscribed state (200).

3. **Screenshot Script (`scripts/screenshots.ts`)**:
   - Captures 4 clean, high-resolution screenshots into `screenshots-review/` (creating the directory if needed):
     1. `screenshots-review/01-directory-zh.png` — Desktop (1280x900) `/zh-Hant` directory page
     2. `screenshots-review/02-directory-en-filtered.png` — Desktop (1280x900) `/en?audience=real-customers&region=zh-TW` filtered directory page
     3. `screenshots-review/03-channel-detail-zh.png` — Desktop (1280x900) `/zh-Hant/channels/ptt-ios` channel detail page
     4. `screenshots-review/04-mobile-directory-zh.png` — Mobile (390x844) `/zh-Hant` directory page
   - Starts its own temporary `next start -H 127.0.0.1 -p 3215` server if `BASE_URL` env var is not set, waits for it to be ready, captures the 4 screenshots (waiting for network idle / fonts), and cleanly terminates the server in `finally`.

After implementing, run:
- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`
- `npm run test:e2e`
- `npm run screenshots`
Fix any failures until all pass 100%. Do NOT commit to git.