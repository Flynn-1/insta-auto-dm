# Design Tokens

Practical baseline tokens for web UI when the project has no design system yet. Adapt colors and fonts to the product rather than shipping defaults verbatim.

## Contrast & hit targets

| Rule | Minimum | Notes |
| --- | --- | --- |
| Body text contrast | 4.5:1 | WCAG AA; apply to buttons, links, inputs, and muted text |
| Large text (≥ 24 px or ≥ 18.5 px bold) | 3:1 | Prefer 4.5:1 where practical |
| UI boundaries & focus rings | 3:1 | Visible `:focus-visible` ring, never bare `outline: none` |
| Touch hit targets | 44 × 44 px | Pad the click area, not necessarily the visual icon |

## Spacing scale (4 px base)

`4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px`

- Tight coupling (icon + label): `4–8 px`
- Inside cards/panels: `16–24 px`
- Between sections: `64–96 px` (desktop), `48–64 px` (mobile)

## Fluid type scale

| Role | Size | Line-height | Tracking |
| --- | --- | --- | --- |
| Hero display (`h1`) | `clamp(2.25rem, 5vw, 4rem)` | `1.05–1.12` | `-0.025em` |
| Section heading (`h2`) | `clamp(1.6rem, 3vw, 2.5rem)` | `1.15–1.2` | `-0.02em` |
| Body copy | `1rem` (`16 px`) min | `1.5–1.65` | `0` |
| Small / caption | `0.875rem` (`14 px`) | `1.4` | `0` |

Keep prose line width at `55–70 ch` (`max-width: 65ch`). Use `font-variant-numeric: tabular-nums` for prices, metrics, and counters.

## Breakpoints

- Mobile: `< 640 px` (single column, stacked CTAs/footer)
- Tablet: `640–1023 px` (2-column grids)
- Desktop: `≥ 1024 px` (`max-width: 1200–1280 px` container, side-padding `24–32 px`)

## UX laws & optical craft

| Principle | Rule |
| --- | --- |
| **Fitts's law** | Make frequent targets large and close to pointer/thumb (`≥ 44×44 px` touch). |
| **Hick's law** | Fewer choices = faster decisions; group options and highlight 1 primary path. |
| **Doherty threshold** | Keep UI response under **`400 ms`** (or show immediate skeleton/optimistic state). |
| **Tabular numbers** | `font-variant-numeric: tabular-nums` so counters, prices, and timers never jitter. |
| **Optical centering** | Nudge play triangles/icons `1–2 px` optically rather than trusting raw bounding-box math. |
| **Concentric radius** | `inner-radius = max(0, outer-radius − padding)` for nested rounded surfaces. |
| **Alpha borders** | Hairline translucent borders (`rgba(0,0,0,0.08)` light / `rgba(255,255,255,0.12)` dark) blend cleanly over any surface. |
| **Layered shadows** | Stack tight contact shadow + soft ambient shadow for natural depth (not one heavy blur). |
| **Balanced headlines** | Use `text-wrap: balance` on short headings (`≤ 3` lines) and `text-wrap: pretty` on body copy to avoid lonely orphans. |
| **Fewer alignment lines** | Snap elements to 2–3 shared vertical/horizontal axes — scattered offsets create visual noise. |
| **All shades the same hue** | Build neutral and accent ramps from a consistent hue (subtle chroma tint) so greys never clash. |
| **Eased gradients** | Add intermediate color stops (eased curve) instead of linear 2-stop fades to avoid hard bands. |
| **Slashed zeros in code** | Use `font-variant-numeric: slashed-zero` (or coding fonts with slashed zeros) so `0` and `O` never collide. |
| **Highlights stick out** | Keep surrounding UI quiet so the 1–2 real highlights carry unmistakable contrast. |
| **Use my design system** | Reuse the project's existing tokens, spacing, and components before inventing new ones. |
| **No thin small text** | Avoid font weights `< 400` below `16 px` — thin strokes break up on non-retina screens. |
| **Tint shadows on color** | On colored surfaces, tint shadows with a darker shade of that hue instead of muddy neutral grey. |
| **Hang the quote marks** | Pull opening quote marks into the margin (`hanging-punctuation: first` or slight negative `text-indent`) so body edges stay flush. |
