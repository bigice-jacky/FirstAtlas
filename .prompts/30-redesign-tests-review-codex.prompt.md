# TON-10 part C review (Codex): tests + screenshots for the FirstAtlas UI redesign

Repo: /workspace/first-users-directory. Local only: do NOT deploy, push or commit.

Claude Code updated unit tests, Playwright e2e tests and `scripts/screenshots.ts` for the redesigned UI (uncommitted; see `git status`, `git diff`, and new files `tests/e2e/redesign.spec.ts`, `tests/e2e/helpers.ts`, `tests/unit/redesign-filters.test.ts`). The task is in `.prompts/29-redesign-tests-claude.md`; the UI requirements are in `.prompts/27-redesign-frontend-codex.md`.

Review:
- Updated old tests still assert the underlying behavior in its new form (no coverage silently dropped; compare with `git diff tests/e2e/directory.spec.ts`).
- New tests actually exercise the behavior they claim (not tautological, not asserting things that are always true), are deterministic, and don't depend on timing sleeps.
- Skipped tests are justified (3 skipped = mobile-only first-fold checks on desktop).
- Screenshot script produces the 5 required files with the right viewports and framing.
- Tests must not write to the repo's real newsletter storage.

Also check two visual points raised (do NOT change src unless trivial and clearly correct; prefer reporting):
1. In `screenshots-review/02-directory-en-filtered.png`, the card "PTT EZsoft (small software) board" title wraps to two lines, pushing its summary/badges lower than neighbors in the row.
2. In `screenshots-review/04-channel-detail-zh.png`, the summary under the title wraps early leaving empty space on the right (text-balance).

Run npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build, E2E_SKIP_BUILD=1 npm run test:e2e, npm run screenshots. Look at the 5 screenshots in screenshots-review/.

Fix real test issues directly. Write the review with a findings table (severity, file, issue, fixed?) to `.prompts/30-redesign-tests-review-codex.md`. Stop servers you started; don't kill processes you didn't start. Leave uncommitted.
