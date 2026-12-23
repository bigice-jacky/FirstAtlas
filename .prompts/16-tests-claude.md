# Update tests for FirstAtlas rebrand + UI polish (do NOT commit, do NOT deploy)

Repo: /workspace/first-users-directory. Two local commits already landed:
- 024f537 backend/i18n/SEO rebrand to FirstAtlas (Claude Code, reviewed by Codex)
- b5868d5 frontend: FirstAtlas header/footer, card summaries now render in full (the old `line-clamp-3` was removed because its CSS ellipsis cut the EN "PTT EZsoft" summary as "[..."), and the "清除全部篩選"/"Clear all filters" button renders only when hasActiveFilters(filters) is true.

Update Vitest unit tests (tests/unit/) and Playwright E2E (tests/e2e/directory.spec.ts) to assert:
1. FirstAtlas branding: page <title>s (zh-Hant and en directory, and a channel detail page title ending with " | FirstAtlas"), header logo link text contains "FirstAtlas" (zh-Hant header also shows "首批用戶通路圖鑑"), footer brand, JSON-LD Organization name "FirstAtlas" (directory and channel detail), and /llms.txt first heading "# FirstAtlas (首批用戶通路圖鑑)". Also assert no "First Users" / "First-Users" / "第一批用戶目錄" brand text in rendered header/footer/titles/llms.txt. Unit tests for seo.ts / i18n.ts should cover the dictionary brand values and DEFAULT_SITE_URL "https://firstatlas.example.com" where relevant.
2. Clear-all button: hidden on initial load with no active filters (both locales); appears when a facet filter is applied and when only a search query is typed; hidden again after clicking it (reset). Also when landing directly on a filtered URL.
3. Card summary: the EN PTT EZsoft card summary contains the full text ending with "under the [自製] tag." and no "[..." — assert on textContent AND that the summary element is not visually clipped (scrollHeight <= clientHeight + 1). Optionally check all cards on /en and /zh-Hant are not clipped.

Keep existing tests passing; update any that break only because of intended changes. Do not change src/ or data/. Run `npm run validate:data`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `E2E_SKIP_BUILD=1 npm run test:e2e` (build first). Report counts.
