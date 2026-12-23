You are implementing Phase 2 (Frontend UI & UX) for the bilingual **First-Users Distribution Directory (獨立開發者「找第一批用戶」通路目錄)** MVP in /workspace/first-users-directory.

First inspect the existing files in `src/lib/` (`schema.ts`, `channel-filters.ts`, `channels.ts`, `i18n.ts`, `seo.ts`) and `src/app/` (`globals.css`, `[locale]/layout.tsx`, `[locale]/page.tsx`, `[locale]/channels/[slug]/page.tsx`, `[locale]/not-found.tsx`).

CRITICAL ARCHITECTURE RULES:
- Client components (`"use client"`) MUST import filter/type helpers from `@/lib/channel-filters` and `@/lib/schema` and `@/lib/i18n` — NEVER from `@/lib/channels` (which imports `node:fs`).
- Keep `src/app/[locale]/page.tsx` and `src/app/[locale]/channels/[slug]/page.tsx` static-friendly: wrap any component using `useSearchParams()` in `<Suspense>`.
- Preserve all existing `generateMetadata`, `generateStaticParams`, `notFound()`, and `<script type="application/ld+json">` structured data on every page!
- Do NOT render any "sample data" banner unless `channels.some((c) => c.sampleData)` is true (the 27 imported channels are real, so `sampleData` is `false`).
- Do NOT render any "example" badge on a case study unless `cs.isExample === true`.
- Do NOT render a "illustrative sample data" footer disclaimer when channels are real.

DESIGN DIRECTION:
- Clean, crisp, high-contrast editorial SaaS directory aesthetic (warm light neutral background `bg-stone-50` / white cards with crisp `border-stone-200`, deep slate/zinc ink typography, subtle hover elevation).
- Distinct, immediately scannable semantic badges:
  - `real-customers` (真實客戶): emerald badge (`bg-emerald-50 text-emerald-800 border-emerald-200`)
  - `mixed` (混合受眾): amber badge (`bg-amber-50 text-amber-800 border-amber-200`)
  - `builders` (開發者同行): indigo/slate badge (`bg-indigo-50 text-indigo-800 border-indigo-200`)
  - Promo friendliness: `high` emerald, `medium` amber, `strict` rose.
- Fully responsive on desktop (1280px+) and mobile (390px) with zero horizontal overflow or overlapping text.

BUILD THESE COMPONENTS & PAGES:
1. **`src/components/SiteHeader.tsx`** (client component):
   - Sticky top bar with brand title/mark linking to `/${locale}`.
   - Language switcher (`繁中` / `EN`) that uses `usePathname()` and `useSearchParams()` (wrapped safely in `<Suspense>`) so switching language on the directory page preserves active query params (`?audience=...&q=...`), and switching on `/[locale]/channels/[slug]` navigates to the exact same channel slug in the other language!
   - Header Newsletter CTA button that smoothly scrolls to `#newsletter-signup` and focuses the email input.
2. **`src/components/DirectoryClient.tsx`** (client component):
   - Prominent quick-filter pills for Audience Type (`real-customers`, `mixed`, `builders`) right below the search bar so indie hackers can immediately isolate real-customer channels.
   - Keyword search input (`q`) with clear button.
   - Multi-facet filter controls for: Product Type (`product`), Region/Language (`region`), Pricing (`pricing`), Promo Friendliness (`promo`), and Platform (`platform`).
   - Syncs bi-directionally with URL search params via `parseFilterParams` and `serializeFilterParams` from `@/lib/channel-filters` and `router.replace(..., { scroll: false })`.
   - Active filter chips (each removable with a click), clear result count (e.g. `顯示 9 / 27 個通路` / `Showing 9 of 27 channels`), and one-click Reset All button.
   - Responsive card grid (1 col mobile, 2 col md, 3 col lg) showing: channel name, platform badge, prominent audience badge, region, pricing, promo friendliness badge, 2-3 line summary, product type pills, last verified date, and clear link/card action to `/${locale}/channels/${channel.slug}`.
   - Helpful empty state with a reset-filters button when 0 channels match.
3. **`src/components/NewsletterForm.tsx`** (client component):
   - Reusable newsletter signup form with `id="newsletter-email"` (or configurable id), accessible `<label>`, email input, submit button.
   - Validates email format client-side before submitting (and uses `noValidate` so our own clear localized error message renders consistently in all browsers + Playwright tests!).
   - Sends `POST /api/newsletter/subscribe` with `headers: { "Content-Type": "application/json" }` and `body: JSON.stringify({ email, locale, source })`.
   - Handles loading state, 201 (`subscribed`), 200 (`already_subscribed`), 400 (validation error), and network/server errors cleanly with `role="status"` / `role="alert"`.
4. **`src/components/SiteFooter.tsx`**:
   - Contains the `id="newsletter-signup"` card/section featuring "每週精選 3 個實測有效通路＋發文模板" / "Weekly 3 tested channels + post templates" and `<NewsletterForm />`.
   - Compact footer bar with brand name, links to `/llms.txt` and `/sitemap.xml`, and clean note.
5. **Upgrade `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`, `src/app/[locale]/channels/[slug]/page.tsx`, and `src/app/globals.css`**:
   - Directory page: Hero with core value proposition + quick stats (total channels, real-customer channels, zh-TW channels), conditional sample banner (hidden for real data), `<Suspense><DirectoryClient ... /></Suspense>`.
   - Channel Detail page:
     - Back to directory link (`/${locale}`).
     - Header card: channel name, external link button (`target="_blank" rel="noopener noreferrer"`), all badges (platform, audience type with short explanation, region, pricing, promo friendliness, last verified date with freshness badge).
     - Target Audience & Suitable Product Types section.
     - Promo Rules section (clean readable list).
     - Anti-Removal Tips section (renders `guidance` bullets cleanly, and also `dos` / `donts` if present).
     - Case Studies / Real-world Reference section (renders `summary`, optional `title`, optional `takeaway`, optional external `sourceUrl` link with `target="_blank" rel="noopener noreferrer"`, and ONLY shows an example badge if `cs.isExample === true`).
     - Related Channels section (3 cards linking to `/${locale}/channels/${related.slug}`).

After implementing, run:
- `npm run typecheck`
- `npm run lint`
- `npm run build`
Fix all errors and warnings until all three pass cleanly. Do NOT commit to git.