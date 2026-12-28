---
name: micro-interactions
description: Implements and reviews 41 UI micro-interactions — button/toggle feedback, theme wipes, odometers, text decode, drags, swipes, toast stacks, popovers, accordions, OTP inputs, scroll staggers, live cursors, and focus staging. Use when polishing interactive UI details.
license: MIT
metadata:
  author: Flynn-1
  version: "1.1.1"
---

# Micro-Interactions

Load `../../references/micro-interactions.md` (relative to the real `UI-UX-Design-Skills` dir) for exact implementation specs and guardrails for all 41 patterns.

- Animate compositor properties (`transform`, `opacity`, `clip-path`) whenever possible.
- Wrap hover-only effects (magnetic button, spotlight border, avatar fan-out) in `@media (hover: hover) and (pointer: fine)`.
- Always honor `prefers-reduced-motion: reduce` and keep keyboard/screen-reader fallbacks intact.
