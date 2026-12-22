# TON-9 part B review (Claude Code): navbar/footer FirstAtlas logo

Scope: uncommitted changes to `src/components/SiteHeader.tsx` and `src/components/SiteFooter.tsx`. Part A files were not touched.

## Verdict
**Approved.** No blocking issues. I made one small nit fix: I added intrinsic `width`/`height` to the logo images.

## Checklist
| Check | Result |
|---|---|
| lucide `Layers` fully removed | ✅ The import now reads `import { Mail } from "lucide-react"`. `grep -r Layers src` finds nothing. |
| Official asset used | ✅ `/brand/firstatlas-icon-light.svg` is byte-identical to `/workspace/firstatlas-logo/final/firstatlas-icon-light.svg` (viewBox 64×64, square). |
| Sizes | ✅ Header uses `size-7 sm:size-8` (28/32px). Footer uses `size-5` (20px). |
| Distortion / clipping | ✅ The square box matches the square viewBox, and `shrink-0` keeps flex from squeezing it. The screenshots show no clipping. |
| Decorative a11y | ✅ `alt=""` + `aria-hidden="true"` on both images. The brand text stays live HTML. |
| Brand text + zh-Hant subtitle alignment | ✅ In the header, the mark is vertically centered against the two-line `FirstAtlas` / `首批用戶通路圖鑑` block, at both desktop and 390px. In the footer, the mark sits on the text's centerline (`flex items-center gap-1.5`). |
| 390px mobile fit | ✅ No overlap between the brand, `繁中 / EN` and the mail button. `document.documentElement.scrollWidth` = 390 (no horizontal overflow). |
| Unused imports | ✅ None. `npm run lint` is clean. |
| eslint-disable comments | ✅ Justified. Each one is scoped to the next line only, targets `@next/next/no-img-element`, and explains why. A static vector SVG gets nothing from next/image optimization, and a plain `<img>` is what the implementation prompt asked for. |
| width/height (layout shift) | ⚠️ → fixed (see below) |
| No recolor/stretch/shadow | ✅ |

## Findings
| # | Severity | File | Issue | Status |
|---|---|---|---|---|
| 1 | nit | `src/components/SiteHeader.tsx`, `src/components/SiteFooter.tsx` | `<img>` had no intrinsic `width`/`height`. The Tailwind `size-*` class already reserves the box, so there is no CLS in practice. But if CSS loads late or fails, the SVG would render at its intrinsic 64×64, and the attributes give the browser an aspect-ratio hint. | **Fixed**: added `width={32} height={32}` (header) and `width={20} height={20}` (footer). The CSS classes still control the rendered size. |

No other issues found.

## Verification
- `npm run typecheck` ✅
- `npm run lint` ✅
- `npm test` ✅ 6 files, 228 tests passed
- `npm run build` ✅
- `npm run screenshots` ✅ 4 screenshots regenerated. I inspected `01-directory-zh.png` (desktop header) and `04-mobile-directory-zh.png` (390px header): the mark is crisp, proportionate and aligned.
- The screenshots don't reach the footer, so I captured it ad hoc with Playwright against `next start` at 1280px and 390px (not saved to the repo). The 20px mark lines up with the bold `FirstAtlas` text, and the disclaimer wraps cleanly below it on mobile.

Nothing committed, pushed or deployed.
