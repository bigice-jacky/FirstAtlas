# TON-10 part C review

The revised suite passes locally. No blocking findings remain. I changed tests and screenshot tooling only, regenerated the five captures and left production code and data untouched.

## Findings

| Severity | File | Issue | Fixed? |
|---|---|---|---|
| Medium | scripts/screenshots.ts | Cleanup deleted every PNG outside the capture list, including unrelated review work. | Yes. Only the two superseded filenames are removed. |
| Medium | tests/e2e/directory.spec.ts | The clamp rewrite dropped detection of vertical clipping by ancestors. Hidden sidebar values could also satisfy text assertions. | Yes. Check both axes around the visible summary box and require visible spec values. The summary itself may hide lines beyond two. |
| Medium | tests/unit/redesign-filters.test.ts, tests/e2e/redesign.spec.ts | A test-local reducer supplied the badge count and manually rewritten arrays simulated audience actions. Those tests could pass with broken controls. | Yes. Unit tests check actual URL parsing and serialization. A new browser test checks seven selections across five facets, excludes search, audience and an unknown value, then clicks All and verifies the remaining URL. |
| Medium | tests/e2e/directory.spec.ts | Two 600 ms sleeps slowed reset checks and a slow click could miss the pending debounce entirely. | Yes. Advance browser time and pause before typing in the pending-reset case. Check the URL at 249 ms and after reset past the deadline. |
| Low | tests/e2e/helpers.ts | Expected result text came from the same formatter as the UI, weakening the original bilingual copy check. | Yes. Restored independent expected strings. |
| Low | tests/e2e/redesign.spec.ts | Freshness depended on the current date and duplicated the production cutoff. Early interactions could precede hydration. Badge presence alone allowed hidden content. | Yes. Exercise verification day and day 91 with fixed browser time, wait for the hydrated badge before layout and clipboard checks, and require visible case badges and +N pills. |
| Low | scripts/screenshots.ts | Completed but broken images and rejected decodes could pass unnoticed. | Yes. Load lazy images eagerly and require successful decoding. |
| Low | src/components/ChannelCard.tsx | The English EZsoft title wraps and shifts the summary and tags down one line. | No. Equal card heights and aligned footers meet the brief. Consider reserving two desktop title lines if alignment warrants extra whitespace. |
| Informational | src/app/[locale]/channels/[slug]/page.tsx | The balanced Chinese summary leaves space to the right. | No. Intentional text balancing avoids a short final line. No clipping or sidebar overlap. |

## Coverage and isolation

Compared the directory spec with HEAD. Facets still exercise checkbox selection and filtered results. Switching languages retains the region and the newly selected single audience. Platform remains in the detail header and the other values and verification date are checked in the sidebar. Every localized summary retains its full DOM text and two-line height. EZsoft also proves the clamp actually hides overflow. Metadata, JSON-LD and hreflang checks remain intact.

Preset unit cases cover canonical query equivalence. Browser tests exercise actual highlight, replacement, keyboard activation and clearing. The three desktop skips are the Chinese and English first-card checks and the filtered Chinese first-card check. All three ran and passed at 390×844. No fixed sleeps remain in the e2e specs.

Vitest supplies temporary files to the provider and stubs the route storage path. Playwright starts a dedicated server with a run-owned temporary newsletter path, disables server reuse and removes the directory in teardown. The screenshot server also uses temporary storage. data/subscribers.local.json was absent before and after. Both local server ports (3210 and 44069) were closed after the run.

## Verification

Browser plugin not available. Used repository Playwright with Chromium to open both locales, change directory filters, inspect detail and newsletter interactions, and verify desktop and mobile layout.

| Command | Result |
|---|---|
| npm run validate:data | 27 valid files, 27 unique slugs |
| npm run typecheck | Passed |
| npm run lint | Passed |
| npm test | 269 passed across 7 files. Vite warned about future native config loading. |
| npm run build | Passed, 65 static pages generated |
| E2E_SKIP_BUILD=1 npm run test:e2e | 177 passed, 0 failed, 3 skipped. The new badge test adds one run per project. |
| npm run screenshots | Five viewport captures generated and visually inspected |

## Screenshot review

The four desktop captures use 1280×900 CSS pixels at 2× (2560×1800 PNG). Mobile uses 390×844 at 3× (1170×2532 PNG).

| File | Framing |
|---|---|
| 01-directory-zh.png | Hero, four presets, compact toolbar and full first row visible. |
| 02-directory-en-filtered.png | Taiwan real customers preset active, both filters visible, 4 of 27 results. EZsoft wraps as described above. |
| 03-newsletter-banner-zh.png | Full dark banner centered between card rows below both sticky bars. Logo and form visible. |
| 04-channel-detail-zh.png | PTT iOS content and right sidebar visible together, including CTA, specs, freshness and copy button. |
| 05-mobile-directory-zh.png | Advanced filters closed. The first card spans approximately y=518–769, leaving about 75 CSS pixels below it. |
