# Task: Rebrand backend / i18n / SEO text to "FirstAtlas" (local only, do NOT deploy, do NOT git commit)

Repo: /workspace/first-users-directory (Next.js 15 App Router, bilingual zh-Hant / en directory site).

The site brand is changing from "First Users" / "First-Users Directory" / "第一批用戶目錄" to **FirstAtlas**.
- zh-Hant brand: **FirstAtlas**, zh-Hant subtitle: **首批用戶通路圖鑑** (combined form where helpful: "FirstAtlas 首批用戶通路圖鑑").
- EN brand: **FirstAtlas**, EN subtitle where helpful: "First-Users Distribution Directory" is NOT allowed as brand text; if an EN descriptor is helpful use a generic descriptor that does not contain "First Users"/"First-Users" (e.g. "Distribution Channels for Indie Developers").

## Your scope (backend / i18n / SEO / docs). Do NOT edit frontend components (src/components/*) or tests — those are handled separately.
Files to check and update:
- src/lib/i18n.ts: site.title, site.shortTitle, footer.copyright, seo.directoryTitle, and anything else brand-bearing, in BOTH locales. Add dictionary keys for the brand if useful, e.g. `site.brand: "FirstAtlas"` and `site.brandSubtitle` ("首批用戶通路圖鑑" for zh-Hant; for en a short descriptor or empty), so the header/footer can render the logo text from the dictionary. Keep the Dictionary type consistent.
  - Suggested: zh site.title "FirstAtlas 首批用戶通路圖鑑｜獨立開發者通路目錄", zh shortTitle "FirstAtlas 首批用戶通路圖鑑"; en site.title "FirstAtlas — Distribution Channels for Indie Developers", en shortTitle "FirstAtlas".
  - Hero titles like "找到你的第一批用戶" / "Find your first users" are marketing headlines, not the brand; leave them unless they literally name the old brand. Generic phrases like "landed their first users" in newsletter copy may stay.
- src/lib/seo.ts: JSON-LD Organization name ("First-Users Directory") -> "FirstAtlas"; /llms.txt heading -> "# FirstAtlas (FirstAtlas 首批用戶通路圖鑑)" or similar using dictionary values; DEFAULT_SITE_URL "https://first-users-directory.example.com" -> "https://firstatlas.example.com".
- src/app/[locale]/layout.tsx, src/app/[locale]/page.tsx, src/app/[locale]/channels/[slug]/page.tsx: check metadata titles/OG/Twitter for brand text.
- data/channels.schema.json: $id host -> firstatlas.example.com, description brand -> FirstAtlas.
- data/README.md: update any brand mention.
- Do not rename the npm package "first-users-directory" (internal project name, not user-facing) and do not touch data/channels/*.json content.

Afterwards run: `rg -n -i "first.?users" src/ data/README.md data/channels.schema.json` and make sure any remaining hit is a generic phrase, not the brand. Then run `npm run validate:data`, `npm run typecheck`, `npm run lint`, `npm test` (tests may fail only where they assert old brand strings; report those, don't edit tests).

Do not commit. At the end print a short summary of every file changed and the remaining rg hits with a reason for each.
