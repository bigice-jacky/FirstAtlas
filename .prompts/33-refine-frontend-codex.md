# Pre-launch refinements, part B: frontend UI & CSS

Repo: /workspace/first-users-directory (Next.js 15.5, Tailwind v4, bilingual zh-Hant default + en, lucide-react icons). Local only: do NOT deploy, push or commit. Leave changes uncommitted.

The full 5-group spec is in `.prompts/refine-spec.md` — read it carefully. Part A (data + i18n) is already committed: Future Tools calibrated to mixed (real-customer count is now 9), and new i18n keys added in both locales: `nav.newsletterShort`, `site.brandSubtitle` (EN now `First-User Channel Atlas`), `hero.quickStart.chips.taiwanZh`, `hero.quickStart.chips.realCustomersOnly`, `filters.advanced.toggle` (now 進階篩選 / More filters), `card.openDetails(name)`, `card.keyRule`, `channel.jumpToCaseStudy`, `newsletter.compact.{heading,subcopy}`. Read `git show HEAD -- src/lib/i18n.ts` to see them. Do NOT edit `src/lib/i18n.ts`, data files or tests. If you truly need a missing string, report it instead of editing i18n.

You own the frontend: `src/components/SiteHeader.tsx`, `DirectoryClient.tsx`, `ChannelCard.tsx`, `NewsletterBanner.tsx`, `NewsletterForm.tsx`, `SiteFooter.tsx`, `src/app/[locale]/page.tsx`, `src/app/[locale]/channels/[slug]/page.tsx`, `src/app/globals.css` (and other components if needed, e.g. CopyChecklistButton).

Implement Groups 1.4 (locale-specific first quick-start chip: zh-Hant `taiwanZh` preset { region: "zh-TW" }; EN `realCustomersOnly` preset { audience: "real-customers" }; other 3 chips unchanged; preset active-state matching must work), and all of Groups 2, 3, 4, 5.

Notes / decisions:
- Group 4 newsletter id: simplest robust choice — keep `id="newsletter-signup"` on the dark banner before the footer on the detail page (it already exists there), and give the sidebar compact form NO id="newsletter-signup" (use another id or none). On directory pages the existing in-grid banner keeps the id. Verify exactly one #newsletter-signup per page and that the header newsletter button still scrolls to it and focuses the email input. The header button on detail pages should still work.
- Case-study jump link only when the channel has at least one case study with content; the section must exist with id="case-study" and scroll-mt-24. If a channel has no case study, neither the link nor a dangling anchor.
- Related channels: ensure 2–3 related cards render at the bottom; keep existing logic if it already yields 2–3.
- Card rule snippet: use the first promo rule; if none, the first anti-removal tip/guidance. Truncate only via CSS line-clamp-1, never by cutting the string.
- Card arrow → : the card links to the in-site detail page; the arrow must be ArrowRight (or equivalent →), aria-hidden.
- Filter count: rename the button label to the new `filters.advanced.toggle` (進階篩選 / More filters) and keep the badge counting only the active facets inside the drawer (product, region, pricing, promo, platform), with the existing clear aria-label. Audience segmented control is outside the drawer and not counted.
- Active states #18181B: check chips, audience segments, drawer options, and any active filter chip styling; orange must remain only for primary CTAs and brand dot. Links/focus rings: keep focus visible (use a visible focus ring, not orange fill).
- Mobile quick-start row: at < sm single-line horizontal scroll, hidden scrollbar; at sm+ normal wrap. Chips must remain keyboard reachable.
- Keep accessibility: aria-pressed on toggle chips, labels on forms, unique input ids for multiple newsletter forms on one page.
- No horizontal overflow at 390px.

Verify: npm run typecheck, npm run lint, npm run build must pass. Optionally run the site locally and look at it, but stop any servers you start (don't kill processes you didn't start). Tests will be updated afterwards by someone else; don't edit tests.

Report: files changed, what was implemented per group, any spec item not done or interpreted differently, and check results.
