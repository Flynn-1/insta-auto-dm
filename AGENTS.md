# Repository Conventions — AutoDM Studio

## Stack & Hosting Constraints
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Database:** MySQL via Prisma ORM (`prisma/schema.prisma`)
- **Hosting:** Hostinger Unlimited (Node.js + MySQL + Unlimited Cron Jobs). No always-running background daemon workers — use `/api/cron/process` triggered by Hostinger Cron.
- **Auth:** Email/password with `crypto.scryptSync` + HMAC-signed `HttpOnly` cookie (`src/lib/auth.ts`).

## Agent Execution Rules (Agent-Optimizer)
1. Scope once, search before reading, read targeted ranges only.
2. Batch independent reads, writes, and shell checks in parallel.
3. Keep code comments minimal — explain non-obvious *why* only.
4. Verify with `npm run build` before finishing.

## UI/UX Standards (UI-UX-Design-Skills)
- **Design system:** Warm Editorial Utility — paper canvas (`#F7F5F0`), sidebar surface (`#F0EDE6`), white cards (`#FFFFFF`), ink (`#181613`), muted stone (`#57534E`), vermilion accent (`#B93D17`). Avoid generic purple/pink gradients and glowing blobs.
- **Accessibility:** WCAG AA contrast ≥ 4.5:1, visible `:focus-visible` rings, semantic landmarks, touch targets ≥ 44×44 px, responsive down to 320 px.
- **Optical craft:** `tabular-nums` on counters/timestamps, `slashed-zero` on monospace URLs/tokens, concentric radii, hairline alpha borders, `prefers-reduced-motion: reduce`.
