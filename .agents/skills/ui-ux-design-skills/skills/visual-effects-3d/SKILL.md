---
name: visual-effects-3d
description: Designs, builds, and audits visual depth and surface effects — shadows, elevation, blur, glow, textures/grain, blend modes, graphics, CSS 3D perspective, and WebGL/Three.js budgets. Use when adding depth, visual polish, blur/glow, textures, or 3D rendering to a website.
license: MIT
metadata:
  author: Flynn-1
  version: "1.0.0"
---

# Visual Effects & 3D

Load `../../references/visual-depth-3d.md` (relative to the real `UI-UX-Design-Skills` dir) for elevation scales, blur/glow budgets, texture caps, and WebGL/3D rules.

- **Blur/glow restraint:** ≤ 2 blurred elements (`< 20%` viewport), opaque fallback + `prefers-reduced-transparency`; glow on at most 1 focal point per view.
- **Blend & texture safety:** `isolation: isolate` around `mix-blend-mode`; grain overlays low-opacity (`0.02–0.05`) and `pointer-events: none`.
- **3D/WebGL budgets:** lazy-load, cap DPR at `2`, pause off-screen, provide static fallback, dispose resources on unmount.
- Always keep text contrast `≥ 4.5:1` over textured, glowing, or blurred surfaces.
