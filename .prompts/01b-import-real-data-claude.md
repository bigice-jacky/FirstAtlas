We just received the first batch of 27 REAL, verified channels at `/workspace/first-users-directory/channels.json` (18 global EN + 9 zh-Hant/TW). Update the Phase 1 backend cleanly to import and serve these 27 real channels in place of the 14 synthetic sample channels.

First inspect `/workspace/first-users-directory/channels.json` and the existing files in `src/lib/`, `data/`, `scripts/`, and `src/app/`.

Requirements:
1. **Extend Enums & Schema without dropping any data** (`src/lib/schema.ts`, `data/channels.schema.json`, `src/lib/i18n.ts`):
   - Add `"content-creator"` to `PRODUCT_TYPES` (maps from `"Content/Creator"`).
   - Add `"community"`, `"media"`, `"social"` to `PLATFORMS` (while keeping existing `"reddit"`, `"x"`, `"threads"`, `"fb-group"`, `"discord"`, `"directory"`, `"newsletter"`, `"forum"`).
   - Update `antiRemovalTips` in `ChannelSchema` (and JSON Schema) so it faithfully supports BOTH:
     - real imported guidance bullets/text (`guidance?: LocalizedList`)
     - structured `dos?: LocalizedList` and `donts?: LocalizedList`
     (with a schema refinement requiring at least `guidance` or `dos`/`donts` to be present). Do NOT fabricate fake dos/donts when importing from `channels.json`.
   - Update `CaseStudySchema` so `summary: LocalizedText` is required, `sourceUrl?: HttpUrl` is optional, `isExample: boolean` (default `false`), and `title?: LocalizedText` and `takeaway?: LocalizedText` are optional — so `channels.json`'s `case_study` (`summary_zh`, `summary_en`, `url`) is preserved 100% faithfully without inventing text.
   - Update `src/lib/i18n.ts` dictionaries (`zh-Hant` and `en`) with clean, natural labels for the new `content-creator` product type and `community`, `media`, `social` platform types.
   - Update `src/lib/seo.ts` and `src/lib/channel-filters.ts` to handle the updated `antiRemovalTips` and `CaseStudy` shapes cleanly.

2. **Idempotent Import Script (`scripts/import-channels.ts` + `"import:data"` in `package.json`)**:
   - Add `"import:data": "tsx scripts/import-channels.ts"` to `package.json`.
   - Reads `channels.json` from the repo root (or path passed as CLI arg).
   - Maps every field faithfully:
     - `id` -> `slug`
     - `name["zh-Hant"]`, `name.en` -> `name: { zhHant, en }`
     - `url` -> `url`
     - `platform_type` -> `platform`
     - `product_types` -> `productTypes` (`"SaaS"`->`"saas"`, `"Mobile App"`->`"mobile-app"`, `"AI Tool"`->`"ai-tool"`, `"Developer Tool"`->`"devtool"`, `"Consumer App"`->`"consumer"`, `"B2B"`->`"b2b"`, `"Content/Creator"`->`"content-creator"`)
     - `audience_type` -> `audienceType` (`"end_users"`->`"real-customers"`, `"builders"`->`"builders"`, `"mixed"`->`"mixed"`)
     - `language_region` -> `localeRegion` (`"global_en"`->`"global-en"`, `"zh_hant_tw"`->`"zh-TW"`)
     - `cost` -> `pricing`
     - `self_promo_friendliness` -> `promoFriendliness` (`"high"`->`"high"`, `"medium"`->`"medium"`, `"low"`->`"strict"`)
     - `summary`, `target_audience` -> `summary`, `targetAudience`
     - `promo_rules` -> `promoRules` (split on `；` / `;` cleanly into trimmed non-empty bullet items, preserving 100% of the text, or 1-item array if no semicolons)
     - `anti_ban_tips` -> `antiRemovalTips: { guidance: { zhHant: [...], en: [...] } }` (preserving 100% of the real text without inventing anything)
     - `case_study` -> `caseStudies: [{ summary: { zhHant: summary_zh, en: summary_en }, ...(url ? { sourceUrl: url } : {}), isExample: false }]`
     - `last_verified_date` -> `lastVerifiedAt`
     - `sampleData: false`
     - `tags`: clean deduplicated lowercase tags derived from `id`, `platform_type`, `product_types`, `language_region`.
   - Validates every converted channel with `ChannelSchema` before writing.
   - Removes any stale `data/channels/*.json` files not in the import set (so the 14 old synthetic files are cleanly replaced by the 27 real channel files) and writes formatted JSON with trailing newline.
   - Must be idempotent (running `npm run import:data` twice produces identical files).

3. **Conditional Sample Data & Example Badges**:
   - In `src/app/[locale]/page.tsx` and `src/app/[locale]/channels/[slug]/page.tsx`, ensure any "sample data" notice is strictly conditional on `channels.some((c) => c.sampleData)` (or `channel.sampleData`), and any "example" badge on a case study is strictly conditional on `caseStudy.isExample === true`.

4. **Update `data/README.md`**:
   - Document both direct per-file editing under `data/channels/<slug>.json` AND batch importing/re-importing from `channels.json` via `npm run import:data && npm run validate:data`.
   - Update enum tables to include `content-creator`, `community`, `media`, `social`.

5. **Run & Verify**:
   - Run `npm run import:data`
   - Run `npm run validate:data` (must confirm 27 valid channels)
   - Run `npm run typecheck`
   - Run `npm run lint`
   - Run `npm run build`
   Do NOT commit to git yet.