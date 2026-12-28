# Perceived Performance & Reliability Patterns

11 patterns that make web apps feel instant, honest, and rock-solid under slow or flaky networks.

| Pattern | Implementation | Guardrail |
| --- | --- | --- |
| **Skeleton handoff** | Render layout-matching skeleton shapes, then short opacity crossfade (`150 ms`) into real data | Match exact card/row height to prevent CLS; stop shimmer under reduced motion |
| **Prefetch on hover** | Trigger route/data prefetch on `pointerenter`/`focus` (after `60–100 ms` intent delay) | Skip on `navigator.connection.saveData`; respect cache headers |
| **Optimistic UI** | Update UI immediately on user action; reconcile server response and roll back cleanly on failure | Show clear inline error + Undo/retry when a write fails |
| **Blur-up images** | Tiny inline LQIP/blurred placeholder fading smoothly into sharp full image on load | Always keep explicit `width`/`height` or `aspect-ratio`; never blur LCP lazily |
| **Reserved space** | Reserve exact dimensions (`aspect-ratio`, `min-height`) for images, ads, embeds, and async slots | Target `CLS ≤ 0.1` across mobile and desktop |
| **No white flash** | Tiny synchronous inline `<script>` in `<head>` sets theme class + `color-scheme` before first paint | Match OS `prefers-color-scheme` by default; avoid localStorage errors in private mode |
| **Streaming results** | Render partial server/AI output progressively as chunks arrive (`ReadableStream`/SSR streaming) | Keep scroll anchored at bottom only while user hasn't scrolled up |
| **Honest progress** | Show real step/byte counts when known; use calm indeterminate indicator when unknown | Never fake a smooth 0→99% bar that stalls forever |
| **Preload** | `<link rel="preload">` / `fetchpriority="high"` for LCP image and critical above-the-fold font | Preload only 1–2 truly critical assets; over-preloading slows everything |
| **Retry countdown** | On HTTP 429/5xx, display live countdown (`Retry in 5s`) honoring `Retry-After`, plus manual Retry | Announce retries cleanly; never spam automatic infinite retries |
| **Leave & get notified** | For long jobs (> 10 s), offer email/push/in-app notification so users can close the tab safely | Persist job ID server-side; confirm notification destination clearly |
