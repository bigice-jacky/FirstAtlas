# TON-9 part C review

No outstanding regressions found. Changes are confined to the new Playwright block and this report.

## Findings and fixes

- The one-pixel square tolerance let a 24×23 header logo pass because only width was bounded. Both dimensions now have to fall within 24–36 CSS px in the header and 16–28 in the footer.
- The helper skipped decode for complete images with positive natural width and suppressed decode errors otherwise. It now awaits decode unconditionally before checking both intrinsic dimensions. A failed request already produced zero dimensions, but decode failures now surface directly.
- The header depended on link order and the footer assumed a single strong element. Both now use localized brand text within their landmarks. The header still verifies the locale home URL.

## Regression checks

A temporary desktop Playwright copy failed as expected for each injected fault. Adding an inline Layers SVG alongside the image failed the SVG count, blocking the brand asset failed decode, a 24×23 header failed the minimum size, and a 20×25 footer failed the square tolerance. The temporary spec was removed.

All eight unmodified logo scenarios passed across both locales, directory and detail routes, and desktop and mobile Chrome. They check one decorative image per brand, same-origin asset path, visibility, dimensions, absence of inline SVGs and document overflow. Existing asset coverage verifies HTTP 200 and SVG MIME type. These checks would not detect replacement artwork inside a valid same-size SVG at the same URL.

The folded-map assets, responsive header and footer sizing, favicon, Apple icon, manifest PNG dimensions and Organization logo reference are consistent. No application changes needed. The new public assets, Apple icon, manifest and manifest unit test remain untracked.

## Verification

- `npm run validate:data` passed for 27 unique channels.
- `npm run typecheck` and `npm run lint` passed after correcting an intermediate selector edit that also touched two unrelated tests.
- `npm test` passed all 228 tests in six files.
- `npm run build` passed with 65 static pages generated.
- `E2E_SKIP_BUILD=1 npm run test:e2e` passed all 96 tests.
