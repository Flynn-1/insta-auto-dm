# Visual Depth, Effects & 3D Spec

Practical budgets for shadows/elevation, blur, glow, textures, blend modes, graphics, and 3D rendering.

## Depth & shadows (elevation)
- **Light mode:** soft multi-layer neutral shadows (`0 1px 2px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.08)`) — never harsh pure-black drop shadows.
- **Dark mode:** shadows disappear on dark surfaces; convey depth with subtle surface luminance steps (e.g., `#0b0d12` → `#141821` → `#1c2230`) + hairline `1px` borders (`rgba(255,255,255,0.08–0.12)`).
- Keep 3–4 elevation levels max: base, raised card, floating control, modal/overlay.

## Blur & glow effects
- **Blur (`backdrop-filter`):** budget strictly — ≤ 2 visible blurred elements, `< 20%` viewport area, blur `≤ 12 px` capsules, `≤ 16 px` bars, `≤ 20 px` single open sheet, `saturate() ≤ 150%`. Always ship an opaque fallback + `@media (prefers-reduced-transparency: reduce)`. Never blur scrolling lists or animate `backdrop-filter`.
- **Glow:** reserve for at most 1 focal accent/highlight per view. Keep subtle (low opacity radial tint, never neon halos on every card or button). Avoid animating `box-shadow` glow; fade an overlaid pseudo-element's `opacity` instead.

## Textures, grain & blend modes
- **Subtle texture/noise:** keep SVG/PNG grain overlays tiny (tiled `128–256 px`), low opacity (`0.02–0.05`), `pointer-events: none`, and static.
- **Blend modes (`mix-blend-mode`):** isolate stacking context (`isolation: isolate`) on the parent so blends don't bleed unexpectedly into navbars or text. Always verify resulting text contrast ≥ 4.5:1.

## Graphics & 3D rendering (CSS 3D / WebGL / Three.js)
- **CSS 3D (`perspective`, `rotateX/Y`, `transform-style: preserve-3d`):** cheap GPU transforms for card tilts, flips, and subtle parallax — gate behind `prefers-reduced-motion: reduce`.
- **WebGL / Three.js / R3F:** use only when 3D genuinely serves the product. Lazy-load the 3D bundle below the fold, cap DPR (`Math.min(window.devicePixelRatio, 2)`), pause rendering off-screen (`IntersectionObserver`) or when tab is hidden, compress models (`Draco`/Meshopt) and textures (`KTX2`/WebP), provide a static image fallback if WebGL fails or reduced motion is on, and dispose geometries/materials/textures on unmount.
