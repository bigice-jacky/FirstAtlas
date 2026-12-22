# Fix Codex review findings on part C tests

Repo: /workspace/first-users-directory. Local only: do NOT deploy, push or commit. Leave uncommitted. Edit tests only (no src/data changes).

Codex review: `.prompts/36-refine-tests-review-codex.log`.

1. Medium, tests/e2e/refine.spec.ts ~279–298: the card rule-snippet assertions can pass even if the snippet text is hidden or wrong (visibility targets the parent <p> that still shows the shield icon; height check accepts 0; text compared only to its own title attribute). Fix: assert the snippet text element itself is visible with positive height and non-zero width, and compare its text against the channel's localized first promo rule (or first anti-removal tip if no promo rule) loaded from data/channels, for every card on the page (match card -> channel by slug/link).
2. Low, ~233–239: pin the EN desktop newsletter button label explicitly ("Newsletter") instead of reading it from the dictionary.
3. Low: class-based assertions (refine.spec.ts ~377, redesign.spec.ts ~538–548) — keep them only if they add value beyond the computed-style checks; otherwise drop the class checks and keep computed-style checks.

Also: adjust screenshot 04 framing in scripts/screenshots.ts if possible so the detail page title / 看實戰案例 ↓ jump link is visible AND the sidebar compact newsletter form and editorial cards remain in frame (1280×900). If impossible at 900px height, keep current framing and say so.

Then run npm run typecheck, npm run lint, npm test, npm run build, E2E_SKIP_BUILD=1 npm run test:e2e, npm run screenshots. Report exact counts.
