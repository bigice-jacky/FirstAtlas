# Pre-launch refinements, part A: data calibration + i18n copy

Repo: /workspace/first-users-directory (Next.js 15.5, bilingual zh-Hant default + en). Local only: do NOT deploy, push or commit. Leave changes uncommitted.

Read the full spec in `.prompts/refine-spec.md`. You own ONLY: `channels.json`, `data/channels/*.json`, `src/lib/i18n.ts`. Frontend components/pages/CSS will be done afterwards by Codex; do NOT edit them. Do not edit tests (done later).

Tasks:
1. Group 1.3 data calibration. Inspect every directory / AI tool directory entry in channels.json, especially `future-tools` and `theresanaiforthat` (both currently `end_users`). Look at their target_audience, summary, promo rules. Calibrate to `"audience_type": "mixed"` any AI tool directory whose audience skews toward a mix of early adopters / AI enthusiasts / makers rather than pure end-customers. Future Tools ("General users and AI enthusiasts looking for AI tools") is expected to become mixed; judge TAAFT on its own text ("...plus AI enthusiasts (mostly end users)") and justify. Do not change non-AI directories such as AlternativeTo unless clearly warranted. Then run `npm run import:data && npm run validate:data` and confirm data/channels/*.json match channels.json. Report which channels were calibrated, the justification, and the resulting real-customer (end_users) count.
2. Group 1.1, 1.2 copy in both locales, exactly as specified. Search the whole repo (src, data, scripts, tests ignored) for any remaining "每週 3 個" / "3 tested channels" / "3 channels per week" promises, including metadata descriptions, /llms.txt source, JSON-LD, README/data README, and list them; fix only those in i18n.ts and report the rest.
3. Group 1.4: add the locale-specific first quick-start chip labels (`台灣繁中通路`, `Real customers only`). Keep existing labels for the other 3 chips. If the preset keys are coupled to DirectoryClient (current key `taiwanRealCustomers`), add new i18n keys without breaking the build; note in your report what Codex must wire.
4. Group 2: EN navbar subtitle `First-User Channel Atlas` (add a brand subtitle key for EN if missing/empty; zh keeps `首批用戶通路圖鑑`). Mobile newsletter button labels `週報` / `Weekly` (add keys).
5. Group 3/4/5 strings that the frontend will need: e.g. accessible label for card's in-site arrow if any, `看實戰案例 ↓` / `Jump to case study ↓`, compact sidebar newsletter heading/subcopy (sustainable copy), `進階篩選` / `More filters` label and an aria-label for the advanced filter count, related-channels heading if missing. Add only what's needed, both locales, typed.
6. Keep typecheck passing: `npm run typecheck` and `npm run lint` must pass when you finish (if a frontend file needs a new required key, add the key; if the type requires the key to be used, that's fine). `npm run build` should pass.

Finish with a concise report: files changed, channels calibrated + realCustomers count, remaining "3 per week" mentions elsewhere, new i18n keys added, and checks run.
