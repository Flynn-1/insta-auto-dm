---
name: perceived-perf
description: Implements and audits 11 perceived-performance and reliability UI patterns — skeleton handoff, prefetch on hover, optimistic UI, blur-up images, reserved space (zero CLS), no white flash, streaming results, honest progress, preload, retry countdown, and leave-and-get-notified. Use when making web apps feel instant and resilient.
license: MIT
metadata:
  author: Flynn-1
  version: "1.0.0"
---

# Perceived Performance

Load `../../references/perceived-perf.md` (relative to the real `UI-UX-Design-Skills` dir) for exact rules across all 11 patterns.

- Prevent CLS with exact reserved dimensions (`aspect-ratio`, `min-height`) and no white flash (`color-scheme` inline script).
- Reconcile optimistic UI cleanly on server failure; never fake progress bars.
- Gate hover prefetch behind `saveData` checks and keep critical preloads to 1–2 assets.
