# Pre-launch refinements, part C: tests + review screenshots

Repo: /workspace/first-users-directory (Next.js 15.5, Vitest unit tests in tests/unit, Playwright e2e in tests/e2e/directory.spec.ts and tests/e2e/redesign.spec.ts, screenshots via scripts/screenshots.ts). Local only: do NOT deploy, push or commit. Leave changes uncommitted.

Full spec: `.prompts/refine-spec.md`. Implemented in commits 5046603 (data + i18n, Claude Code) and 58c662a (frontend, Codex, reviewed by Claude Code; review notes in .prompts/34-refine-frontend-review-claude.log). Read `git show 5046603` and `git show 58c662a`, and the current components before writing tests. Do NOT change production source (src/**, data) unless you find a real bug; if you do, report it clearly and fix only if small and safe.

Known facts:
- Future Tools calibrated end_users -> mixed; real-customer count is now 9 (was 10); total 27; Taiwan/zh-Hant 9.
- zh first quick-start chip 台灣繁中通路 -> region=zh-TW (9 results). EN first chip Real customers only -> audience=real-customers (9 results).
- Filter button now labeled 進階篩選 / More filters; badge counts drawer facets only.
- Detail pages: sidebar compact newsletter form has no #newsletter-signup; the dark banner before the footer keeps id="newsletter-signup".
- Jump link 看實戰案例 ↓ shows whenever a case-study section renders.

## Task
1. Run the existing unit and e2e suites; update tests that assert old behavior (old metrics text 27 個實測通路 / 27 verified channels, 10 real-customer, old trust pill, old newsletter headline, old chip taiwanRealCustomers, old 篩選 label, card ↗, old active colors, old detail warning backgrounds, etc.). Do not delete coverage; re-express it for the new intended behavior.
2. Add coverage for all 5 groups (desktop + mobile projects where applicable):
   - New copy: newsletter banner headline zh/EN exactly as spec; trust pill zh/EN; metrics strip zh `精選 27 個有驗證規則的通路 · 9 個純真實客戶 · 9 個台灣繁中`, EN `27 curated channels · 9 real-customer · EN & zh-Hant`; no "每週 3" / "3 tested channels" text on pages or in /llms.txt.
   - Data: future-tools audience mixed (unit, from data files); realCustomers count 9; channels.json and data/channels in sync if testable.
   - Locale-specific first quick-start chip (label, URL, result count, aria-pressed), other chips unchanged.
   - Navbar: height equal (64px) in zh and en at desktop and 390; EN subtitle First-User Channel Atlas visible at desktop, subtitle hidden at 390; mobile newsletter button shows 週報 / Weekly text beside icon; desktop full text.
   - Cards: arrow is → (ArrowRight, check lucide class or svg) not ↗; one-line rule snippet with line-clamp 1 present on every card and non-empty; product tags borderless (no border / transparent) and computed background; case-study indicator borderless; bottom metadata rows aligned (same bottom y within a row, tolerance ~2px) on EN directory including a row with a 2-line title.
   - Detail: #case-study exists with scroll-mt; jump link href="#case-study" and clicking it brings the section into view; sidebar compact newsletter form below the copy checklist button; exactly one #newsletter-signup on directory and detail pages; header newsletter button scrolls and focuses the email input on detail pages too; 2–3 related cards; editorial cards white/#FAFAF9 with border-l-2 orange (rules) / emerald (tips), computed styles.
   - Active filter states computed background rgb(24, 24, 27) with white text for active quick-start chip, active audience segment, active drawer option.
   - Filter button label 進階篩選 / More filters; selecting an audience segment does not change the drawer badge; selecting a drawer facet increments it.
   - Mobile 390×844: quick-start chips in one horizontal row (same top y, container overflow-x auto/scroll), first channel card fully above the fold.
   - No horizontal overflow at 390 and 1280.
   Keep tests robust (no arbitrary sleeps).
3. Screenshots: `npm run screenshots` must produce exactly these 5 viewport captures in screenshots-review/ (update scripts/screenshots.ts if framing needs adjusting for the new UI):
   1. 01-directory-zh.png — Desktop 1280×900 /zh-Hant homepage
   2. 02-directory-en-filtered.png — Desktop 1280×900 /en filtered (choose a filter state that shows the EN first chip / active charcoal states; previously /en?audience=real-customers&region=zh-TW — keep or adjust and say which)
   3. 03-newsletter-banner-zh.png — Desktop 1280×900 /zh-Hant scrolled to the dark newsletter banner
   4. 04-channel-detail-zh.png — Desktop 1280×900 /zh-Hant/channels/ptt-ios showing sidebar incl. compact newsletter form and editorial cards
   5. 05-mobile-directory-zh.png — Mobile 390×844 /zh-Hant with first card above the fold
4. Run ALL until 100% pass: npm run import:data, npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build, E2E_SKIP_BUILD=1 npm run test:e2e, npm run screenshots. Look at all 5 screenshots yourself and report visual issues. Report exact test counts (unit passed; e2e passed/skipped/failed). Stop servers you start; don't kill processes you didn't start.
