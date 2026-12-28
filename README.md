# AutoDM Studio — Instagram Auto-DM Automation

A full-stack **Next.js + MySQL (Prisma)** web app to manage **Instagram Comment-to-DM, Story Reply, and DM Keyword automations** using the official **Meta Instagram API with Instagram Login**.

Built to deploy cleanly on **Hostinger Unlimited (Node.js + MySQL + Cron Jobs)** with zero always-running background daemons required.

## Features
- **Official Instagram OAuth (`graph.instagram.com`)** with AES-256-GCM encrypted token storage in MySQL.
- **Real-Time Meta Webhooks** (`/api/webhook`) with `X-Hub-Signature-256` verification and event deduplication.
- **Automation Rule Builder**: Comment-to-DM (specific Post/Reel or All), Incoming DM keywords, Story Reply triggers, CTA URL buttons, and optional Public Comment Reply.
- **MySQL Job Queue + Cron Endpoint** (`/api/cron/process`): Retries failed/rate-limited DMs and auto-refreshes 60-day Instagram tokens before they expire.
- **Built-in Demo Account & Simulator**: Test keyword matching and rule execution locally before connecting Meta.

## Local Setup
1. Copy `.env.example` to `.env` and fill in `DATABASE_URL` (your MySQL database).
2. Install dependencies and push the Prisma schema:
   ```bash
   npm install
   npm run db:push
   ```
3. Run the dev server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.

## Deploying on Hostinger Unlimited Plan
1. Create a subdomain (e.g., `dm.yourdomain.com`) and a MySQL database in **Hostinger hPanel**.
2. Push this repo to GitHub and deploy as a **Next.js / Node.js** web app via Git in hPanel.
3. Add your `.env` variables in hPanel (including `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `TOKEN_ENCRYPTION_KEY`, `CRON_SECRET`).
4. Run `npx prisma db push` via Hostinger **SSH**.
5. Exclude `/api/*` from page caching in Hostinger’s **Cache Manager**.
6. Add a **Hostinger Cron Job** (every 1 minute):
   ```bash
   curl -s "https://dm.yourdomain.com/api/cron/process?secret=YOUR_CRON_SECRET"
   ```
