# TON-10 part A: i18n dictionary additions for the FirstAtlas UI redesign

Repo: /workspace/first-users-directory (Next.js 15 App Router, TS, Tailwind 4, bilingual zh-Hant default + en). Local only: do NOT deploy, push, or git commit.

Context: the frontend is about to be redesigned (hero with trust pill + metrics strip + quick-start chips, slim sticky filter bar with collapsible advanced filters, redesigned cards, 2-column detail page with a "copy anti-ban checklist" button, dark charcoal newsletter banner, upgraded footer). Your job is ONLY to add/adjust the bilingual strings in `src/lib/i18n.ts` (types + both locale dictionaries) that the frontend will need, and extend `tests/unit/i18n.test.ts` for them. Do NOT change components, pages, CSS, e2e tests or scripts (other agents do those next). Keep all existing keys working (don't remove keys other code uses; you may leave unused ones).

Read `src/lib/i18n.ts` first and follow its existing structure/style (typed dictionary interface, zh-Hant and en dictionaries). Move any UI copy that is currently hardcoded in components into the dictionary if it is part of the redesign (e.g. the directory page hero subtitle, the "Showing N of M channels" result count, the "All" audience button label, the search placeholder, the "Clear search" label) — adding keys is fine; do not edit the components that currently hardcode them.

Required strings (use exactly these where given):

Hero:
- Trust pill: zh-Hant `2026 實測驗證 · 拒收開發者自嗨清單`; en `Verified for 2026 · Skip builder echo chambers`
- Metrics strip (function of three numbers computed from data): zh-Hant `{total} 個實測通路 · {realCustomers} 個純真實客戶 · {twCount} 個台灣繁中`; en `{total} verified channels · {realCustomers} real-customer · {twCount} Taiwan / zh-Hant`
- A concise hero subtitle per locale if the existing hero.subtitle is too long (keep it short, one or two lines; e.g. zh-Hant 「依受眾與產品類型找到合適的推廣通路，掌握發文規則與避雷技巧。」 / en "Find where your real customers are, and learn each channel's promo rules before you post.").
- Quick-start section label (e.g. 「快速開始」 / "Quick start") and 4 chips:
  1. 「找台灣繁中真實客戶」 / `Taiwan real customers`
  2. 「推廣 Mobile App」 / `Promote Mobile App`
  3. 「推廣 SaaS／AI 工具」 / `SaaS & AI tools`
  4. 「只看免費通路」 / `Free channels only`

Filters:
- Advanced filters toggle button: 「篩選」 / "Filters"; accessible labels for opening/closing it and for the active advanced-filter count badge (e.g. 「已套用 N 個進階篩選」 / "N advanced filters applied").
- Audience segmented control: 「全部」 / "All" plus existing audience labels.
- Result count function: zh-Hant `顯示 {shown} / {total} 個通路`; en something like `Showing {shown} of {total} channels`.

Card:
- Case study badge: 「含實戰案例」 / `Case study`
- Accessible label for the "+N" more-product-types pill (e.g. 「另外 N 種產品類型」 / "N more product types").

Detail page:
- Visit CTA: 「前往這個通路」 / "Visit this channel"
- Quick specs heading (e.g. 「通路速覽」 / "Channel at a glance") and row labels (audience, promo friendliness, pricing, region/language, last verified) — reuse existing labels where they exist.
- Copy checklist button: 「複製發文避雷清單」 / `Copy anti-ban checklist`; copied state 「已複製 ✓」 / `Copied ✓`; failure state (e.g. 「複製失敗，請手動選取」 / "Copy failed, please select manually").
- Checklist plain-text headings used when building the copied text: channel name/URL line, promo rules heading, anti-removal tips heading (guidance/dos/donts), attribution line like 「來源：FirstAtlas」 / "Source: FirstAtlas".
- Case study source button: 「查看案例來源」 / `Read source`.
- Section headings already exist for promo rules / anti-removal tips / case studies; keep them.

Newsletter dark banner:
- Headline: 「每週 3 個實測帶出真實用戶的通路＋不踩雷發文範本」 / `3 tested channels that bring real users + anti-ban post templates every week`
- Short subcopy (e.g. reuse newsletter.privacy/description, or add a concise line like zh 「每週一封，隨時可退訂。」 / en "One email a week. Unsubscribe anytime.").
- Small eyebrow label optional (e.g. 「FirstAtlas 週報」 / "FirstAtlas weekly").

Footer:
- 「我們如何驗證通路」 / `How we verify channels` heading + brief note explaining manual rule verification and last-verified date tracking (e.g. zh 「每個通路都由人工閱讀版規與近期貼文確認宣傳規則，並記錄最後驗證日期；超過 90 天未驗證會標示提醒。」 / en "We read each channel's rules and recent posts by hand, record the last verified date, and flag entries not verified in 90 days."). Verify against how FreshnessBadge actually works before claiming the 90-day behavior; adjust wording to match reality.
- Language switch label for footer (reuse nav.switchLanguage).

Unit tests: extend `tests/unit/i18n.test.ts` to assert the exact required strings above in both locales, that both dictionaries have identical key shapes for new sections, and that the metrics/result-count functions interpolate numbers correctly.

Verify: npm run validate:data, npm run typecheck, npm run lint, npm test. Report which keys you added (with paths) and the command results. Leave everything uncommitted.
