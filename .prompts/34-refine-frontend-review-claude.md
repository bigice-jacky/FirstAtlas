# Review (and fix): pre-launch refinements part B frontend, written by Codex

Repo: /workspace/first-users-directory. Local only: do NOT deploy, push or commit. Leave changes uncommitted.

Full spec: `.prompts/refine-spec.md`. Writer brief: `.prompts/33-refine-frontend-codex.md`, writer report: `.prompts/33-refine-frontend-codex.log`. Uncommitted diff: `git diff`. Part A commit 5046603 changed data + i18n.

Review the frontend diff against EVERY item of Groups 1.4, 2, 3, 4, 5 in the spec. Use a real browser (build + next start, Playwright/Chromium headless) to check interactions and visuals at 1280 and 390 widths, both locales:
- zh 1st chip 台灣繁中通路 → region=zh-TW, 9 results; EN 1st chip Real customers only → audience=real-customers; active chip state.
- Navbar: same height (64px) in zh and en at desktop and 390; EN subtitle First-User Channel Atlas visible at sm+; subtitle hidden < sm; gap-2.5; mobile newsletter button shows 週報 / Weekly next to envelope icon, desktop full text; no crowding/overflow at 390.
- Cards: → not ↗; one-line rule snippet with small icon, clamp 1, no string truncation; only audience + promo colored pills; product tags borderless stone; case-study indicator borderless orange text; bottom rows aligned across a 3-col row including 2-line EN titles.
- Detail: sidebar compact newsletter form below copy button; exactly one #newsletter-signup on directory and detail pages; header newsletter button scrolls and focuses email input (directory and detail, desktop and mobile; on mobile check the sticky header doesn't cover the target). Case-study jump link present iff case study exists, jumps to #case-study not hidden under sticky header. 2–3 related cards.
- Mobile 390×844: chips in one horizontal scroll row with hidden scrollbar; first card above the fold.
- Editorial cards: white/#FAFAF9 + border-l-2 orange/emerald + colored heading icons.
- All active filter states #18181B with white text; no orange active filter states left (check computed styles). Orange only on primary CTAs and brand dot (case-study indicator orange is explicitly requested).
- zh hero orange dot size/baseline aligned with EN period and logo dot.
- Filter button labeled 進階篩選 / More filters; badge counts drawer facets only; consistent.
- Accessibility regressions, hydration issues, console errors.

Fix real findings with the smallest change (frontend files only; do not edit i18n.ts, data or tests). Re-run npm run typecheck, npm run lint, npm run build. Stop servers you start; don't kill processes you didn't start.

Report: findings (severity, file:line), which you fixed, anything left, and check results.
