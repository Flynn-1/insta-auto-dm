---
trigger: always_on
description: "Require smooth, GPU-safe jelly-like transitions for all tab switchers, segmented controls, dropdowns, and popover menus."
---

# Jelly Motion Rule — Tabs, Switchers & Dropdowns

All segmented controls, mode switchers, tab bars (`role="tablist"` / `role="tab"`), custom dropdowns (`<JellySelect />`), and popover menus must use **smooth, GPU-safe jelly spring motion** instead of abrupt pops:

## 1. Tab Switchers & Segmented Controls
- **Single sliding indicator:** Render one shared active pill element positioned behind the tab buttons (`pointer-events-none`) that travels from the previously selected tab to the newly selected tab.
- **Jelly squash-and-stretch:** Animate with `transform` only — `translate3d(...)` paired with a brief mid-travel `scale3d` stretch and soft spring overshoot (`cubic-bezier(0.34, 1.45, 0.64, 1)`, duration `280–360 ms`).

## 2. Dropdowns & Popover Menus
- **Smooth jelly open:** Anchor `transform-origin: top center` and animate `transform: scale3d(...) translateY(...)` + `opacity` over `260–320 ms` with a subtle settle overshoot (`scale3d(0.95, 0.84, 1) translateY(-6px)` → `scale3d(1.015, 1.025, 1) translateY(1px)` → `scale3d(1, 1, 1)`).
- **Native popovers:** Use top-level `@starting-style` plus discrete transitions (`display`, `overlay`) so native HTML `popover` menus animate cleanly without hand-rolled JS timers.
- **Keyboard & dismiss:** Dropdowns must support `aria-haspopup="listbox"`, `aria-expanded`, `Escape` and outside-click close, and `ArrowUp` / `ArrowDown` / `Enter` / `Space` navigation.

## 3. Performance & Accessibility Guardrails
- **GPU-safe properties only:** Never animate `width`, `left`, `right`, `filter`, `backdrop-filter`, or `box-shadow` on glass/tab/menu surfaces.
- **Hit targets & motion:** Keep interactive controls `≥ 44×44 px` on touch, preserve visible `:focus-visible` rings, and disable all jelly transitions/animations under `@media (prefers-reduced-motion: reduce)`.
