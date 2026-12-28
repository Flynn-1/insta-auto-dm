---
name: ui-components
description: Designs, builds, and reviews core web UI components — buttons, cards, forms, autofocus, modals/dialogs, popovers, drawers, toasts, and tooltips — with full interactive states and accessibility. Use when creating or auditing UI components.
license: MIT
metadata:
  author: Flynn-1
  version: "1.0.0"
---

# UI Components

Load `../../references/components-spec.md` (relative to the real `UI-UX-Design-Skills` dir) for exact sizing, focus, validation, and popup rules.

- Cover every state: default, hover, active, `:focus-visible`, disabled, loading, empty, error.
- Use native elements first: `<button>`, `<a>`, `<label>`, `<dialog>` (`showModal()`), `popover`.
- Use `autofocus` only on dedicated single-purpose screens (e.g., search modal); return focus to the trigger when closing overlays.
- Hit targets `≥ 44×44 px` on touch; text contrast `≥ 4.5:1`.
