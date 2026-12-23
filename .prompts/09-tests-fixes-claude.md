Fix the valid findings from Codex's Phase 3 test review in /workspace/first-users-directory, plus add a clean SVG favicon:

1. **Add `src/app/icon.svg`**: A clean orange layered-stack SVG icon matching the First Users brand mark so browsers no longer hit `/favicon.ico` -> `[locale]` 404.
2. **H1 (`playwright.config.ts`)**: Do NOT silently run `next start` against a stale or failed build. Either always run `npm run build && npx next start -H 127.0.0.1 -p ${PORT}` (chained with `&&` so build failure aborts) or skip build only when `E2E_SKIP_BUILD=1` is explicitly set.
3. **H2 (`playwright.config.ts`, `tests/e2e/global-teardown.ts`)**: Never trust/delete an inherited `E2E_NEWSLETTER_STORAGE_PATH` outside an owned temp dir. Always create a dedicated `mkdtempSync(path.join(os.tmpdir(), "fud-e2e-"))` per run, store the temp dir path in a run-owned env var, and only remove that specific owned temp dir in teardown.
4. **M1 + M2 (`scripts/screenshots.ts`)**:
   - Bind to an available ephemeral port (or verify the spawned server is up and returns HTTP 200 on `/zh-Hant`) with a fetch timeout.
   - Attach an `error` listener on the child process, clear the 5s shutdown timer once exited, and route SIGINT/SIGTERM through awaited cleanup instead of immediate `process.exit(130)`.
5. **M3 + M4 + M5 + M6 (`tests/e2e/directory.spec.ts`, `tests/unit/newsletter.test.ts`, `tests/unit/schema.test.ts`)**:
   - In `tests/e2e/directory.spec.ts`:
     - Add independent assertions (e.g. verify specific known real cards like `PTT iOS 板` / `AlternativeTo` appear/disappear instead of only reusing `filterChannels`).
     - Wait for the hydrated language switcher link to contain the query param before clicking; monitor `POST /api/newsletter/subscribe` requests during the invalid-email test to prove 0 requests were sent.
     - Add E2E assertions for card-to-detail click navigation, empty-results state + reset recovery, unknown slug 404, and directory page JSON-LD + canonical + hreflang tags.
   - In `tests/unit/newsletter.test.ts`:
     - Explicitly test declared `Content-Length` > 4096 rejection (413), malformed `Content-Length` (400), and exactly 4096-byte payload handling.
   - In `tests/unit/schema.test.ts`:
     - Add boundary tests for whitespace-only localized text, empty `tags`/`productTypes`/`caseStudies`, and duplicate tags after trimming.

After fixing, run ALL verification commands:
- `npm run validate:data`
- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`
- `E2E_SKIP_BUILD=1 npm run test:e2e` (after fresh build)
- `npm run screenshots`

Verify everything passes 100%. Do NOT commit to git.