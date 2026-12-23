# Audit-fix stage 1 — data, folded-map logic, i18n, SEO, root locale middleware (FirstAtlas)

Repo: /workspace/first-users-directory (Next.js 15 App Router, Plan B folded-map build, HEAD 6a4b3ee). LOCAL ONLY: do not deploy, do not push, do not commit (the coordinator commits after review).
Audit report for context: /workspace/firstatlas-audit/report.md. Read the code before changing it. Smallest diff that solves the real problem.

You own the non-UI layer: `channels.json` + `data/channels/*`, `src/lib/*` (folded-map.ts, i18n.ts, seo.ts, channel-filters.ts, schema.ts), `src/app/llms.txt/route.ts`, `next.config.ts`, new `src/middleware.ts`. Frontend components/pages (`src/components/*`, `src/app/[locale]/**`) will be rewritten by Codex in stage 2, so:
- Prefer ADDING exported helpers/i18n keys that stage 2 can consume, and keep existing exported signatures working where possible so typecheck stays green.
- If a UI file must change for typecheck to pass (e.g. a removed i18n key), make the minimal change and list it.
- Write a short handoff for stage 2 at `.prompts/audit-stage2-handoff.md`: every new helper/key, its signature, and which UI spots must use it.

## 1. Re-fold the map by market + channel type (keep 3 folds)
Fold 1 · 台灣／繁中 / `Fold 1 · Taiwan / zh-Hant` (9): ptt-ios, ptt-android, ptt-mac, ptt-ezsoft, ptt-soft-job, indie-hackers-taiwan, ithome-ithome-helper, threads-zh-indie-dev, vocus-indie-dev-tag
Fold 2 · 全球發表目錄 / `Fold 2 · Global Directories` (9): product-hunt, betalist, alternativeto, theresanaiforthat, future-tools, microlaunch, uneed, devhunt, fazier
Fold 3 · 全球討論社群 / `Fold 3 · Global Communities` (9): reddit-iosapps, reddit-macapps, reddit-smallbusiness, hacker-news-show-hn, indie-hackers, peerlist-launchpad, reddit-sideproject, reddit-saas, reddit-vibecoding
- Classify from data fields where sensible (fold 1 = localeRegion !== "global-en"; fold 2 = global-en && platform === "directory"; fold 3 = other global-en), so future channels land in a fold; keep the listed order within each fold (unknown new slugs appended deterministically).
- Counts in labels must be computed from data, never hardcoded.
- Provide a helper like `getFoldLabel(fold, locale, count?)` returning e.g. `第 2 摺 · 全球發表目錄 · 9` / `Fold 2 · Global Directories · 9`, and without count for breadcrumbs. Use the short EN labels given above (not the audit's longer "Global Launch & Directories").
- `getSameFoldNeighbors` must use the new folds.
- i18n: add the fold label copy; update `foldedMap.hero.mapAriaLabel` so it no longer says the map is split "by region" only (e.g. 依市場與通路型態分成三摺 / by market and channel type). Grep for every other string that describes folds 2/3 as "全球／英文" / "Global / English" or describes the fold split, and update.
- EN home must not feature PTT iOS: add a locale-aware helper for the home "featured" channel used by the hero "Start with …" button, the map highlight and the 放大一塊地 / zoom section: zh-Hant → ptt-ios; en → a global real-customer channel, preferably reddit-macapps (fall back deterministically if missing). Add the EN copy for that button (e.g. "Start with Reddit r/MacApps →") and check the EN hero proof/stat strings and any other home copy that references PTT or Taiwan as the headline for EN; make EN stat copy global-appropriate while staying data-driven.

## 2. Root URL locale redirect
- Remove the `next.config.ts` redirect that always sends `/` to `/zh-Hant`.
- Add `src/middleware.ts` with `matcher: ["/"]` only. Never redirect `/zh-Hant/*` or `/en/*`.
- Decision order for `/`: (1) cookie `fa_locale` if it is exactly `zh-Hant` or `en`; (2) `Accept-Language`: parse with q-values, sort by q descending keeping header order for ties, ignore entries with q=0, and decide by the FIRST entry that is Chinese (zh, zh-TW, zh-HK, zh-MO, zh-Hant, zh-CN, … any `zh` primary tag) or English (`en`…) → Chinese means /zh-Hant, English means /en; a wildcard `*` or only other languages falls through; (3) country header `cf-ipcountry` (also accept `x-vercel-ip-country` if present) equal to TW/HK/MO (case-insensitive) → /zh-Hant; missing header must fall through cleanly; (4) otherwise /en.
- 307 redirect (relative or absolute Location both fine, but consistent), headers `Vary: Accept-Language, Cookie` and `Cache-Control: private, no-store` on the redirect.
- Put the pure decision function in a testable module (e.g. `src/lib/locale-redirect.ts`) so unit tests can cover it.
- Clicking 「繁中 / EN」 must persist `fa_locale` (path=/, max-age=1 year, SameSite=Lax). Stage 2 will wire the UI; if it can be done without touching UI (e.g. middleware reading nothing else), just document the exact cookie string in the handoff. Do not add client JS requirements beyond a cookie write in the language link onClick, unless you see a cleaner approach; describe it in the handoff.
- `x-default` hreflang must point to `/en`. Keep hreflang, canonical, sitemap intact otherwise. Check llms.txt / sitemap for any "/" default-locale assumptions.

## 3. Other data / copy issues
- `threads-zh-indie-dev`: platform `social` → `threads`. Change it in `channels.json` (git-excluded but the import source) AND run `npm run import:data` so `data/channels/threads-zh-indie-dev.json` matches; run `npm run validate:data`. Check the importer's tag derivation (tags include platform_type) stays consistent. Note: changing platform must not move it out of fold 1.
- Filter options with no data (X, Facebook 社團, Discord, 電子報, 中英皆可) must be hidden: add a data-derived helper that returns only platform / localeRegion (and any other facet) values present in at least one channel, for stage 2 to use in DirectoryClient.
- Advanced-filter count: after clicking a region quick filter, 「進階篩選」 wrongly shows 1 because localeRegion is counted though it is exposed as a quick filter. Provide whatever logic/helper belongs in lib (e.g. count only facets that are advanced-only), and describe for stage 2.
- SEO description(s) and `/llms.txt` must no longer claim FB groups, Discord, X, or newsletters are covered. Describe the channels actually present (PTT, Threads, iT 邦幫忙, 方格子, Product Hunt, Reddit, Hacker News, Indie Hackers, …). Grep all metadata strings (i18n seo, manifest, JSON-LD, llms route) for these claims.
- EN detail breadcrumbs use full-width `／`: add locale-aware separator copy if it lives in i18n, else note for stage 2.
- Promo-friendliness explanation text must match actual labels: zh 宣傳友善／有條件允許／嚴格禁止廣告, EN Promo-friendly / Conditional / Strict (verify actual enum labels in i18n and use exactly those).
- Verification wording must be consistent. Investigate how the data was actually verified (data/README.md says lastVerifiedAt is "最後人工或自動驗證日期"; DEVLOG notes an earlier review removed "unsupported manual-verification claims"; raw/ holds saved source pages). Pick ONE wording that is true and use it everywhere (trust pill, verify section body, verify stat label, footer note, llms.txt if relevant). Report what you chose and why in your final message.
- EN pages must show no Chinese rule text: check EN key-rule lines (KEY_RULE_OVERRIDES in folded-map.ts), EN map labels, and EN data fields (promoRules.en, antiRemovalTips.*.en, summary.en, caseStudies.*.en, name.en) for CJK characters. Where EN text contains Chinese board tags such as [廣宣], [開發], [軟體], [自製], [商業], [情報], [心得] or topic names, replace them in the EN text with an English rendering that contains no CJK characters, e.g. "[Guangxuan] (promo)", "[Kaifa] (development)", "[Ruanjian] (software)", "[Zizhi] (self-made)", "[Shangye] (commercial)", "[Qingbao] (info)", "[Xinde] (experience)", topic "indie dev" — use your judgment for natural English, keep meaning accurate. If you change data EN fields, change both channels.json and data/channels via import, and validate. Also check channel names on EN (e.g. vocus '#獨立開發') and i18n EN strings for CJK. Report every EN string you changed.
- Desktop 「展開摺頁地圖 ↓」 hardly scrolls because #map-canvas is beside it. Decide the target (recommended: the all-channels index `#dir`, verify the id exists) and update the CTA copy if needed (e.g. keep meaning honest); note for stage 2.
- EN home h1 lacks a space between the two lines: if the line strings are in i18n, you may add a trailing space to line 1 only if it does not alter layout; otherwise leave to stage 2 and note it.

## Rules
- Do not change newsletter storage or site URL defaults.
- Run: npm run import:data (if data changed), npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build. Existing tests may fail because of intended behavior changes; update unit tests only if trivial, otherwise list failures (tests are updated in stage 3). Do not weaken tests.
- Do not commit. End with a concise summary: files changed, decisions (verification wording, featured EN channel, CTA target, Accept-Language behavior), and remaining stage-2 work.
