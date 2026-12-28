---
name: showcase-heroes
description: Designs and builds 19 signature hero effects — exploded view, before/after slider, liquid distortion, particle portrait, magnetic type, spotlight reveal, split-flap, orbit ring, pixel melt, day dial, neon trace, and ghost trail — with strict DPR and fallback budgets. Use for flagship heroes.
license: MIT
metadata:
  author: Flynn-1
  version: "1.1.1"
---

# Showcase Heroes

Load `../../references/showcase-heroes.md` (relative to the real `UI-UX-Design-Skills` dir) for exact specs, stacks, and budgets across all 19 hero concepts.

- Run **at most 1** signature effect per page; keep real HTML `<h1>` text legible (`≥ 4.5:1`).
- Cap canvas/WebGL DPR at `2`, pause off-screen (`IntersectionObserver`), lazy-load heavy bundles.
- Always ship a crisp static fallback for reduced motion, mobile, or WebGL failure.
