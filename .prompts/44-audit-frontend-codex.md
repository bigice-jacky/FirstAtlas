# Audit-fix stage 2 — frontend UI wiring (FirstAtlas)

Repo: /workspace/first-users-directory (Next.js 15, Plan B folded-map build). LOCAL ONLY: do not deploy, do not push, do not commit.
Stage 1 (commit 74be60f) added data/lib/i18n/middleware changes and helpers. Read the handoff FIRST: .prompts/audit-stage2-handoff.md — it lists exact helpers, i18n keys and UI lines. Audit report: /workspace/firstatlas-audit/report.md. Read the code before changing it; smallest diff; keep the Plan B visual design unchanged except where specified.

Wire the UI:

1. Fold labels (new grouping: fold 1 台灣／繁中, fold 2 全球發表目錄 / Global Directories, fold 3 全球討論社群 / Global Communities):
   - src/components/FoldedMapSvg.tsx: use getFoldLabel((i+1), locale, folds[i].length) for fold captions in BOTH desktop and mobile/stacked views. Make sure the longer labels still fit the SVG caption area at 1440 and 390 widths without clipping/overlap (adjust font size/position minimally only if needed).
   - Detail page src/app/[locale]/channels/[slug]/page.tsx breadcrumb: use getFoldLabel(fold, locale) and render the locale-aware separator foldedMap.detail.crumbSeparator (zh "／", en "/") instead of the hardcoded full-width "／".
   - Detail page mini map and "同一摺的鄰近通路" should already use new folds via lib; verify neighbors come from the new fold.
   - Home "放大一塊地" zoom section: crumb/fold label uses getFoldLabel.
2. EN home must not feature PTT iOS: home page uses getFeaturedChannel(channels, locale) for the highlight, legend marker, zoom section and secondary CTA; secondary CTA text uses h.ctaStartWith(name). Third hero proof item uses stats[h.proofRegionStat] with h.proofRegionLabel / h.proofRegionSub. zh keeps PTT iOS.
3. Desktop primary hero CTA 「展開摺頁地圖 ↓」: link to #dir (all-channels index) and use h.ctaBrowseAll(stats.total) (「瀏覽全部 27 個通路 ↓」 / "Browse all 27 channels ↓"). Check the anchor lands sensibly (scroll-margin if sticky header overlaps).
4. Filters in src/components/DirectoryClient.tsx: render only facet values returned by getAvailableFacetValues(channels, filters) (hide X, Facebook 社團, Discord, 電子報, 中英皆可, social); hide empty fieldsets. Advanced-filter badge and its aria-label use countAdvancedFilters(filters), so clicking the quick 「台灣繁中」 region filter leaves it at 0.
5. Language switch: in src/components/SiteHeader.tsx LanguageLinks (shared by header, drawer, footer), on click write document.cookie = localeCookieString(lang) from @/lib/locale-redirect. Make sure it works for keyboard activation too (onClick fires for Enter on links).
6. EN h1: stage 1 added a trailing space in titleLine1; verify the DOM text has a space between lines; if not robust, use {" "} before <br />.
7. Check EN pages for any remaining Chinese text in rule displays (map, showcase, detail rules, copy checklist) that comes from UI code rather than data.

Run npm run typecheck, npm run lint, npm test, npm run build. E2E may fail on intended changes; list failures, don't rewrite the suite (stage 3). Do not commit. Take quick screenshots if helpful to verify labels fit. End with a concise summary of changes and any deviations.