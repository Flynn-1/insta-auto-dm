# Navigation & Layout Spec

Rules for navbars, sidebars, bottom bars, placement, z-index layers, and responsive screen optimization.

## Navbar (top bar)
- Height `56–64 px` desktop, `56 px` mobile. Keep ≤ 5–6 top-level links + 1 primary CTA.
- Single horizontal line (`white-space: nowrap`), predictable placement across pages.
- Sticky/fixed bars need `scroll-padding-top` on `html` so anchor jumps and focus rings aren't hidden beneath them.
- Mobile (`< 768 px`): collapse extra links into an accessible menu drawer/sheet (`aria-expanded`, `aria-controls`, Esc to close).

## Sidebar
- Desktop width `220–264 px` (collapsible icon rail `64–72 px` with tooltips/`aria-label`).
- Clear active state (contrast + indicator bar/fill, not color alone).
- Mobile: never hide a sidebar with no replacement navigation — switch to a slide-over drawer or bottom bar.

## Bottom bar (mobile apps / narrow viewports)
- `3–5` top-level destinations only; `56–64 px` height plus `env(safe-area-inset-bottom)`.
- Each tab: icon + short 1-word label (`11–12 px`), `≥ 44×44 px` hit target. Never put a bottom bar on wide desktop layouts where a navbar or sidebar fits better.

## Placement & z-index layers
Define one predictable scale so popups never fight navbars:
- `0` content base · `10` sticky headers/sidebars · `20` dropdowns/popovers · `30` bottom sheets/drawers · `40` modal backdrop/dialog · `50` toasts/tooltips.

## Screen optimizer (responsive + stability)
- Use fluid grids (`grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr))`) and container queries (`@container`) for reusable components.
- Keep `min-width: 0` on flex/grid children so **nothing scrolls sideways** at `320 px` (`overflow-x: clip` only as a last resort, never hiding real layout bugs).
- Respect safe areas (`viewport-fit=cover` + `env(safe-area-inset-*)`); use **`100svh`** for full-screen heroes (no jump as mobile URL bars collapse) and `100dvh` when tracking dynamic bars.
