# Scroll, Page & Cursor Motion + Screen Optimization

Rules for scroll-driven effects, smooth page transitions, popup animations, mouse/cursor interactions, and Core Web Vitals (LCP, INP, CLS).

## Scroll animations
- Prefer CSS Scroll-Driven Animations (`animation-timeline: view()` / `scroll()`) with progressive enhancement (`@supports`) over JS scroll listeners.
- If using JS, use `IntersectionObserver` (reveal once, `unobserve` after entry) — never poll `window.scrollY` with layout reads every frame.
- Reveal `opacity` + small `translateY(12–24px)` only; **never** leave content invisible (`opacity: 0`) if JS fails or reduced motion is enabled.

## Smooth page transitions (View Transitions API)
- Use native View Transitions (`@view-transition { navigation: auto; }` or `document.startViewTransition()` in SPAs) with fast cross-fades/shared-element moves (`180–300 ms`).
- Gate behind `@media (prefers-reduced-motion: reduce)` and degrade cleanly to instant swaps in unsupported browsers.

## Popup & overlay animations
- Animate `opacity` + slight `scale(0.96 → 1)` / `translateY(8px → 0)` (`160–240 ms` enter, ~75% exit).
- For native `<dialog>` / `popover`, use `@starting-style` + `transition-behavior: allow-discrete` where supported, with instant fallback elsewhere.

## Mouse / cursor interactions
- Wrap hover-only effects (3D tilt, spotlight, magnetic pull) in `@media (hover: hover) and (pointer: fine)` so touch devices never get stuck hover states.
- Keep pointer tracking throttled via `requestAnimationFrame` and move elements with `transform: translate3d(...)` only. Never hijack or hide the native system cursor for critical forms/reading.

## Core Web Vitals & smooth pages
- **LCP (`≤ 2.5 s`):** preload hero image (`fetchpriority="high"`), no `loading="lazy"` above the fold, avoid blocking fonts (`font-display: swap`).
- **INP (`≤ 200 ms`):** keep click handlers light, avoid long synchronous tasks on main thread, use `content-visibility: auto` on long off-screen sections.
- **CLS (`≤ 0.1`):** explicit `width`/`height` or `aspect-ratio` on all images/videos/iframes; reserve space for dynamic banners/skeletons.
- **Meta tags + preview image:** always ship `<title>`, meta description, Open Graph (`og:title`, `og:description`, `og:image` `1200×630`), and `twitter:card` so shared links render cleanly.
