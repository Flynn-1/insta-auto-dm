# UX Clarity & Conversion Patterns

11 practical patterns that remove user friction, prevent errors, and build trust.

| Pattern | Rule & Implementation | Anti-pattern |
| --- | --- | --- |
| **Sticky action bar** | Pin Save/Discard/Checkout actions at bottom on long forms or edit pages (`env(safe-area-inset-bottom)`) | Burying Save at the very top/bottom of a 10-screen form |
| **One primary button** | Exactly 1 high-emphasis filled CTA per view/dialog; secondary actions stay outline or ghost | Two or three competing bright primary buttons side-by-side |
| **Total price upfront** | Show fees, taxes, discounts, and final total before checkout entry | Surprise fees revealed only on the final payment click |
| **Live preview** | Reflect theme, formatting, or content edits immediately in an adjacent preview pane | Forcing Save + Reload just to inspect a small change |
| **Forgiving search** | Tolerate typos, case, extra spaces, partial matches, and synonyms; show "Did you mean…" or reset CTA | Blank "0 results" dead end with no recovery action |
| **Icons need labels** | Pair navigation/action icons with short visible labels; icon-only controls always get `aria-label` + tooltip | Mystery icon rows users have to hover to understand |
| **Inline validation** | Validate on blur (or after submit, then live on edit) with `aria-invalid` + `aria-describedby` fix hint | Red errors flashing before the user finishes typing the first character |
| **Address autocomplete** | Use structured Places/postal lookup with proper `autocomplete` tokens (`street-address`, `postal-code`) | Blocking manual entry when autocomplete misses a rural address |
| **Smart defaults** | Pre-fill safe, common choices (user's locale/timezone, last-used filter) clearly shown and editable | Blank forms asking the user to re-pick obvious values every time |
| **Recently viewed** | Surface a compact horizontal strip of recent items/docs stored locally or per-account | Forcing users to dig through deep menus for items just opened |
| **Urgency in words** | Communicate real deadlines or limited stock plainly in copy ("Ends Friday") | Fake countdowns, pulsing red banners, or dark-pattern scarcity |
