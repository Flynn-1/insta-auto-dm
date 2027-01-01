# Repository Conventions — AutoDM Studio

## Stack & Hosting Constraints
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Database:** MySQL via Prisma ORM (`prisma/schema.prisma`)
- **Hosting:** Hostinger Unlimited (Node.js + MySQL + Unlimited Cron Jobs). No always-running background daemon workers — use `/api/cron/process` triggered by Hostinger Cron.
- **Auth:** Email/password with `crypto.scryptSync` + HMAC-signed `HttpOnly` cookie (`src/lib/auth.ts`).

## Route Structure
- `/` — Public landing page with interactive Reel-to-DM hero demo
- `/login` — Split-screen email/password sign-in and account creation
- `/dashboard` — Reel-First Visual Studio (Reel grid + 3-step Flow Composer + live Phone Simulator)
- `/dashboard/activity` — Filterable DM job logs, simulator, and webhook log feed
- `/dashboard/setup` — Meta Developer App & Hostinger Cron checklist

## Agent Execution Rules (Agent-Optimizer)
1. Scope once, search before reading, read targeted ranges only.
2. Batch independent reads, writes, and shell checks in parallel.
3. Keep code comments minimal — explain non-obvious *why* only.
4. Verify with `npm run build` before finishing.

## Known Repo Pitfalls
- **Keep `TriggerType` in sync:** When adding a trigger, update all 4 places together: `src/components/workspace/types.ts`, `src/components/portal/types.ts` (used by `demoStore.ts`), `src/lib/automation.ts`, and Zod enums in `src/app/api/rules/route.ts` + `[id]/route.ts`.
- **`requireOwnedAccount()` is a partial select:** It only returns `{ id, igUserId, username }`. Fetch `prisma.instagramAccount.findUnique(...)` whenever `platform` or `accessTokenEnc` is needed.
- **Never import server-only `src/lib/*` modules into `"use client"` files:** Keep pure helpers/defaults in zero-Node modules (e.g., `emailTemplates.ts`, `ruleSettings.ts`) — never import from `flows.ts`, `automation.ts`, `smtp.ts`, `aiAgent.ts`, or `contacts.ts` in client components.
- **Check icon imports & verify via `tsc` first:** Confirm every new `lucide-react` icon is imported before saving, and run `npx tsc --noEmit` before `npx next build`.
- **Windows Prisma DLL lock:** If `npm run build` hits `EPERM` renaming `query_engine-windows.dll.node` and `prisma/schema.prisma` was not changed, do not kill the user's dev server — verify with `npx tsc --noEmit` and `npx next build`.

## UI/UX Standards (UI-UX-Design-Skills)
- **Design system:** Reel-First Visual Studio — alabaster canvas (`#FAF8F5`), rail (`#F2EFEA`), white cards (`#FFFFFF`), espresso ink (`#161412`), muted stone (`#524E48`), creator cobalt accent (`#1D4ED8`), mint status (`#15803D` on `#DCFCE7`).
- **Typography:** `Bricolage Grotesque` (display), `Inter` (body/UI), `JetBrains Mono` (code/URLs/counters).
- **Accessibility:** WCAG AA contrast ≥ 4.5:1, visible `:focus-visible` rings, semantic landmarks, touch targets ≥ 44×44 px, responsive down to 320 px, `prefers-reduced-motion: reduce`.
- **Tab, switcher & dropdown motion:** All segmented controls/tab bars (`role="tablist"`), dropdowns (`<JellySelect />`), and popover menus must use smooth GPU-safe jelly spring motion (`transform`/`opacity` only, `@starting-style` for popovers, disabled under `prefers-reduced-motion`). See `.agents/rules/jelly-tab-switcher.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
