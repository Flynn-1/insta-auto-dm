# Showcase Hero Effects Catalog

19 high-impact, signature hero concepts. Use **at most 1 signature effect per page**, keep real text readable in HTML (`>= 4.5:1`), cap WebGL/canvas DPR at `2`, and always provide a static fallback for reduced motion or low-power devices.

| Effect | Concept & Stack | Budget / Accessibility |
| --- | --- | --- |
| **Exploded view** | Product layers separate along Z/Y axis on scroll (CSS 3D transforms or Three.js/GLTF) | Lazy-load 3D; static stacked fallback on mobile/reduced motion |
| **Before / after hero** | Interactive draggable divider slider revealing transformation (`clip-path: inset(...)`) | Keyboard-operable range `<input>` controlling the split position |
| **Liquid distortion** | Subtle SVG `<feDisplacementMap>` or WebGL shader ripple on hover/scroll | Static crisp image fallback; never put readable body text inside heavy distortion |
| **Particle portrait** | Canvas/WebGL points forming an image/logo that react gently to pointer | Cap particle count; pause off-screen (`IntersectionObserver`); static image fallback |
| **Magnetic type** | Display letters nudge slightly toward cursor (`translate3d`, small radius) | Render real accessible `<h1>` text; disable on touch (`hover: hover`) & reduced motion |
| **Spotlight reveal** | Cursor-tracked radial mask (`mask-image` / `clip-path`) illuminates hidden detail layer | Base layer stays legible before any mouse movement |
| **Gravity headline** | Words/glyphs drop with subtle physics/spring settle once on entry | Pure CSS/light JS; instant readable headline under reduced motion |
| **Split-flap headline** | Mechanical airport-board character flip cycling short keywords | Announce final static text cleanly (`aria-label`); stop loop after 1–2 cycles |
| **Dither explosion** | Retro ordered-dither/pixel particles scatter & resolve into product visual | Offscreen canvas + capped DPR (`≤ 2`); crisp static image fallback |
| **Orbit ring** | Elements/badges slowly orbit a focal center (CSS `offset-path` or `transform`) | Pause on hover/focus and off-screen; static ring under reduced motion |
| **Pixel melt** | Canvas/shader drip or halftone melt reveals image beneath on transition/hover | Static crisp image fallback; never distort body copy |
| **Blow away** | Scroll/click sweeps card or dust layers outward smoothly (`transform` + `opacity`) | Single reversible interaction; no scroll hijacking |
| **Pulse zoom** | Gentle rhythmic focal scale (`1 → 1.03 → 1`) drawing eye to hero preview once | Run once or calm slow loop; disabled under reduced motion |
| **Day dial** | Interactive radial sun/time dial shifts hero sky, lighting, and UI theme (`color-scheme`) | Keyboard-operable slider; defaults to user's OS/local time |
| **Predict keys** | Command-bar/shortcut hero animates ghosted autocomplete keystrokes | Real interactive demo or static example; `aria-hidden` on fake typing |
| **Word punch** | Key headline word scales/swaps briskly (`transform`/`clip-path`) on rhythm | Keep full readable `<h1>` in DOM; pause after 1–2 cycles |
| **Neon trace** | Thin SVG stroke sweeps around a focal contour (`stroke-dashoffset`) once | One accent only; crisp static border fallback |
| **Time slice** | Vertical/radial slices reveal frames of a product evolution on scroll or pointer | Explicit aspect ratio; keyboard slider option |
| **Ghost trail** | Cursor/moving object leaves brief fading `opacity` echoes (`3–5` pooled nodes) | Pool fixed nodes (no DOM spam); `@media (hover: hover)` only |
