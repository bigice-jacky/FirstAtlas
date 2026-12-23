You are reviewing Phase 1 (Backend, Data Schema, 27-channel import script, i18n, SEO/AEO, Newsletter API) in /workspace/first-users-directory.

Review these files:
- src/lib/schema.ts
- src/lib/channel-filters.ts
- src/lib/channels.ts
- src/lib/i18n.ts
- src/lib/seo.ts
- src/lib/newsletter.ts
- src/app/api/newsletter/subscribe/route.ts
- src/app/sitemap.ts
- src/app/robots.ts
- src/app/llms.txt/route.ts
- src/app/[locale]/layout.tsx
- src/app/[locale]/page.tsx
- src/app/[locale]/channels/[slug]/page.tsx
- scripts/import-channels.ts
- scripts/validate-data.ts
- data/channels.schema.json
- next.config.ts

Check for:
1. Bugs, edge cases, security issues (JSON-LD XSS, path traversal, race conditions in newsletter storage, body size / content-type edge cases).
2. Exact consistency between Zod schema (src/lib/schema.ts) and JSON Schema (data/channels.schema.json).
3. SEO/AEO correctness (canonical, hreflang, sitemap, robots, llms.txt, JSON-LD, twitter/og metadata).
4. Filter/search engine edge cases (URL param parsing/serialization, multi-value filters, bilingual search).
5. Import script edge cases (idempotency, data fidelity, validation before delete, error handling).
6. Next.js 15 App Router correctness.

Do NOT modify any files. Output a concise, prioritized review report (High / Medium / Low) with exact file paths, line numbers, and concrete recommended fixes.