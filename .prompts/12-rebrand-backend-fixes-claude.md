# Fix Codex review findings on the FirstAtlas backend rebrand (do NOT commit, do NOT deploy)

Repo: /workspace/first-users-directory. Uncommitted rebrand changes are in the working tree. Codex review log: .prompts/11-rebrand-backend-review-codex.log.

Apply these decisions:
1. Medium — en seo.directoryTitle is 87 chars. Shorten to: "FirstAtlas — Distribution Channels for Indie Developers".
2. Medium — channel page <title>s get long because the template appends `dict.site.shortTitle` (zh " | FirstAtlas 首批用戶通路圖鑑"). Change the template in src/app/[locale]/layout.tsx to append only the brand: `%s | ${dict.site.brand}`. Do NOT shorten the channelTitle generators themselves (keep "推廣攻略：版規、避雷與案例" / "rules, pitfalls & examples" — they carry useful keywords).
3. Low — zh seo.directoryTitle is verbose/repetitive. Use: "FirstAtlas 首批用戶通路圖鑑｜獨立開發者推廣通路目錄".
4. Low — /llms.txt heading repeats the brand: use `# ${en.site.brand} (${zh.site.brandSubtitle})` -> "# FirstAtlas (首批用戶通路圖鑑)".

Do not touch src/components/* or tests. Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run validate:data`. Print a short summary.
