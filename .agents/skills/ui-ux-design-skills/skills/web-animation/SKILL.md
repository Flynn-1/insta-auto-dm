---
name: web-animation
description: Builds, tunes, and audits smooth 60 fps web animations, transitions, hover/press feedback, and staggered hero reveals using composite-only CSS/JS properties and reduced-motion fallbacks. Use when adding, fixing, or reviewing web motion and transitions.
license: MIT
metadata:
  author: Flynn-1
  version: "1.0.0"
---

# Web Animation

Load `../../references/motion-principles.md` (relative to the real `UI-UX-Design-Skills` dir) for curves, durations, and reduced-motion CSS, and `../../references/scroll-page-motion.md` for scroll reveals, popup transitions, View Transitions, cursor/mouse effects, and Core Web Vitals.

## Process

1. **Decide if it should move.** Motion must clarify spatial change, give feedback, or guide attention — never animate dense tables, frequent keyboard actions, or idle decoration.
2. **Pick compositor-only properties:** `transform`, `opacity` (and small `clip-path`). Never animate layout (`width`, `height`, `top`, `left`, `margin`, `padding`) or expensive paint (`filter`, `backdrop-filter`, `box-shadow`).
3. **Match duration to distance/frequency:** `120–180 ms` micro-feedback, `160–220 ms` popovers, `240–320 ms` modals/sheets, `400–600 ms` hero entrance (stagger `40–80 ms`, max 4 items).
4. **Ensure interruptibility & clean exits:** exits ~75% as long as entrances; never lock scroll or hide content indefinitely if JS fails.
5. **Respect `prefers-reduced-motion: reduce`:** replace slides/bounces with instant change or subtle opacity fade.

## Review checklist

- Zero janky layout-property animations or permanent `will-change`.
- First paint content is readable immediately without waiting for JS animation triggers.
- Reduced-motion media query present and tested.
