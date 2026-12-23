# TON-10 part B review (Claude Code): FirstAtlas frontend UI redesign

Reviewed: Codex's uncommitted redesign (9 modified files + `NewsletterBanner.tsx`, `CopyChecklistButton.tsx`) against `.prompts/27-redesign-frontend-codex.md`.
Verdict: **Approve with small fixes (applied).** All 6 requirement groups are implemented, and the critical 390×844 first-fold requirement is met. I fixed 7 small issues directly. Nothing larger is blocking.

## How it was verified

- `npm run validate:data` ✓ (27 files) · `npm run typecheck` ✓ · `npm run lint` ✓ · `npm test` ✓ (6 files, 254 tests) · `npm run build` ✓ (`/[locale]` 8.44 kB / 149 kB first load, detail 2.78 kB / 117 kB).
- Ran `next start`. **Note:** port 3300 was already held by a stale `next-server` from 12:03 that I did not start. It served an old `.next` (chunk 404s → `ChunkLoadError` after hydration). I left it running and used **port 3301** instead. That stale server, plus several other old `next-server` processes from 10:13 to 13:05, are still running and should be cleaned up by whoever owns them.
- Playwright screenshots, all inspected: 1280×900 `/zh-Hant`, `/en?audience=real-customers&region=zh-TW`, dark banner scrolled into view, `/zh-Hant/channels/ptt-ios` (full page incl. footer), sticky sidebar scrolled; 390×844 `/zh-Hant`, `/en`, detail (fold + full), `?audience=builders&pricing=free&region=zh-TW` (3 results), `?q=zzzzqqq` (0 results).
- Measured on every page: `scrollWidth == clientWidth` at 390 and 1280 (no horizontal overflow), and exactly **1** `#newsletter-signup`, both in SSR HTML and after hydration.
- **390×844 first fold:** the first card spans y = 518–769 px (fully visible) on `/zh-Hant` and `/en`. With 3 active filter chips it starts at 568 px, with its header, summary and badges visible.
- Interaction script (Playwright, clipboard permissions granted, newsletter API mocked with `page.route` so no subscriber is written). No page errors or console errors.

| Check | Result |
|---|---|
| Presets: exact params | `?audience=real-customers&region=zh-TW`, `?product=saas%2Cai-tool`, `?pricing=free`, `?product=mobile-app` ✓ |
| Preset switch / toggle off / highlight | Choosing another preset replaces the current one; clicking the active chip resets to `""`; `aria-pressed` follows an exact-state match; Enter and Space both work ✓ |
| Audience segmented control | Single-select (`?audience=builders` only); 全部 clears it ✓ |
| Drawer | `aria-expanded` false→true, `hidden` toggles, `aria-controls` points at the panel; count badge "2" with label "收合進階篩選 · 已套用 2 個進階篩選"; Escape closes it and returns focus to the trigger ✓ |
| Clear-all | Hidden with no filters; shown when filters are active; clicking it resets the URL to `""` ✓ |
| Search debounce | URL unchanged right after typing; `?q=ptt` after 250 ms ✓ |
| Back/forward | Detail → back restores `?product=mobile-app`, the chip highlight and "13 / 27" ✓ (filter changes use `replaceState`, as before) |
| Header CTA | Scrolls to the banner (top at 160 px, below the sticky header and toolbar) and focuses the email input ✓ |
| Newsletter | Invalid email → `role=alert` "請輸入有效的電子郵件地址。" plus `aria-invalid=true`; valid → `role=status` success text; both readable on the dark background ✓ |
| Copy checklist | "Copied ✓" in `role=status`; the clipboard holds a clean plain-text checklist (title, channel+URL, promo rules, anti-removal groups as `- [ ]`, attribution). With `navigator.clipboard.writeText` rejected, the textarea/`execCommand` fallback still reports success and focus returns to the button ✓ |
| Suspense fallback vs hydrated layout shift | Fixed (see F3): first card top is identical with and without JS at 390/640/800/1024/1280 |

## Findings

| # | Severity | File | Issue | Fixed? |
|---|---|---|---|---|
| F1 | Medium | `src/components/DirectoryClient.tsx` | The active quick-start chip's `aria-pressed:bg-orange-50` (in the `.pill` rule, components layer) was overridden by the chip's `bg-white` utility (utilities layer wins). The active preset got only an orange border and text, with no tint, so it was weaker than intended. | ✅ Added `aria-pressed:bg-orange-50` at utility level |
| F2 | Medium | `src/components/DirectoryClient.tsx` | The Escape listener is attached to `document` while the drawer is open and always focused the trigger. Pressing Escape anywhere (e.g. while typing in the newsletter input far down the page) closed the drawer and **jumped focus and scroll back** to the toolbar. | ✅ Focus returns to the trigger only when focus was inside the panel. Escape still closes the drawer from anywhere. Verified both cases |
| F3 | Medium | `src/app/[locale]/page.tsx` | The Suspense fallback placeholders (`h-24 lg:h-16`, `h-26 lg:h-17`, `h-14`) didn't match the real presets, toolbar and result row between 640 and 1023 px. Layout shifted by +32 px at 800 px and −14 px at 640 px, with a 2–4 px shift elsewhere. | ✅ Heights now match exactly (`h-24 sm:h-28 md:h-[66px]`, `h-[106px] lg:h-[66px]`, `h-[52px]`); zero shift at all measured widths |
| F4 | Low | `src/components/DirectoryClient.tsx` | The drawer used the generic DOM id `advanced`, which could collide with other ids. | ✅ Renamed to `advanced-filters` |
| F5 | Low | `src/app/[locale]/channels/[slug]/page.tsx` | The checklist always emitted the "避免被刪文 / Avoid getting removed" heading, even when a channel has no guidance/dos/donts (all optional in the schema). That would leave an empty section in the copied text. | ✅ The heading is emitted only when at least one tip group exists |
| F6 | Low | `src/app/[locale]/channels/[slug]/page.tsx` | The 案例 and 標籤 sections overrode `.detail` styles (`mt-8`, `text-xl font-semibold`). Vertical rhythm (32 px vs 20 px) and heading weight were inconsistent with the first three sections. | ✅ Removed the overrides so all sections share the `.detail` styles |
| F7 | Nit | `src/components/ChannelCard.tsx` | The case-study badge's `py-1` made card footers that have the badge ~4 px taller, so pricing/date baselines didn't line up across a grid row. | ✅ `-my-1` on the badge |
| F8 | Info (intentional deviation) | `DirectoryClient.tsx` / `NewsletterBanner.tsx` | With **0 results**, `DirectoryGrid` still renders the dark banner, directly after the empty-state panel. The spec says "banner only when ≥ 1 card shown", but the footer copy is suppressed on the directory path. Following the spec literally would leave the page with **no** `#newsletter-signup` and break the header CTA, which conflicts with "every page has exactly one". The current result looks the same as an above-footer banner (see the 390×844 0-results screenshot). | Kept as is (recommended). Change it only if product prefers no banner on empty results, in which case the footer fallback must then show on the directory |
| F9 | Info (pre-existing) | `src/app/[locale]/not-found.tsx` | Unknown paths (`/zh-Hant/nope`, `/zh-Hant/channels/nope`) return 404 using **Next's built-in error page** (no layout, header, footer or banner), because `dynamicParams = false` and there's no root not-found/layout. `[locale]/not-found.tsx` is effectively unreachable. If it were rendered, the footer banner would appear once (path ≠ `/{locale}`), so there's no duplicate-id risk. | Not fixed (pre-existing, out of scope) |
| F10 | Info | `src/app/[locale]/page.tsx` | The Suspense fallback also renders `DirectoryGrid` (with the banner id). It is only in the prerendered HTML until `DirectoryClient` replaces it, and the two never coexist. Measured 1 id before and after hydration. | No issue |
| F11 | Nit | `src/components/DirectoryClient.tsx` | The toggle's `aria-label` switches between "展開/收合進階篩選" ("Show/Hide advanced filters") and `aria-expanded` also conveys the state, so screen readers announce it twice. The visible text "篩選/Filters" is contained in the name, so label-in-name passes. | Not changed (strings are dictionary-defined for this purpose) |
| F12 | Nit | `src/app/globals.css` | The `@theme` block overrides `stone-50/100/200`, `zinc-900`, `orange-50/600` with the brand hexes. These are near-identical to Tailwind's defaults, so the change is harmless and pins the palette. | No change |

## Requirement-by-requirement notes

1. **Hero** ✓ The stat boxes are gone. The trust pill, headline (with orange period) and subtitle are in place. The metrics strip is computed from the data and reads "27 個實測通路 · 10 個純真實客戶 · 9 個台灣繁中" on one line at 390 px. The 4 presets are `<button aria-pressed>` in a labelled group; on mobile they form a 2×2 grid, and the "快速開始" label shows only at lg.
2. **Sticky toolbar** ✓ It sticks at `top-14 sm:top-16`, matching the header's `h-14 sm:h-16`. It holds search with a clear button, the segmented control, and the 篩選 button with count badge (badge `aria-hidden`, count in the label). The panel is collapsed by default, `max-h-[45dvh]` and scrollable. Active chips are removable with ×, and the result summary is a `role=status`. The empty state is kept.
3. **Card** ✓ Letter avatars are gone. Each card has a stone tile with a lucide icon per platform (all 11 mapped, SVGs `aria-hidden`), uses CSS `line-clamp-2` with `min-h-11` (no JS truncation), shows at most 3 product pills plus `+N` with an `aria-label`, and shows the case-study badge only when `caseStudies.some(cs => cs.sourceUrl)`. Hover lifts the card (`motion-safe:`) and adds an orange border and shadow. Cards in a row have equal heights. The `headingLevel` prop is kept.
4. **Detail** ✓ On lg the grid is `[2fr_1fr]` with an `lg:sticky lg:top-24 lg:self-start` sidebar. The DOM order (header → sidebar → main) puts the CTA and specs right after the summary on mobile (verified at 390×844). The orange 19px bold CTA has `target=_blank rel=noopener noreferrer`, and the 19px size makes it large text, so white on #EA580C passes 3:1. The specs `<dl>` includes FreshnessBadge. The amber promo card, emerald tips card and blockquote-style case-study cards (with "查看案例來源 ↗" and the isExample badge) are in place. The checklist is built on the server and passed as a prop, which keeps the client component tiny. `generateMetadata`, `generateStaticParams`, `dynamicParams`, `notFound()`, canonical/hreflang and JSON-LD are untouched in the diff.
5. **Newsletter / footer** ✓ The dark #18181B banner uses the 30px dark-surface logo (`alt="" aria-hidden`) and an orange 19px bold submit button. Validation, focus and messages work on the dark background. The banner is inline after 6 cards at `col-span-full`, or after the last card when there are fewer, and appears above the footer on all other pages. The footer's light newsletter panel was removed. The footer has the logo, tagline, other-locale link, "我們如何驗證通路" note, llms.txt/sitemap links, © and disclaimer. Brand assets (`src/app/icon.svg`, `apple-icon.png`, `public/`, manifest, seo, sitemap) are unchanged per `git diff`.
6. **Polish** ✓ Warm stone borders are unified; there is no overflow at 390 or 1280. Focus-visible outlines are global, with an orange-300 outline inside the dark form. No hydration warnings were seen.

## E2E (informational)

`E2E_SKIP_BUILD=1 npx playwright test`: **84 passed, 12 failed** (6 per project). All failures come from the intended UI changes, not regressions:
- `multi-facet filtering…` looks for the old `<details>/<summary>` facet panel.
- `language switcher preserves active query params` expects multi-select audience (`real-customers,builders`); audience is now single-select by spec.
- `channel detail › renders all required fields` expects region inside `main header`; it now lives in the sidebar specs.
- `card summaries render in full` (4 tests) assert full un-clipped summaries; the spec now requires `line-clamp-2`.

These tests need updating by the test agent.

## Files I changed

- `src/components/DirectoryClient.tsx`: F1, F2, F4
- `src/app/[locale]/page.tsx`: F3
- `src/app/[locale]/channels/[slug]/page.tsx`: F5, F6
- `src/components/ChannelCard.tsx`: F7

All changes are left uncommitted. I stopped my own server on port 3301. The pre-existing servers I didn't start are still running (see above).
