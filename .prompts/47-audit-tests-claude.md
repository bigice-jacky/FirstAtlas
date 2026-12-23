# Audit-fix stage 3 — tests, verification, screenshots, redirect evidence (FirstAtlas)

Repo: /workspace/first-users-directory. LOCAL ONLY: do not deploy, do not push, do not commit.
Stage 1 = 74be60f (data/lib/i18n/SEO/middleware), stage 2 = frontend wiring. Handoff: .prompts/audit-stage2-handoff.md. Spec summary:
- Folds by market + type: fold1 台灣／繁中 (9), fold2 全球發表目錄 / Global Directories (9: product-hunt, betalist, alternativeto, theresanaiforthat, future-tools, microlaunch, uneed, devhunt, fazier), fold3 全球討論社群 / Global Communities (9: reddit-iosapps, reddit-macapps, reddit-smallbusiness, hacker-news-show-hn, indie-hackers, peerlist-launchpad, reddit-sideproject, reddit-saas, reddit-vibecoding).
- "/" redirect via middleware: cookie fa_locale -> Accept-Language -> country cf-ipcountry/x-vercel-ip-country TW/HK/MO -> en; 307; Vary: Accept-Language, Cookie; Cache-Control: private, no-store; /zh-Hant and /en never redirected; x-default -> /en. Language switch writes fa_locale.
- Threads platform fixed; empty facet options hidden; EN home features Reddit r/MacApps; EN pages no Chinese rule text; SEO/llms.txt no FB/Discord/X/newsletter claims; advanced badge not 1 after region quick filter; EN breadcrumb "/"; promo explanation matches labels; verification wording unified; hero primary CTA -> #dir; EN h1 has a space between lines.

Tasks:
1. Update unit + E2E tests for the new behavior WITHOUT weakening kept coverage. Add tests for middleware redirect logic (unit, and request-level E2E with maxRedirects: 0 asserting status, Location, Vary, Cache-Control for cookie / Accept-Language / country / none cases, plus /zh-Hant and /en not redirected, and x-default) and for the new folds (membership, order, labels, neighbors from new fold, detail breadcrumbs). Add E2E for: language switch sets fa_locale and affects "/"; Threads filter returns the Threads channel; hidden empty options; advanced badge after quick region filter; EN home featured channel; EN pages contain no CJK in main content (excluding the 繁中 switcher); hero CTA scrolls to #dir; EN h1 text contains "map are".
2. Run until passing: npm run import:data, npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build, E2E_SKIP_BUILD=1 npm run test:e2e. Report exact counts (passed/skipped/failed). If an app bug appears, fix minimally and mention it.
3. Screenshots into /workspace/first-users-directory/screenshots-audit-fix/ from the production server (next start on a free port such as 3790; port 3123 is used by another process — do not touch it):
   - 01-home-desktop-zh.png (zh-Hant desktop 1440x900 first viewport)
   - 02-home-desktop-en.png (en desktop 1440x900 first viewport)
   - 03-home-mobile-zh.png (390x844 mobile zh home first viewport)
   - 04-detail-desktop.png (desktop detail of a fold 2 or 3 channel, e.g. /zh-Hant/channels/product-hunt or reddit-macapps)
   - optionally 05-detail-desktop-en.png (/en/channels/reddit-macapps)
   Use reduced motion / wait for fonts. Inspect each image yourself.
4. Redirect evidence: with the production server, use curl -sI (or -s -D - -o /dev/null) to record status, Location, Vary, Cache-Control for "/" with:
   - Accept-Language: zh-TW,zh;q=0.9
   - Accept-Language: en-US,en;q=0.9
   - Accept-Language: ja-JP (no country header)
   - Accept-Language: en + cf-ipcountry: TW
   - Accept-Language: zh-TW + cookie fa_locale=en
   - Accept-Language: en + cookie fa_locale=zh-Hant
   - extra useful cases: Accept-Language: en;q=0.9, zh-TW;q=0.8 ; Accept-Language: ja-JP + cf-ipcountry: HK ; no Accept-Language ; invalid cookie fa_locale=fr + Accept-Language: zh-TW
   - /zh-Hant and /en (with Accept-Language en and zh-TW) are not redirected; /zh-Hant/channels/ptt-ios and /en/channels/ptt-ios too
   - x-default link on /zh-Hant, /en and a detail page (grep the HTML)
   Save raw outputs with a short summary table to screenshots-audit-fix/redirect-results.txt.
5. Stop every server YOU started. Append a DEVLOG.md entry for this audit-fix phase (stages, workflow authors/reviewers, verification counts). Do not commit.
End with a concise summary: test counts, screenshot paths, redirect table, any bugs fixed.