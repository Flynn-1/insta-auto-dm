---
name: ui-ux-design-skills
description: Designs, builds, and reviews modern web UI/UX — design direction (multiple options, open-web research, anti-slop concepts), hero sections, footers, buttons, cards, forms, popups, navbars, sidebars, bottom bars, depth/shadows, blur/glow, textures, blend modes, 3D rendering, scroll/page/cursor animations, and screen optimization (CWV). Use when designing, exploring concepts, building, or auditing websites, landing pages, frontend components, motion, or visual effects.
license: MIT
compatibility: Works with any Agent Skills loader; Node.js 18+ optional for scripts/.
metadata:
  author: Flynn-1
  version: "1.6.0"
---

# UI/UX Design Skills

Umbrella router for building distinctive, accessible, fast websites and frontend interfaces — zero generic AI templates.

## Route by task (load only what you need)

| Task | Load |
| --- | --- |
| New site/redesign, concept options, unsure what style fits | `skills/design-direction/SKILL.md` + `references/design-concepts.md` |
| Hero section (headline, CTA, media, above-the-fold) | `skills/hero-section/SKILL.md` |
| Footer (columns, links, newsletter, legal, mobile stack) | `skills/footer-design/SKILL.md` |
| Buttons, cards, forms, autofocus, modals/popups, toasts | `skills/ui-components/SKILL.md` + `references/components-spec.md` |
| Navbar, sidebar, bottom bar, placement, z-index, screen optimizer | `skills/navigation-layout/SKILL.md` + `references/navigation-spec.md` |
| Shadows, depth, blur, glow, texture, blend modes, graphics, 3D/WebGL | `skills/visual-effects-3d/SKILL.md` + `references/visual-depth-3d.md` |
| Animations, scroll reveals, popups, page transitions, cursor/mouse motion | `skills/web-animation/SKILL.md` + `references/motion-principles.md` + `references/scroll-page-motion.md` |
| Micro-interactions (dark mode wipe, odometer, drag, hold-to-confirm, OTP, etc.) | `skills/micro-interactions/SKILL.md` + `references/micro-interactions.md` |
| Perceived perf (skeleton, prefetch, optimistic UI, no white flash, streaming, retry) | `skills/perceived-perf/SKILL.md` + `references/perceived-perf.md` |
| UX clarity (sticky bar, 1 CTA, upfront price, forgiving search, validation, defaults) | `skills/ux-clarity/SKILL.md` + `references/ux-clarity.md` |
| Showcase hero effects (exploded view, before/after, liquid, particle, split-flap) | `skills/showcase-heroes/SKILL.md` + `references/showcase-heroes.md` |
| Full frontend layout, cards, typography, responsive UI | `skills/frontend-ui/SKILL.md` + `references/design-tokens.md` |

## Shared non-negotiables

1. **Product-specific direction first.** Pick palette, type, and layout from the subject — avoid default purple gradients, glowing blobs, and identical 3-card grids.
2. **Hierarchy & whitespace.** One clear focal point per section; generous vertical rhythm; predictable alignment.
3. **Accessible by default.** Text contrast ≥ 4.5:1 (≥ 3:1 large text), keyboard focus rings (`:focus-visible`), semantic HTML landmarks (`<header>`, `<main>`, `<footer>`, `<nav>`), hit targets ≥ 44×44 px on touch.
4. **Responsive down to 320 px.** No horizontal overflow, fluid type (`clamp()`), clean mobile stacking.
5. **Motion with restraint.** Animate `transform` and `opacity` only; honor `prefers-reduced-motion: reduce`; zero jank or decorative bounce on high-frequency UI.
6. **Minimal code comments.** Comment non-obvious intent/constraints only — skip filler narration.

## Verification before finishing

- Contrast meets 4.5:1 in all color modes (check pairs with `scripts/contrast.mjs --fg "#..." --bg "#..."`); focus rings visible via Tab.
- Layout checked at mobile (~375 px), tablet (~768 px), and desktop (~1280+ px).
- No console errors, broken links, or layout shift (CLS) from unsized media.
- Report anything not visually rendered in a browser as **Unverified**.
