---
trigger: always_on
description: "Require a tactile jelly-like sliding pill indicator for all tab switchers and segmented controls."
---

# Jelly Tab Switcher Motion Rule

All segmented controls, mode switchers, and tab bars (`role="tablist"` / `role="tab"`, including auth mode toggles, preview tabs, status filters, and flow steppers) must use a **jelly-like sliding pill transition** instead of abrupt background swaps:

1. **Single sliding indicator:** Render one shared active pill element positioned behind the tab buttons (`pointer-events-none`) that travels from the previously selected tab to the newly selected tab.
2. **Jelly squash-and-stretch:** Animate with `transform` only — `translateX(...)` paired with a brief mid-travel `scaleX` / `scaleY` stretch and soft spring overshoot (e.g., `cubic-bezier(0.34, 1.45, 0.64, 1)`, duration `280–360 ms`).
3. **GPU-safe properties only:** Never animate `width`, `left`, `right`, `filter`, `backdrop-filter`, or `box-shadow` on glass/tab indicators.
4. **Accessibility & hit targets:** Keep every tab button `≥ 44×44 px` on touch, preserve visible `:focus-visible` rings, maintain `aria-selected` states, and disable the jelly bounce under `@media (prefers-reduced-motion: reduce)` so the indicator switches instantly.
