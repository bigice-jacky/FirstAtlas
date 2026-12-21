You are implementing Phase 1 (Backend, Data Schema, Sample Dataset, i18n, SEO/AEO, and Newsletter API) for the bilingual **First-Users Distribution Directory (獨立開發者「找第一批用戶」通路目錄)** MVP in /workspace/first-users-directory.

Read package.json, tsconfig.json, and next.config.ts first. Do NOT modify package.json dependencies unless strictly needed (Next.js 15.5.29, React 19, Zod 4, Tailwind 4, Vitest, Playwright are already installed). Note: Zod v4 is installed (^4.6.7) — use valid Zod v4 APIs (e.g. z.email() or z.string().email(), z.url() or z.string().url() — verify with tsc --noEmit).

Implement ALL of the following cleanly with strict TypeScript:

1. **Data Schema & Types (`src/lib/schema.ts`)**:
   - Export const arrays, Zod schemas, and TypeScript types for:
     - `PRODUCT_TYPES = ["saas", "mobile-app", "ai-tool", "b2b", "devtool", "consumer"] as const`
     - `AUDIENCE_TYPES = ["real-customers", "builders", "mixed"] as const`
     - `LOCALE_REGIONS = ["zh-TW", "global-en", "both"] as const`
     - `PRICING_TYPES = ["free", "paid", "freemium"] as const`
     - `PROMO_FRIENDLINESS = ["high", "medium", "strict"] as const`
     - `PLATFORMS = ["reddit", "x", "threads", "fb-group", "discord", "directory", "newsletter", "forum"] as const`
   - `LocalizedTextSchema`: `{ zhHant: non-empty string, en: non-empty string }`
   - `LocalizedListSchema`: `{ zhHant: non-empty array of non-empty strings, en: non-empty array of non-empty strings }`
   - `CaseStudySchema`: `{ title: LocalizedTextSchema, summary: LocalizedTextSchema, takeaway: LocalizedTextSchema, sourceUrl?: valid http/https URL, isExample: boolean (default true) }`
   - `ChannelSchema`:
     - `slug`: regex `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`
     - `name`: LocalizedTextSchema
     - `url`: valid `http:` or `https:` URL (reject javascript: etc.)
     - `platform`: PlatformSchema
     - `audienceType`: AudienceTypeSchema
     - `productTypes`: non-empty array of unique ProductTypeSchema
     - `localeRegion`: LocaleRegionSchema
     - `pricing`: PricingSchema
     - `promoFriendliness`: PromoFriendlinessSchema
     - `summary`: LocalizedTextSchema
     - `targetAudience`: LocalizedTextSchema
     - `promoRules`: LocalizedListSchema
     - `antiRemovalTips`: `{ dos: LocalizedListSchema, donts: LocalizedListSchema }`
     - `caseStudies`: non-empty array of CaseStudySchema
     - `tags`: non-empty array of unique non-empty strings
     - `lastVerifiedAt`: `YYYY-MM-DD` validated as a real calendar date (e.g. reject 2026-02-31)
     - `sampleData`: boolean

2. **JSON Schema & Data Docs**:
   - `data/channels.schema.json`: JSON Schema (draft 2020-12) matching `ChannelSchema`.
   - `data/README.md`: Clear documentation (Traditional Chinese + English summary) explaining the file-per-channel layout (`data/channels/<slug>.json`), every field & enum value, how automated scheduled jobs can add/update channels and bump `lastVerifiedAt`, and how to verify with `npm run validate:data`.

3. **14 Diverse, Realistic Sample Channels (`data/channels/<slug>.json`)**:
   - Every file must have `"sampleData": true` and `"isExample": true` on case studies.
   - Rich, authentic Traditional Chinese (Taiwan usage, zh-Hant) and natural English copy — practical rules, specific anti-removal dos/don'ts, realistic illustrative case studies, and `lastVerifiedAt` dates between `2026-12-01` and `2026-12-18`.
   - Cover all platforms, audience types, regions, pricing types, promo friendliness levels, and product types:
     Taiwan / zh-Hant (6):
     1. `threads-tw-tech-founders.json` (threads, mixed, zh-TW, free, high)
     2. `ptt-soft-job.json` (forum, builders, zh-TW, free, strict)
     3. `fb-tw-saas-digital-marketing.json` (fb-group, real-customers, zh-TW, free, medium)
     4. `tw-indie-hackers-discord.json` (discord, builders, zh-TW, free, high)
     5. `tw-tech-product-newsletter.json` (newsletter, real-customers, zh-TW, paid, high)
     6. `mobile01-app-software-forum.json` (forum, real-customers, zh-TW, free, strict)
     Global EN / Both (8):
     7. `reddit-saas.json` (reddit, mixed, global-en, free, medium)
     8. `reddit-sideproject.json` (reddit, builders, global-en, free, high)
     9. `reddit-smallbusiness.json` (reddit, real-customers, global-en, free, strict)
     10. `x-build-in-public.json` (x, mixed, both, free, high)
     11. `product-hunt.json` (directory, builders, global-en, freemium, high)
     12. `hacker-news-show-hn.json` (forum, builders, global-en, free, strict)
     13. `theres-an-ai-for-that.json` (directory, real-customers, global-en, paid, high)
     14. `niche-b2b-ops-newsletter.json` (newsletter, real-customers, global-en, paid, high)

4. **Data Validation Script (`scripts/validate-data.ts`)**:
   - Reads all `*.json` files in `data/channels/` (ignores non-json).
   - Verifies at least 1 file exists, filename matches `<slug>.json`, parses JSON, validates with `ChannelSchema`, verifies unique slugs.
   - Prints clear pass/fail report and exits with code 1 on any error.

5. **i18n Module (`src/lib/i18n.ts`)**:
   - `SUPPORTED_LOCALES = ["zh-Hant", "en"] as const`, `DEFAULT_LOCALE = "zh-Hant"`, `Locale` type.
   - `isValidLocale`, `pickLocalized`, `pickLocalizedList`, `formatVerifiedDate(isoDate, locale)`.
   - `getDictionary(locale)` containing complete UI copy for both `zh-Hant` and `en`: site title, tagline, nav, hero, sample data notice, all enum labels + short tooltips/descriptions (clearly distinguishing real customers vs builders vs mixed), filter controls, search placeholder, empty state, channel detail section headings, newsletter CTA/form copy + validation/status messages, footer, SEO titles & descriptions.

6. **Channel Loader & Filter Engine (`src/lib/channels.ts`)**:
   - `getAllChannels()`: loads & validates all files from `data/channels/`, sorted deterministically (real-customers first, then mixed, then builders; tie-break by `lastVerifiedAt` desc then `slug` asc).
   - `getChannelBySlug(slug: string): Channel | null`
   - `getRelatedChannels(channel: Channel, limit?: number): Channel[]`
   - `ChannelFilterParams` type, `parseFilterParams`, `serializeFilterParams`, `hasActiveFilters`, `filterChannels(channels, params)`.
   - Keyword search `q` must match case-insensitively across both `zhHant` and `en` fields (name, summary, targetAudience, promoRules, antiRemovalTips, tags, slug, platform).

7. **SEO & AEO Helpers (`src/lib/seo.ts`)**:
   - `getSiteUrl()`: reads `process.env.NEXT_PUBLIC_SITE_URL` fallback `https://first-users-directory.example.com`, strips trailing slash.
   - `buildAlternates(pathWithoutLocale: string, locale: Locale)`: canonical URL for `locale` + `languages` map (`zh-Hant`, `en`, `x-default` pointing to `zh-Hant`).
   - `safeJsonLd(data: unknown): string`: serializes JSON-LD safely escaping `<` as `\u003c` to prevent script tag breakout.
   - `buildDirectoryJsonLd(locale: Locale, channels: Channel[])`: Schema.org `CollectionPage` with `ItemList`.
   - `buildChannelJsonLd(locale: Locale, channel: Channel)`: Schema.org `@graph` containing `WebPage`, `Article`, and `FAQPage` (derived from target audience, promo rules, and anti-removal tips).
   - `generateLlmsTxt(channels: Channel[]): string`: clean, well-structured Markdown/text index for AI assistants (AEO) with site description, audience-type taxonomy, and every channel's bilingual name, canonical zh-Hant & en URLs, platform, audienceType, productTypes, localeRegion, pricing, promoFriendliness, summary, promo rules summary, and lastVerifiedAt.

8. **Newsletter Provider & API**:
   - `src/lib/newsletter.ts`:
     - `NewsletterSubscribeInputSchema` (validates email trimmed+lowercased, locale `zh-Hant`|`en`, optional source)
     - `NewsletterProvider` interface (`subscribe(input) => Promise<{ status: "subscribed" | "already_subscribed"; email: string; subscribedAt: string }>`)
     - `LocalJsonNewsletterProvider` saving to `process.env.NEWSLETTER_STORAGE_PATH || path.join(process.cwd(), "data", "subscribers.local.json")` using atomic write (write temp file in same dir + rename) and duplicate email check.
     - `getNewsletterProvider()` factory.
   - `src/app/api/newsletter/subscribe/route.ts`:
     - `POST` handler: safely parses JSON (returns 400 on malformed JSON), validates with `NewsletterSubscribeInputSchema` (returns 400 with structured error on invalid email), calls `getNewsletterProvider().subscribe(input)`, returns 201 for `subscribed` and 200 for `already_subscribed`.

9. **Routing, Sitemap, Robots, llms.txt & Minimal Shell Pages**:
   - Configure `/` -> `/zh-Hant` redirect cleanly (via `next.config.ts` redirects AND/OR `src/app/(root)/page.tsx`), and ensure `src/app/[locale]/layout.tsx` renders `<html lang={locale}>` (so `/zh-Hant` has `<html lang="zh-Hant">` and `/en` has `<html lang="en">`) with `generateStaticParams` and proper `generateMetadata` (canonical, hreflang alternates, OpenGraph).
   - `src/app/sitemap.ts` (all localized directory + channel pages with `lastModified` from `lastVerifiedAt` and `alternates`).
   - `src/app/robots.ts` (allow `/`, sitemap URL).
   - `src/app/llms.txt/route.ts` (`GET` returning `text/plain; charset=utf-8`).
   - `src/app/globals.css` (Tailwind v4 `@import "tailwindcss";`).
   - Minimal working `src/app/[locale]/page.tsx` and `src/app/[locale]/channels/[slug]/page.tsx` (with proper `generateMetadata`, `generateStaticParams`, `notFound()`, and JSON-LD `<script type="application/ld+json">`) — Phase 2 (Codex) will replace/upgrade the visual UI components on top of these routes.

After implementing, run:
- `npm run validate:data`
- `npm run typecheck`
- `npm run lint`
- `npm run build`
Fix any issues until all four pass cleanly. Do NOT commit to git (the orchestrator will review with Codex first).