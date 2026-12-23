Fix the following findings from Claude Code's Phase 2 frontend code review in /workspace/first-users-directory:

1. **H2 + M1 (`src/components/DirectoryClient.tsx`, `src/lib/channel-filters.ts`)**:
   - In `serializeFilterParams`, normalize `q` the exact same way as `parseFilterParams` (`.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH)`) so double spaces never mismatch.
   - In `DirectoryClient.tsx`, keep local state as the source of truth while the user is typing. Write URL updates with `window.history.replaceState(null, "", url)` (instead of triggering an RSC round-trip via `router.replace` on every keystroke). Debounce URL writes for `q` (~250ms); write facet filter toggles immediately. Track the last serialized URL written in a ref so we only pull URL search params back into state on genuine external navigation (e.g. back/forward or link click).
2. **H1 (`src/app/[locale]/channels/[slug]/page.tsx`)**:
   - Avoid freezing `Date.now()` at static build time for the "Within 90 days" freshness badge: create a small `"use client"` `FreshnessBadge` component that renders a neutral verified-date pill on SSR and adds the freshness indicator in `useEffect` (zero hydration mismatch).
3. **M3 (`src/components/SiteHeader.tsx`)**:
   - Add a `<Suspense>` fallback for the language switcher that renders the exact same `繁中` / `EN` links using `usePathname()` (without `useSearchParams`), so SSR HTML and crawlers always see the language switcher links with zero layout shift.
4. **M2 (`src/app/[locale]/page.tsx`)**:
   - Provide a lightweight static placeholder of the search/filter bar in the `<Suspense>` fallback above the cards to avoid layout shift on hydration.
5. **M4 + M5 (`src/components/NewsletterForm.tsx`, `src/components/SiteHeader.tsx`)**:
   - Use React's `useId()` for input and feedback ids so multiple `NewsletterForm` instances never collide.
   - Update Header Newsletter CTA to be an `<a href="#newsletter-signup">` that smoothly scrolls and focuses `document.querySelector<HTMLInputElement>("#newsletter-signup input[type='email']")`.
   - Keep `role="status" aria-live="polite"` fixed for success/info states and render a separate `role="alert"` element only when there is an error; set `aria-invalid` on the input for error states.
6. **M6 (`src/app/globals.css`)**:
   - Change `body` from `overflow-wrap: anywhere` to `overflow-wrap: break-word`, keeping `anywhere` only where long URLs/tags need it.
7. **L1–L6 (`DirectoryClient.tsx`, `ChannelCard.tsx`, `[slug]/page.tsx`, `layout.tsx`)**:
   - Add `role="group"` and localized `aria-label` on active filter chips and audience pills; show selected count on facet `<summary>` (e.g. `Platform (2)`); add `[&::-webkit-details-marker]:hidden` for Safari; scope outside-click listener with a ref; add `headingLevel?: "h2" | "h3"` to `ChannelCard` and use `"h3"` in Related channels; style the skip link nicely on focus.

After fixing, run `npm run typecheck && npm run lint && npm run build` and verify all three pass cleanly. Do NOT commit to git.