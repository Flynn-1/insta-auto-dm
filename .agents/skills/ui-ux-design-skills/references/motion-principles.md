# Motion Principles

Rules for smooth, intentional web animations that stay inside a 60 fps frame budget.

## Composite-only properties

Animate **only** properties the browser compositor handles without layout/paint thrash:
- `transform` (`translate`, `scale`, `rotate`)
- `opacity`
- `clip-path` (sparingly, small areas)

**Avoid animating:** `width`, `height`, `top`, `left`, `margin`, `padding`, `filter`, `backdrop-filter`, `box-shadow`.

## Durations & easing

| Interaction | Duration | Curve |
| --- | --- | --- |
| Hover / press feedback | `120–180 ms` | `cubic-bezier(0.2, 0, 0, 1)` |
| Popover / dropdown / tooltip | `160–250 ms` (max `250 ms`) | Strong ease-out `cubic-bezier(0.22, 1, 0.36, 1)`; start at `scale(0.95)`, **never `0`** |
| Modal / drawer / sheet | `240–320 ms` | Strong ease-out `cubic-bezier(0.22, 1, 0.36, 1)` |
| On-screen move / reposition | `200–320 ms` | Ease-in-out `cubic-bezier(0.4, 0, 0.2, 1)` |
| Hero entrance / reveal | `400–600 ms` | `cubic-bezier(0.16, 1, 0.3, 1)` (stagger `40–80 ms`, ≤ 4 elements) |
| Exit transition | **Shorter** (~65–75% of enter) | Fast out, never lingers or bounces |

## Classic animation craft (use lightly on expressive moments)

- **Squash & stretch:** tiny volume-preserving flex (`scaleX`/`scaleY` ±5–15%) on playful toggles or drops.
- **Anticipation:** brief micro-windup (`1–2 px` or `0.97` dip) before a major launch/action.
- **Follow through:** secondary element (icon/label/shadow) settles `20–50 ms` after its container.
- **Move in arcs:** slight curved path (`offset-path` or combined X/Y easing) instead of robotic straight lines when dragging/flying objects.
- **No bounce on everyday UI:** reserve overshoot/spring bounce for rare celebratory moments — never dropdowns, tables, or settings.

## Reduced motion (mandatory)

Always gate non-essential motion:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

## Restraint & anti-patterns

- No permanent `will-change` on dozens of elements.
- No bouncing/pulsing CTA buttons or distracting idle loops.
- **24 fps or more:** target `60 fps`; never ship choppy motion, canvas, video, or animations below `24 fps`.
- **Fade overlaps as a group:** animate `opacity` on the parent container (not each overlapping child) so seams don't double-blend through each other.
- Keep animations interruptible; avoid locking scroll or delaying first paint behind intros.
