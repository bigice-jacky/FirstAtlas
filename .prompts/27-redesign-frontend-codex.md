# TON-10 part B: FirstAtlas frontend UI redesign to flagship public-product quality (frontend)

Repo: /workspace/first-users-directory (Next.js 15.5 App Router, TS, Tailwind 4, lucide-react, bilingual zh-Hant default + en). Local only: do NOT deploy, push or git commit.

Brand to preserve strictly: warm white #FAFAF9 / warm cream #FFF7ED / warm stone surface #F5F5F4 / warm stone border #E7E5E4 / deep charcoal #18181B / orange accent #EA580C. Official logo: `/brand/firstatlas-icon-light.svg` (light surfaces), `/brand/firstatlas-icon-dark.svg` (dark surfaces). Do NOT touch favicon/app icons (`src/app/icon.svg`, `src/app/apple-icon.png`, `public/icons/*`), manifest, JSON-LD, metadata, sitemap, llms.txt, data files, API routes.

Bilingual strings for this redesign were just added to `src/lib/i18n.ts` (commit b747483). Use dictionary keys instead of hardcoding UI copy. Key new keys: `hero.trustPill`, `hero.metrics(total, realCustomers, twCount)`, `hero.metricLabels`, `hero.subtitle`, `hero.quickStart.label`, `hero.quickStart.chips.{taiwanRealCustomers,mobileApp,saasAi,freeOnly}`, `filters.all`, `filters.clearSearch`, `filters.searchPlaceholder`, `filters.resultSummary(shown,total)`, `filters.advanced.{toggle,open,close,activeCount(n)}`, `card.caseStudyBadge`, `card.moreProductTypes(n)`, `freshness.{fresh,stale}`, `channel.suitableProductTypes`, `channel.readCaseSource`, `channel.quickSpecs.*`, `channel.copyChecklist.{button,copied,failed}`, `channel.checklistText.*`, `newsletter.banner.{eyebrow,headline,subcopy}`, `footer.howWeVerify.{heading,body}`. Inspect i18n.ts to confirm exact paths. Avoid adding new i18n keys if avoidable (if truly needed, add to both locales and keep key shapes identical).

Files in scope: `src/components/SiteHeader.tsx`, `DirectoryClient.tsx`, `ChannelCard.tsx`, new `NewsletterBanner.tsx`, `NewsletterForm.tsx`, new `CopyChecklistButton.tsx`, `SiteFooter.tsx`, `FreshnessBadge.tsx` (only if needed), `src/app/[locale]/page.tsx`, `src/app/[locale]/channels/[slug]/page.tsx`, `src/app/[locale]/layout.tsx` (only if needed for footer/banner), `src/app/globals.css`. Do not edit tests or scripts (another agent updates them after).

## 1. Hero upgrade
- Remove the 3 floating stat boxes on the right of the hero.
- Above the headline: refined trust pill badge with `hero.trustPill`.
- Clean, well-proportioned headline + concise subtitle (`hero.title`, `hero.subtitle`) with strong typographic hierarchy.
- Below subtitle: single-line subtle trust metrics strip, computed dynamically from the actual channels array via `hero.metrics(total, realCustomers, twCount)`: total = channels.length, realCustomers = audienceType === "real-customers", twCount = localeRegion !== "global-en" (same rule as the current stats, currently 27 / 10 / 9). Keep it on one line at 390px if possible (smaller text allowed).
- Quick-start scenario chips (`hero.quickStart`), placed in the hero or at the top of the directory:
  1. taiwanRealCustomers → `audience=real-customers&region=zh-TW`
  2. mobileApp → `product=mobile-app`
  3. saasAi → `product=saas,ai-tool`
  4. freeOnly → `pricing=free`
  Clicking an inactive chip applies that exact preset (replacing other filters, and updating the URL through the existing URL-sync logic); clicking the active chip clears it cleanly (back to no filters). Highlight the currently matched preset chip (active when the current filter state equals exactly that preset). Chips must be buttons with aria-pressed and keyboard accessible.

## 2. Slim sticky filter bar (esp. 390px mobile first fold)
- Replace the heavy white multi-row filter box (and the matching Suspense fallback skeleton in page.tsx) with a lightweight sticky compact toolbar: `sticky top-14 sm:top-16 z-20 bg-[#FAFAF9]/95 backdrop-blur border-y border-[#E7E5E4]` (adjust top offset to the actual header height so it sits right under the sticky header).
- Contents: search input (`q`) + audience segmented control (`全部`/`All`, `真實客戶`, `混合受眾`, `開發者同行` — clicking 全部 clears the audience filter; clicking a specific audience selects exactly that one audience) + compact `篩選`/`Filters` toggle button with an active advanced-filter count badge (count of selected values across product, region, pricing, promo, platform).
- The `篩選` button toggles a clean collapsible advanced filter panel for Product Type, Region, Pricing, Promo Friendliness, Platform (closed by default). Use aria-expanded/aria-controls; Escape closes.
- On mobile (< sm), the toolbar may wrap to 2 compact rows, but keep it slim. Keep existing behavior: URL sync, debounce for search, browser back/forward sync, chips removable with ×, active filter chips row, empty state.
- CRITICAL 390px requirement: make the hero compact on mobile (< sm) and collapse advanced filters behind the single `篩選` button so that **the first channel card is clearly visible above the fold on a 390×844 viewport**. Verify by screenshotting at 390×844 (e.g. with Playwright against `npm run build && npx next start`) and inspecting the image.
- "清除篩選"/`filters.clearAll` shows ONLY when `hasActiveFilters(filters)` is true.
- Keep active filter chips removable with × and the result count (`filters.resultSummary`) visible. The quick-start chips and the result count must not push the first card below the fold on 390×844.

## 3. Channel card redesign
- Remove the colorful blue/purple/etc. letter square avatars (A/F/P) entirely.
- Replace with a unified warm stone icon tile (`bg-[#F5F5F4] border border-[#E7E5E4] text-[#18181B]`) with a clean geometric platform icon (lucide-react or minimal SVG) per platform: reddit, forum, directory, community, media, threads, discord, newsletter, social, x, fb-group. Decorative (aria-hidden).
- 4-layer hierarchy:
  1. Header: stone platform icon + channel name + subtle platform label + external-link arrow (ArrowUpRight). (The card links to the detail page as today; keep that.)
  2. Summary: CSS `line-clamp-2` (exactly 2 lines via CSS; NEVER JS character truncation).
  3. Badges & product tags: audience badge + promo friendliness badge + up to 3 product type pills (if more than 3, render a `+N` pill with accessible label `card.moreProductTypes(N)`).
  4. Footer separated by subtle top border `border-[#E7E5E4]/80`: pricing + verified date, and when `channel.caseStudies.some((cs) => Boolean(cs.sourceUrl))` show a distinct `含實戰案例` / `Case study` badge (`card.caseStudyBadge`).
- Hover: subtle lift (`hover:-translate-y-0.5`, respect reduced motion), warm orange border (`hover:border-orange-300`), gentle shadow transition.
- Keep equal card heights in a grid row. Keep `headingLevel` prop used by related channels.

## 4. Channel detail page: 2-column action-oriented layout
- Desktop (lg): left 2/3 main content + right 1/3 sticky action sidebar (`lg:sticky lg:top-24 lg:self-start`). Mobile stacks naturally, with the key CTA and specs accessible near the top (e.g. sidebar content placed after the title/summary but before the long sections on mobile, or CTA duplicated — prefer one DOM order that works: e.g. header, then on mobile the action block, then main sections; on desktop grid with sidebar on the right).
- Right sticky sidebar:
  - Primary #EA580C orange CTA `前往這個通路 ↗` / `Visit this channel ↗` (`channel.visitChannel`, target="_blank" rel="noopener noreferrer").
  - Scannable quick-specs table (`channel.quickSpecs`): audience (badge), promo friendliness (badge), pricing, region/language, last verified date + freshness badge (`FreshnessBadge`, the green "90 天內已驗證" badge).
  - One-click `複製發文避雷清單` / `Copy anti-ban checklist` client component `CopyChecklistButton.tsx`: builds a clean plain-text checklist of the channel name, URL, promo rules and anti-removal tips (guidance/dos/donts that exist) in the current locale using `channel.checklistText`, copies via `navigator.clipboard.writeText` with a safe fallback (e.g. textarea + execCommand) , and shows transient `已複製 ✓` / `Copied ✓` confirmation (`role="status"`); show the failure text if both fail. Build the text on the server and pass it as a prop if that keeps the client bundle small.
- Left main content with clear visual hierarchy:
  - Target audience & suitable product types overview.
  - Promo rules: light amber/orange left-border warning card (`border-l-4 border-amber-500 bg-amber-50/50`).
  - Anti-removal tips: light emerald/warm-white tip card (`border-l-4 border-emerald-600 bg-emerald-50/40`).
  - Case studies: editorial magazine blockquote-style card (e.g. `border-l-4 border-[#18181B]` or warm cream card with quotation styling) + clear external source button `查看案例來源 ↗` / `Read source ↗` (`channel.readCaseSource`) when sourceUrl exists. Keep the "example" badge logic for isExample.
  - Tags + related channels below.
- Preserve all existing `generateMetadata`, `generateStaticParams`, `dynamicParams`, `notFound()`, canonical/hreflang and JSON-LD exactly.

## 5. Dark charcoal newsletter banner + upgraded footer
- New `NewsletterBanner.tsx`: high-contrast #18181B dark charcoal banner with the dark-surface logo `/brand/firstatlas-icon-dark.svg` (28–32px, crisp, `alt="" aria-hidden="true"`, width/height attrs), headline `newsletter.banner.headline`, subcopy, and #EA580C orange submit button with dark input styling.
- `NewsletterForm` gets `variant?: "light" | "dark"` (default light) so validation/API/accessibility states stay unified. Dark variant: readable text, visible focus, error/success messages legible on dark background.
- Directory: place the dark banner inline inside the directory grid AFTER the first 6 cards (when ≥ 1 card shown; if fewer than 6 cards after filtering, show it after the last card). It must span the full grid width. The banner carries `id="newsletter-signup"` on the directory page so the header Newsletter CTA scrolls to and focuses it (keep the header CTA behavior working).
- Detail pages (and any page without the inline directory banner): render the dark banner right above the footer with `id="newsletter-signup"`, so every page has exactly one `#newsletter-signup`.
- Footer `SiteFooter.tsx`: remove the old light newsletter panel from the footer (no duplicate forms). Clean light footer with folded-map logo + FirstAtlas + concise tagline, language switch link (繁中 / EN, to the other locale's home), the "我們如何驗證通路" / "How we verify channels" note (`footer.howWeVerify`), plus `/llms.txt` and `/sitemap.xml` links and existing copyright/disclaimer. Keep the footer logo as is otherwise.

## 6. Polish
- Unify warm gray borders #E7E5E4, radii, and letter spacing; clean CJK/Latin mixed typography. Zero horizontal overflow at 390px and 1280px. Keep accessibility: focus-visible styles, labels, roles, contrast.

## Verify
Run npm run validate:data, npm run typecheck, npm run lint, npm test (unit tests should still pass; e2e tests will be updated by another agent, so e2e failures caused only by changed selectors/markup are expected — mention them), npm run build. Take screenshots at 1280×900 of /zh-Hant, /en?audience=real-customers&region=zh-TW, the dark banner scrolled into view, /zh-Hant/channels/ptt-ios, and at 390×844 of /zh-Hant; look at them yourself and fix visual problems (especially the mobile first-fold requirement). Report changes and results. Leave uncommitted.
