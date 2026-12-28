---
name: hero-section
description: Designs, builds, and reviews above-the-fold website hero sections with clear headline hierarchy, focused CTAs, crisp media framing, fast LCP, and responsive stacking. Use when creating or improving a landing page hero, banner, or above-the-fold section.
license: MIT
metadata:
  author: Flynn-1
  version: "1.0.0"
---

# Hero Section

Build above-the-fold heroes that explain the value in under 5 seconds and drive one clear action. Baseline contrast/type tokens live in `../../references/design-tokens.md`.

## Structure (top to bottom)

1. **Optional eyebrow / context line:** plain, brief (≤ 5 words) — skip glowing "New ✨" pill clichés unless meaningful.
2. **Headline (`h1`):** `clamp(2.25rem, 5vw, 4rem)`, tight leading (`1.05–1.12`), clear outcome (not buzzwords). Keep to 1–2 lines on desktop.
3. **Supporting subhead:** 1–2 short sentences (`max-width: 56ch`, ≥ 16–18 px, contrast ≥ 4.5:1).
4. **CTAs:** **1 primary** filled/high-contrast action + at most **1 quiet secondary** action (link or outline). Verbs say what happens ("Start free trial", not "Submit").
5. **Visual anchor:** real product UI, photograph, or purposeful illustration with explicit `width`/`height` or `aspect-ratio` to prevent CLS. Add `fetchpriority="high"` and skip `loading="lazy"` on the LCP image.

## Layout options (pick one that fits the subject)

- **Split (2-column):** copy left, product visual right (stacks copy-first on mobile).
- **Centered editorial:** strong headline + subhead + CTA centered over a full-bleed product screenshot or calm backdrop.
- **Full-bleed visual:** image/video behind a legible scrim/overlay meeting ≥ 4.5:1 text contrast.

## Checklist

- Fits headline, subhead, and primary CTA inside a `1280×720` laptop viewport without forcing scroll.
- Clean mobile stack (`< 640 px`) with full-width or well-spaced CTAs (≥ 44 px height).
- No generic purple-on-dark gradients, floating glossy orbs, or hidden-until-JS hero text.
- Entrance motion (if any) uses `transform`/`opacity` ≤ 600 ms and honors `prefers-reduced-motion` (`../../references/motion-principles.md`).
