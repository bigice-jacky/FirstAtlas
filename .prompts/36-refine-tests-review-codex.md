# Review: pre-launch refinements part C tests + screenshots, written by Claude Code

Repo: /workspace/first-users-directory. Local only: do NOT deploy, push or commit. Review only; do not edit files.

Full spec: `.prompts/refine-spec.md`. Implementation commits 5046603 (data + i18n) and 58c662a (frontend). Writer brief `.prompts/35-refine-tests-claude.md`, report `.prompts/35-refine-tests-claude.log`. Uncommitted changes: `git status`, `git diff`, plus new files tests/e2e/refine.spec.ts and tests/unit/data-calibration.test.ts.

Check:
1. Updated tests did not weaken or delete previous coverage; old assertions re-expressed for intended new behavior.
2. New tests actually cover each of the 5 groups listed in the brief and assert observable behavior, not implementation details; no flaky arbitrary sleeps; skips are justified.
3. Tests would fail if the feature regressed (spot-check a few assertions for tautology).
4. scripts/screenshots.ts produces the 5 required screenshots with sensible framing.
5. Run: npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build, E2E_SKIP_BUILD=1 npm run test:e2e. Report exact counts.

Output findings with severity and file:line, then verdict.
