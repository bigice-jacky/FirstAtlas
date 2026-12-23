# Fix Codex review findings on the test changes (do NOT commit, do NOT deploy, do not change src/ or data/)

Repo: /workspace/first-users-directory. Review log: .prompts/17-tests-review-codex.log. Uncommitted test changes are in tests/.

Address:
1. Medium — search reset test may pass before the 250ms debounce fires: wait for the URL to contain q=ptt (and results to update) before clicking reset; then assert URL stays empty after waiting past the debounce.
2. Medium — clipping checks: also assert the summary is visible with nonzero size, no horizontal overflow, and not clipped by an ancestor with overflow hidden (compare bounding boxes against clipping ancestors).
3. Medium — branding assertions: assert visibility of header brand and zh-Hant subtitle, and use rendered text (useInnerText) where appropriate.
4. Low — clear-all absence: assert the button is not in the DOM (e.g. locator by text including hidden, count 0), since the contract is conditional rendering.
5. Low — scope each card summary assertion to its own card and compare full text.
6. Low — channel JSON-LD unit test: find the Article node by @type instead of @graph[1].

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `E2E_SKIP_BUILD=1 npm run test:e2e`. Report counts.
