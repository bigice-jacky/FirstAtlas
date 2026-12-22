# Review: pre-launch refinements part A (data calibration + i18n copy), written by Claude Code

Repo: /workspace/first-users-directory. Local only: do NOT deploy, push or commit. Do not edit files; review only.

The full spec is in `.prompts/refine-spec.md` (Groups 1 and 2 copy, Group 1.3 data). The writer's brief is `.prompts/31-refine-data-i18n-claude.md` and its report is in `.prompts/31-refine-data-i18n-claude.log`.

Changed: `channels.json` (git-excluded), `data/channels/future-tools.json`, `src/lib/i18n.ts` (uncommitted; see `git diff`).

Check:
1. Future Tools changed end_users -> mixed; TAAFT left end_users. Judge whether each matches Group 1.3 ("any AI tool directory whose audience skews toward a mix of early adopters / AI enthusiasts / makers rather than pure end-customers"). channels.json and data/channels/*.json must be in sync (run npm run import:data && npm run validate:data).
2. Copy exactly matches the spec strings (newsletter headline zh/EN, trust pill, metrics strip zh/EN, zh first chip 台灣繁中通路, EN first chip Real customers only, EN navbar subtitle First-User Channel Atlas, mobile 週報/Weekly). Numbers in metrics must remain dynamic params. No remaining "3 channels per week" promise in i18n.
3. New keys are present in both locales, typed, and the Dictionary type is consistent. Natural zh-Hant (Taiwan) and EN.
4. typecheck / lint pass.

Output: a list of findings with severity (high/medium/low) and file:line, then a verdict. If no issues, say so.
