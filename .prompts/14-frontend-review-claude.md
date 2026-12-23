# Frontend code review: FirstAtlas header/footer brand + UI polish (READ-ONLY, do not modify files, do not commit)

Repo: /workspace/first-users-directory. Review uncommitted changes (`git diff`) in src/components/{SiteHeader,SiteFooter,ChannelCard,DirectoryClient}.tsx written by Codex.

Requirements:
1. Header/footer logo text must be "FirstAtlas" (from dict.site.brand). zh-Hant may show subtitle "首批用戶通路圖鑑". Must look fine on 390px mobile and desktop.
2. Card summaries: no JS hard truncation; render full summary text with CSS line clamping. The EN "PTT EZsoft" card previously showed a visual "[..." because the 3-line clamp ellipsis landed right after "[" of "[自製]". Codex changed to line-clamp-4 and added `[&:lang(en)]:break-keep`. The original spec said line-clamp-3; judge whether line-clamp-4 is justified, and whether `break-keep` does anything useful or is dead/odd CSS. Also check whether any card summary (27 channels, both locales, desktop 3-col and mobile 1-col) is still visually clamped with an awkward cut.
3. "清除全部篩選"/"Clear all filters" button must render only when hasActiveFilters(filters) is true (any facet or non-empty search), hidden on initial load, shown when a filter/search is applied, hidden again after reset. Check layout stability and empty-state reset.

You may run the production build and a local server and use Playwright (Chromium path helper: tests/support/chrome.ts) to inspect visually. Run typecheck/lint/tests if useful. Do not modify repo files.

Output numbered findings with severity (High/Medium/Low), file:line, and concrete fix. Say explicitly if none.
