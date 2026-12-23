
## Exact 5-Group Specification

### Group 1: Copy, Classification & Trust Calibration
1. Newsletter banner & compact form copy (zh-Hant + EN): replace "每週 3 個實測帶出真實用戶的通路..." everywhere with sustainable copy:
   - zh-Hant: `每週 1 個通路規則深拆＋不踩雷發文範本`
   - EN: `1 channel rule deep-dive + anti-ban post template every week`
   Update any related subcopy/descriptions so nothing still promises "3 channels per week".
2. Honest verification + curation framing:
   - Hero trust pill: zh-Hant `2026 人工核對板規 · 拒收開發者自嗨清單`; EN `2026 rules manually verified · Skip builder echo chambers`
   - Hero metrics strip (numbers computed dynamically from channels):
     - zh-Hant: `精選 {total} 個有驗證規則的通路 · {realCustomers} 個純真實客戶 · {twCount} 個台灣繁中`
     - EN: `{total} curated channels · {realCustomers} real-customer · EN & zh-Hant`
3. Calibrate AI directory audience_type in channels.json: inspect all directory/AI-directory entries in channels.json (especially Future Tools, There's An AI For That, or any other AI tool directory currently marked end_users). Any AI tool directory whose audience skews toward a mix of early adopters / AI enthusiasts / makers rather than pure end-customers should be calibrated to "audience_type": "mixed". Re-run `npm run import:data && npm run validate:data` so data/channels/*.json and channels.json stay 100% synced. Record exactly which channel(s) were calibrated and the resulting realCustomers count.
4. Locale-specific 1st Quick-Start Chip:
   - zh-Hant 1st chip: `台灣繁中通路` → region=zh-TW (shows all 9 Taiwan/zh-Hant channels). Remaining 3 chips stay (推廣 Mobile App, 推廣 SaaS／AI 工具, 只看免費通路).
   - EN 1st chip: `Real customers only` → audience=real-customers. Remaining 3 chips stay (Promote Mobile App, SaaS & AI tools, Free channels only). Taiwan/zh-Hant remains available in the advanced region filter.

### Group 2: English Positioning & Bilingual Navbar Alignment
- EN navbar FirstAtlas adds subtitle `First-User Channel Atlas` (zh-Hant keeps `首批用戶通路圖鑑`).
- Fixed navbar height `h-16` across both locales and breakpoints so switching zh-Hant <-> EN never causes vertical jump.
- Logo mark to wordmark gap: `gap-2.5` (~10px).
- Subtitle styling: lighter `text-[11px] text-zinc-400`, hidden on mobile (`hidden sm:block`) to prevent crowding at 390px.
- Top-right newsletter button on mobile (< sm): show concise text `週報` (zh-Hant) / `Weekly` (EN) beside the envelope icon (never icon-only). Desktop keeps full CTA text.

### Group 3: Channel Card Differentiation & Visual Noise Reduction
- Top-right indicator arrow on cards: change ↗ (ArrowUpRight) to → (ArrowRight) to indicate in-site navigation to the detail page. Keep ↗ exclusively for external links (like 前往這個通路 ↗ on the detail page).
- Add a 1-line key rule / anti-ban snippet (line-clamp-1 with a subtle small rule/shield icon, pulling the concise first promo rule or anti-removal tip) on each card so the anti-ban value prop stands out right on the directory page.
- Tag de-noising: colored pill badges ONLY for Audience Type and Promo Friendliness. Product type tags: subtle borderless `bg-stone-100/70 text-zinc-500` (max 3 pills + +N). Bottom-right 含實戰案例 / Case study indicator: borderless orange small icon + text (`text-[#EA580C]`, no background/border box).
- Bottom alignment: card inner container uses `flex flex-col h-full`, summary stays `line-clamp-2`, bottom metadata row uses `mt-auto` so all 3 columns align cleanly along the bottom even when an EN card title wraps onto 2 lines.

### Group 4: Channel Detail Page Retention & 390px Mobile First-Fold
- Detail page:
  - Add a compact newsletter signup form inside the right sticky sidebar right below the 複製發文避雷清單 button (reusing NewsletterForm cleanly; keep id="newsletter-signup" unique on the page — e.g. put id="newsletter-signup" on the dark banner before the footer, or on the sidebar form if you remove duplicate forms; ensure document.querySelectorAll('#newsletter-signup').length === 1 and clicking the header Newsletter button scrolls smoothly and focuses the email input).
  - Ensure 2–3 related channel recommendation cards render cleanly at the bottom of the detail page.
  - For channels that have case studies (channel.caseStudies.length > 0), add a `看實戰案例 ↓` / `Jump to case study ↓` anchor link (in the detail header or right sidebar) linking to #case-study (put id="case-study" with scroll-mt-24 on the case study section).
- 390px Mobile First-Fold: lay out the 4 quick-start chips in a single-line horizontal scroll row on mobile (`flex flex-nowrap overflow-x-auto whitespace-nowrap` with hidden scrollbar) + tighten Hero vertical padding on < sm so the first channel card sits even cleaner above the fold on 390×844.

### Group 5: Visual Polish & Filter Count Clarity
- Detail page editorial cards: replace heavy full-fill yellow/green warning boxes on Promo Rules and Anti-Removal Tips with crisp white or ultra-light #FAFAF9 surface + thin left border (`border-l-2 border-orange-500` for Promo Rules, `border-l-2 border-emerald-600` for Anti-Removal Tips) + small colored icon beside each section heading.
- Unified #18181B charcoal active state: ALL active filter states (quick-start chips, audience segmented control, active filter options inside the drawer) use solid #18181B background with white text. Strictly reserve #EA580C brand orange for primary CTAs (前往這個通路, 免費訂閱) and the brand dot.
- zh-Hant Hero orange dot: refine the size and baseline of the orange dot in `找到你的第一批用戶.` so it visually aligns cleanly with both the EN headline period and the logo's center orange dot.
- Unambiguous filter count: make the 篩選 / Filters button count completely clear and consistent with the drawer contents (e.g. if the button opens the advanced filter drawer containing product/region/pricing/promo/platform, either label it 進階篩選 / More filters when counting only drawer facets, OR have the badge show the exact count of active drawer facets with clear aria-label — avoid any mismatch where selecting an audience tab makes users wonder why Filters doesn't show 1).
