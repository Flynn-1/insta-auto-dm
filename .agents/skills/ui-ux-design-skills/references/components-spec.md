# Components Spec

Concrete rules for buttons, cards, forms, popups/modals, and autofocus.

## Buttons
- **Hierarchy:** 1 primary (filled, ≥ 4.5:1 text contrast), optional secondary (outline/tonal), quiet tertiary (ghost/text).
- **Sizes:** compact `36 px` (desktop pointer only), default `44 px` touch-safe min, large `48–52 px` hero CTA. Horizontal padding ≥ `16–20 px`.
- **States:** default, `:hover`, `:active` (`transform: scale(0.98)`), `:focus-visible` (3:1 ring — **always keep the focus ring**), `disabled` (`aria-disabled` or attribute), loading (preserve width to prevent layout shift).
- **One line:** keep button labels short with `white-space: nowrap` so CTAs never wrap awkwardly onto two lines.
- **Copy:** verb-first ("Save changes", not "Submit").

## Cards
- **Purpose:** group related info around 1 action or summary. Never wrap everything in nested bordered cards.
- **Structure:** optional media (`aspect-ratio` set) → eyebrow/meta → title → 1–2 line summary → action. Keep padding `16–24 px`, consistent border-radius (concentric inner radius = `max(0, outer − padding)`).
- **Interactive cards:** make the whole card a single clean link/button or keep one primary control — never trap nested links inside `<button>`.

## Forms & autofocus
- **Labels:** always visible `<label for="...">` above inputs — never placeholder-only labels.
- **Autofocus:** use `autofocus` sparingly (only on a dedicated single-purpose screen like search modal or OTP/login). Never hijack scroll on long pages or fight screen readers. Move focus into a newly opened dialog, and return focus to its trigger on close.
- **Validation:** inline errors linked with `aria-describedby`, `aria-invalid="true"`, clear fix instructions, never clear valid user input on error. Use proper `type`, `inputmode`, and `autocomplete` attributes.

## Popups, modals, drawers & tooltips
- **Modals:** native `<dialog>` with `showModal()` (built-in focus trap, Esc dismiss, backdrop). One modal open at a time.
- **Non-modal popovers/dropdowns:** native `popover` API or anchored panel; dismiss on outside click and `Esc`.
- **Toasts:** non-blocking, `role="status"` (`aria-live="polite"`), auto-dismiss only non-error confirmations. Never put critical errors in a vanishing toast.
- **Tooltips:** pointer hover + keyboard `:focus-visible`; delay open `200–400 ms`; never hide essential instructions in a tooltip.
