---
name: navigation-layout
description: Designs, builds, and reviews app shells and screen layouts — navbars, sidebars, bottom bars, placement grids, z-index layers, safe areas, and responsive screen optimization. Use when structuring navigation, page layout, or mobile/desktop adaptation.
license: MIT
metadata:
  author: Flynn-1
  version: "1.0.0"
---

# Navigation & Layout

Load `../../references/navigation-spec.md` (relative to the real `UI-UX-Design-Skills` dir) for exact heights, widths, z-index layers, and responsive breakpoints.

- Predictable placement across screens; never hide desktop navigation below a breakpoint without a mobile drawer or bottom bar.
- Bottom bars: 3–5 concise items on mobile only, respecting `env(safe-area-inset-bottom)`.
- Use `100dvh`, `min-width: 0` on flex/grid children, and `scroll-padding-top` under sticky headers.
- Verify cleanly at `320–375 px`, `768 px`, and `1280+ px` with zero horizontal overflow.
