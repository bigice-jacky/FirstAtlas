# TON-9 part A review

| Severity | File | Issue | Status |
| --- | --- | --- | --- |
| Low | `tests/e2e/directory.spec.ts` | The head checks accepted any URL returning 200, including an unrelated page. Raw relative hrefs were fetched against the test base URL and an extra shortcut icon could pass. | Fixed. Both locales now require exactly three relevant links, one per expected relation, with the correct origin and path. Requests use the browser-resolved URLs including Next.js cache keys. |

## Verification

- All eight assets passed `cmp` against the approved package. PNG dimensions match the README.
- The manifest matches the requested names, launch settings, colors, icon paths, sizes and MIME types. Both icons specify `any`.
- The SEO tests compare the generated publisher and author URLs with an independently specified avatar path and check a second site origin. The favicon test checks the actual retired path prefix from HEAD.
- Built HTML for both locales and their ptt-ios pages contains one SVG icon, one Apple touch icon and one manifest. All three links returned 200 on both directory pages. Next.js file conventions suffice. The optional 32px PNG is served separately.
- The directory publisher and article author and publisher all use `https://firstatlas.example.com/brand/firstatlas-avatar-light.png` in this build, which uses the default site origin.
- Passed `npm run validate:data`, `npm run typecheck`, `npm run lint`, `npm test` (228 passed), `npm run build` and `E2E_SKIP_BUILD=1 npm run test:e2e` (88 passed).

## Summary

One low-severity test gap fixed. No production defects or regressions found in scope. No production files changed during review.
