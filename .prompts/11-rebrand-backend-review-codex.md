# Code review: backend / i18n / SEO rebrand to "FirstAtlas" (READ-ONLY review)

Repo: /workspace/first-users-directory. Review the uncommitted changes (`git diff`) made by Claude Code for rebranding the site to **FirstAtlas** (zh-Hant subtitle 首批用戶通路圖鑑).

Requirements:
- All user-facing brand text ("First Users", "First-Users Directory", "第一批用戶目錄") becomes FirstAtlas. zh-Hant may use "FirstAtlas 首批用戶通路圖鑑".
- JSON-LD organization/publisher/author names, /llms.txt heading, metadata titles/applicationName/OG siteName, icon.svg title, DEFAULT_SITE_URL -> https://firstatlas.example.com.
- Generic phrases like the hero headline "Find your first users" are not brand names and may stay.
- Frontend components src/components/SiteHeader.tsx and SiteFooter.tsx are intentionally out of scope (handled next). Tests are handled later.
- No deployment.

Check for: missed brand occurrences in src/, metadata/JSON-LD/llms.txt inconsistencies, overly long SEO titles (check character lengths for SERP), type consistency, accidental behavior changes, broken dictionary keys. Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run validate:data` if useful.

Do NOT modify any files. Output findings as a numbered list with severity (High/Medium/Low), file:line, and a concrete suggested fix. If nothing, say so explicitly.
