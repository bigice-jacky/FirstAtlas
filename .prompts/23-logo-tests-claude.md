# TON-9 part C: tests for navbar/footer logo (Claude Code writes)

Repo: /workspace/first-users-directory. Local only. Do NOT deploy, push or commit.

The frontend now renders the official folded-map mark `/brand/firstatlas-icon-light.svg` as a decorative `<img alt="" aria-hidden="true">` in SiteHeader (inside the brand link) and SiteFooter (inside `<strong>` brand). The lucide Layers icon was removed.

Add Playwright E2E checks in tests/e2e/directory.spec.ts (runs on desktop-chrome and mobile-chrome), for /zh-Hant and /en, directory and one detail page:
- Header brand link contains exactly one `img` with src resolving to path `/brand/firstatlas-icon-light.svg`; it is visible; `img.naturalWidth > 0` and `naturalHeight > 0` (wait for decode if needed); rendered bounding box is square (width ≈ height within 1px) and between 24 and 36 px; `aria-hidden="true"`, `alt=""`.
- No lucide Layers fallback: the header brand link has no `svg.lucide-layers` / `svg` element, and `grep`-free runtime check is enough.
- Footer brand `strong` contains the same logo img, visible, naturalWidth > 0, square, 16–28 px.
- No horizontal overflow at the current viewport (document.documentElement.scrollWidth <= clientWidth).
- Navbar logo asset `/brand/firstatlas-icon-light.svg` returns 200 image/svg+xml (may already be covered; don't duplicate needlessly).
Keep all existing tests.

Run npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build, E2E_SKIP_BUILD=1 npm run test:e2e, npm run screenshots. Report counts. Leave uncommitted.
