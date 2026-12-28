---
name: footer-design
description: Designs, builds, and reviews semantic, responsive website footers with clean link hierarchy, brand lockup, optional newsletter/CTA, legal links, and accessible contrast. Use when creating or auditing a site footer.
license: MIT
metadata:
  author: Flynn-1
  version: "1.0.0"
---

# Footer Design

A great footer finishes the page cleanly and helps visitors find secondary destinations without clutter. Baseline contrast/spacing tokens live in `../../references/design-tokens.md`.

## Structure

Use a semantic `<footer>` landmark with `nav` regions labeled via `aria-label` (e.g., `aria-label="Footer navigation"`):

1. **Top row (grid):** Brand mark + 1-line description on the left, **3–4 grouped link columns** on the right (4–7 links per column, clear short headings like Product, Company, Resources, Legal).
2. **Optional action block:** Single compact newsletter form (with visible `<label>` or `aria-label`, clear submit verb, inline status message) or one quiet secondary CTA — never two competing forms.
3. **Bottom legal bar:** Separated by a hairline top border (`1px solid`). Copyright year + entity, Privacy, Terms, optional language/region switcher or social icon links (each with `aria-label`).

## Responsive & visual rules

- **Desktop (≥ 1024 px):** 4–5 column grid inside `max-width: 1200–1280 px`, generous top/bottom padding (`64–80 px` top, `32–40 px` bottom).
- **Tablet (640–1023 px):** 2–3 columns.
- **Mobile (`< 640 px`):** 1–2 columns stacked cleanly with comfortable tap spacing (`min-height: 44px` or generous vertical gap between links).
- **Contrast:** muted footer links still meet **≥ 4.5:1** contrast against the footer background; visible `:focus-visible` ring on every link and input.
- **Avoid:** giant empty boxes, redundant copies of every header dropdown item, unlabelled icon-only social links, or cookie-banner soup baked inside the footer.
