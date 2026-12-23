# TON-9 part B: FirstAtlas official logo in navbar and footer (frontend)

Repo: /workspace/first-users-directory (Next.js 15.5 App Router, TS, Tailwind 4). Local only. Do NOT deploy, push or commit.

Approved logo package: /workspace/firstatlas-logo/final/ (read README.md). The icon mark is already copied to `public/brand/firstatlas-icon-light.svg` (ink panels + orange dot, transparent, viewBox 64x64) and `public/brand/firstatlas-icon-dark.svg` (for dark backgrounds). Metadata/icons/manifest/JSON-LD were already done in part A; don't change those.

## Do
1. `src/components/SiteHeader.tsx`: replace the lucide `<Layers className="text-orange-600" strokeWidth={3} />` with the official folded-map mark `/brand/firstatlas-icon-light.svg`, rendered at 28x28 or 32x32 (e.g. h-7 w-7 / sm:h-8 sm:w-8), `shrink-0`, no distortion, no clipping. Use a plain `<img>` (SVG, no next/image needed) or inline SVG; keep it crisp. Set `alt=""` and `aria-hidden="true"` so screen readers don't duplicate the brand text. Keep the live `FirstAtlas` text and the zh-Hant subtitle `首批用戶通路圖鑑` as HTML, cleanly vertically aligned beside the mark. Must fit cleanly at 390px mobile width next to the language switch and newsletter button. Remove the now-unused Layers import.
2. `src/components/SiteFooter.tsx`: the footer brand is currently `<strong>{t.site.brand}</strong>` with no icon. Add the same folded-map mark at 20x20 or 24x24, decorative (`alt=""`, `aria-hidden="true"`), aligned with the brand text. Footer surface is light.
3. Do not recolor, stretch, add shadows or gradients to the mark.

## Verify
Run npm run typecheck, npm run lint, npm test, npm run build. Report changes. Leave uncommitted.
