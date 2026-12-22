# TON-10 part B review (Claude Code): FirstAtlas frontend UI redesign

Repo: /workspace/first-users-directory. Local only: do NOT deploy, push or commit.

Codex implemented the frontend redesign (uncommitted changes; see `git status` and `git diff`, plus new files `src/components/NewsletterBanner.tsx` and `src/components/CopyChecklistButton.tsx`). Requirements: `.prompts/27-redesign-frontend-codex.md` (read it fully). Dictionary additions: `src/lib/i18n.ts`.

Review the implementation against every point of the 6 requirements, including:
- Correctness of quick-start presets (exact params, toggling off, active highlight), URL sync, back/forward, search debounce.
- Audience segmented control single-select behavior; advanced filter drawer a11y (aria-expanded/controls, Escape), count badge.
- Clear-all only when hasActiveFilters.
- Card: no letter avatars, stone icon tile, line-clamp-2 via CSS only, max 3 product pills + "+N", case-study badge condition, hover.
- Detail page: 2/3 + 1/3 sticky sidebar on lg, mobile ordering with CTA/specs near top, copy checklist text content and clipboard fallback, status role, section styling, preserved metadata/static params/notFound/JSON-LD/hreflang (check `git diff` for those).
- Newsletter: exactly one `#newsletter-signup` per page (directory inline after 6 cards, detail page above footer; also check the not-found page `src/app/[locale]/not-found.tsx` and the Suspense fallback which also renders DirectoryGrid — duplicate ids?), behavior when 0 results after filtering (requirement: banner only when ≥ 1 card shown), header CTA scroll+focus.
- Footer content, brand assets unchanged (favicons/app icons), palette.
- Responsive: no horizontal overflow at 390px; on 390×844 the FIRST channel card must be clearly visible above the fold.
- Code quality: unused imports, hydration issues, client bundle size, accessibility.

Actually run the app: `npm run build` then `npx next start -H 127.0.0.1 -p 3300`, and use Playwright (installed) to take screenshots at 1280×900 (/zh-Hant, /en?audience=real-customers&region=zh-TW, dark banner scrolled into view, /zh-Hant/channels/ptt-ios, footer) and 390×844 (/zh-Hant, detail, filtered with few results, 0 results), and LOOK at the images. Also test interactions in Playwright (chips, drawer, copy button with clipboard permissions, newsletter submit invalid/valid).

Fix real issues you find directly if small/medium; for larger ones describe them. Run npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build. Existing e2e tests are outdated for the new UI and will be updated later; you may run them for information.

Write the review with a findings table (severity, file, issue, fixed?) to `.prompts/28-redesign-frontend-review-claude.md`. Stop any server you started. Leave changes uncommitted.
