# TON-9 part A: FirstAtlas official logo — metadata, app icons, manifest, JSON-LD logo, tests

Repo: /workspace/first-users-directory (Next.js 15.5 App Router, TS, Tailwind 4, Vitest, Playwright). Local only. Do NOT deploy, do NOT push, do NOT commit (the coordinator commits).

Approved logo package: /workspace/firstatlas-logo/final/ (read its README.md first).

## Do
1. Replace `src/app/icon.svg` with an exact copy of `/workspace/firstatlas-logo/final/favicon.svg`.
2. Add `src/app/apple-icon.png` = copy of `apple-touch-icon.png` (180x180).
3. Create `public/` and copy:
   - `public/icons/favicon-32x32.png`, `public/icons/icon-192.png`, `public/icons/icon-512.png`
   - `public/brand/firstatlas-icon-light.svg`, `public/brand/firstatlas-icon-dark.svg`, `public/brand/firstatlas-avatar-light.png`
   Use `cp` so bytes are identical. Do not modify the artwork.
4. Add `src/app/manifest.ts` (Next `MetadataRoute.Manifest`): name "FirstAtlas", short_name "FirstAtlas", start_url "/", display "standalone", background_color "#fafaf9", theme_color "#ea580c", icons: /icons/icon-192.png 192x192 image/png and /icons/icon-512.png 512x512 image/png (add purpose "any" if sensible). Served at `/manifest.webmanifest`.
5. `src/app/[locale]/layout.tsx`: icons must link cleanly, with no duplicate or broken links. Prefer relying on Next file conventions (/icon.svg, /apple-icon.png, /manifest.webmanifest). Only add explicit `metadata.icons` if needed, and verify the rendered `<head>` of /zh-Hant and /en has exactly one svg icon link, one apple-touch-icon link, and one manifest link, each resolving 200. Optionally add `/icons/favicon-32x32.png` as a PNG fallback icon (sizes 32x32) if it does not create duplicates.
6. `src/lib/seo.ts`: JSON-LD Organization node (`orgNode()`) gets `logo` = absolute URL `${getSiteUrl()}/brand/firstatlas-avatar-light.png` (1024x1024 PNG). Keep existing fields.
7. Tests:
   - Unit (`tests/unit/seo.test.ts` or new file): Organization logo present and absolute in directory JSON-LD publisher and channel JSON-LD author/publisher; manifest() returns the expected name/colors/icons.
   - E2E (`tests/e2e/directory.spec.ts`): request `/icon.svg` (200, image/svg+xml, body contains the folded-map polygons e.g. `polygon` and `#18181b`, and does NOT contain the old lucide layers path), `/apple-icon.png` (200, image/png), `/manifest.webmanifest` (200, JSON with name FirstAtlas, theme_color #ea580c, icons incl. /icons/icon-192.png and /icons/icon-512.png), `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/favicon-32x32.png`, `/brand/firstatlas-icon-light.svg`, `/brand/firstatlas-icon-dark.svg`, `/brand/firstatlas-avatar-light.png` all 200 with correct content-type. Check head links on /zh-Hant: icon link(s) resolve 200, apple-touch-icon link resolves 200, manifest link resolves 200, no duplicate rel links. Keep existing tests passing (EXPECTED_ORG uses toMatchObject so extra logo is fine).
   - Navbar logo rendering tests will be added by the frontend step; don't touch SiteHeader/SiteFooter.

## Verify
Run: `npm run validate:data`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, then `E2E_SKIP_BUILD=1 npm run test:e2e`. All must pass. Report what you changed and results. Leave git uncommitted.
