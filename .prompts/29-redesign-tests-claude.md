# TON-10 part C: tests + review screenshots for the FirstAtlas UI redesign

Repo: /workspace/first-users-directory (Next.js 15.5, bilingual zh-Hant default + en, Vitest unit tests, Playwright e2e in `tests/e2e/directory.spec.ts`, screenshot script `scripts/screenshots.ts`). Local only: do NOT deploy, push or commit.

The frontend was redesigned in commits b747483 (i18n) and ab5c3b4 (frontend). Read `git show ab5c3b4 --stat`, the requirements in `.prompts/27-redesign-frontend-codex.md`, the review `.prompts/28-redesign-frontend-review-claude.md`, and the current components/pages before writing tests. Do NOT change production source (`src/**`, data) unless you find a real bug; if you do, report it clearly (and fix only if it is small and safe).

Current state: `E2E_SKIP_BUILD=1 npm run test:e2e` gives 84 passed, 12 failed because tests assert the old UI (old <details> facet panel, multi-select audience, region inside detail header, full un-clamped card summaries). Update those tests to the new intended behavior (do not just delete coverage; keep asserting the underlying behavior in its new form).

## Add/adjust tests for the new UI
Unit tests (Vitest, `tests/unit/`): whatever pure logic can be tested (e.g. preset matching, filter param serialization for presets, product pill capping if a helper exists). Don't test implementation details.
Playwright e2e (desktop + mobile projects), covering:
- Hero: trust pill text (both locales), metrics strip text computed from data (27 個實測通路 · 10 個純真實客戶 · 9 個台灣繁中 / EN equivalent), no old 3 stat boxes.
- Quick-start chips: each of the 4 chips applies its exact preset URL (audience=real-customers&region=zh-TW; product=mobile-app; product=saas,ai-tool; pricing=free), is highlighted (aria-pressed=true), and clicking the active chip clears it (URL back to no params, aria-pressed=false).
- Sticky compact toolbar: audience segmented control (全部 clears audience; clicking a specific audience selects exactly that one), `篩選`/`Filters` button toggles the advanced panel (closed by default, aria-expanded), badge shows advanced-filter count, panel contains product/region/pricing/promo/platform options and filtering works, Escape closes.
- Active filter chips removable with ×; result count text; "清除全部篩選"/"Clear all filters" hidden with no filters and shown with filters.
- Cards: no letter-avatar squares; summary uses CSS line-clamp-2 (computed `-webkit-line-clamp` = 2); at most 3 product pills plus a `+N` pill when more; `含實戰案例`/`Case study` badge shown iff the channel has a case study with a sourceUrl (compare against data files).
- Detail page /zh-Hant/channels/ptt-ios: two-column layout on desktop (sidebar to the right of main content, sticky), sidebar has `前往這個通路` CTA with target=_blank rel noopener, quick specs (audience, promo friendliness, pricing, region, last verified + freshness badge), `複製發文避雷清單` button copies checklist text (grant clipboard permissions; assert clipboard contains channel name, URL, a promo rule and tips) and shows `已複製 ✓` in a role=status element. Promo rules / anti-removal / case study sections present with source button. Existing metadata/JSON-LD/hreflang checks still pass.
- Dark newsletter banner: #18181B background, dark logo `/brand/firstatlas-icon-dark.svg` loaded, headline text, on the directory placed after the first 6 cards (DOM order) and after the last card when fewer than 6 results; exactly one `#newsletter-signup` on directory and detail pages; header Newsletter CTA scrolls to it and focuses the email input; invalid email error and valid submit success still work.
- Footer: brand, language switch link, "我們如何驗證通路"/"How we verify channels" note, /llms.txt and /sitemap.xml links; no duplicate newsletter form in the footer.
- Mobile 390×844: on /zh-Hant the first channel card is visible above the fold (its bounding box top < 844 and a meaningful part, ideally the whole card, within the viewport; advanced filters collapsed).
- Zero horizontal overflow at 390 and 1280 on directory (zh/en, filtered) and detail pages.
Keep tests robust (no arbitrary sleeps where waits on state work).

## Screenshots
Update `scripts/screenshots.ts` to capture exactly these 5 files into `screenshots-review/` (viewport captures, not full page):
1. `01-directory-zh.png` — Desktop 1280×900 `/zh-Hant` homepage (hero + quick-start chips + sticky compact filter bar + redesigned cards)
2. `02-directory-en-filtered.png` — Desktop 1280×900 `/en?audience=real-customers&region=zh-TW`
3. `03-newsletter-banner-zh.png` — Desktop 1280×900 `/zh-Hant` scrolled so the #18181B dark newsletter banner is framed cleanly between cards
4. `04-channel-detail-zh.png` — Desktop 1280×900 `/zh-Hant/channels/ptt-ios` (left 2/3 content + right 1/3 sticky sidebar with CTA, specs, copy checklist button)
5. `05-mobile-directory-zh.png` — Mobile 390×844 `/zh-Hant` (first channel card clearly visible above the fold)
Remove the old `03-channel-detail-zh.png` and `04-mobile-directory-zh.png` files from `screenshots-review/` so only the 5 new ones remain. Wait for hydration/network idle and for images/fonts before capturing.

## Verify
Run npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build, E2E_SKIP_BUILD=1 npm run test:e2e, npm run screenshots. Look at all 5 screenshots yourself and report any visual issues. Report exact test counts. Leave uncommitted. Stop any servers you start (other old next-server processes on the machine may belong to others; don't kill processes you didn't start).
