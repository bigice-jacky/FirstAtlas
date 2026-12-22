# TON-10 part A review (Codex): i18n dictionary additions for the FirstAtlas UI redesign

Repo: /workspace/first-users-directory. Local only: do NOT deploy, push or commit.

Claude Code just added bilingual strings for an upcoming UI redesign (uncommitted changes to `src/lib/i18n.ts` and `tests/unit/i18n.test.ts`; see `git diff`). The requirements are in `.prompts/25-redesign-i18n-claude.md`; read it.

Review:
- Every required string matches exactly (trust pill, metrics strip, 4 quick-start chips, card case-study badge, copy checklist button/copied state, newsletter headline, footer heading, visit CTA).
- Both locales have identical key shapes; TypeScript types are correct and strict; no existing keys removed or changed in a way that breaks current components.
- Traditional Chinese (Taiwan) quality: natural zh-Hant-TW wording, no Simplified characters; English quality.
- Footer "how we verify" note is factually consistent with how the app works (check FreshnessBadge and the 90-day rule; check claims about manual verification).
- Tests assert real behavior/strings and are not tautological.
- Run npm run validate:data, npm run typecheck, npm run lint, npm test.

Fix any real issues you find directly (small fixes only, in these two files). Write your review with a findings table (severity, file, issue, fixed?) to `.prompts/26-redesign-i18n-review-codex.log.md`. Leave changes uncommitted.
