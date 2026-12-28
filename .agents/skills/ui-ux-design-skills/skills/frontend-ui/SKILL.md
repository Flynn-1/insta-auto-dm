---
name: frontend-ui
description: Designs, builds, and reviews polished, responsive frontend interfaces — layout grids, typography, color contrast, interactive states, forms, cards, and navigation. Use when building or auditing web pages, landing pages, dashboards, or UI components.
license: MIT
metadata:
  author: Flynn-1
  version: "1.0.0"
---

# Frontend UI

Load `../../references/design-tokens.md` (relative to the real `UI-UX-Design-Skills` dir) for contrast, spacing, type, and breakpoint baselines.

## Build rules

1. **Semantic HTML first:** `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`, `<button>` for actions, `<a>` for navigation, native `<dialog>` for modals.
2. **Clear visual hierarchy:** 1 primary action per view, strong scale jump between display/heading/body, generous whitespace (`64–96 px` between landing sections).
3. **Intentional color & dark mode:** define CSS custom properties for surface, muted surface, primary/secondary text, border, and accent; support both light and dark cleanly via `prefers-color-scheme` when requested.
4. **Every interactive state:** default, `:hover`, `:focus-visible`, `:active`, disabled, loading, empty, and error states.
5. **Media & layout stability:** explicit `width`/`height` or `aspect-ratio` on images/video; `min-width: 0` on flex/grid children to avoid overflow; `max-width: 65ch` on prose.
6. **Clean code & comments:** minimal diffs, reusable tokens over magic numbers, and comments only for non-obvious layout/browser constraints.

## Anti-slop check

Cut these unless the brand specifically calls for them: rainbow/purple gradients on dark backgrounds, pulsing badges, identical 3-column icon cards with vague copy, and uppercase tracked labels everywhere.
