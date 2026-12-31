import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { executeDmJob } from "@/lib/automation";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { processDueFlowExecutions } from "@/lib/flows";
import { refreshLongLivedToken } from "@/lib/instagram";

export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  const headerToken = request.headers.get("x-cron-secret");
  const authHeader = request.headers.get("authorization");
  let token = "";
  if (headerToken) token = headerToken;
  else if (authHeader?.startsWith("Bearer ")) token = authHeader.slice(7);
  
  if (!token) return false;
  try {
    const a = crypto.createHash("sha256").update(token).digest();
    const b = crypto.createHash("sha256").update(secret).digest();
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

async function runCronTasks() {
  // 1. Recover stale PROCESSING jobs
  const now = new Date();
  await prisma.dmJob.updateMany({
    where: { status: "PROCESSING", updatedAt: { lt: new Date(now.getTime() - 10 * 60_000) } },
    data: { status: "PENDING" },
  });

  // 1b. Retry up to 25 PENDING DM jobs
  const pendingJobs = await prisma.dmJob.findMany({
    where: {
      status: "PENDING",
      attempts: { lt: 3 },
      OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
    },
    include: { account: true },
    orderBy: { createdAt: "asc" },
    take: 25,
  });

  let sent = 0;
  let failed = 0;
  
  const { HOURLY_DM_LIMIT } = await import("@/lib/automation");

  for (const job of pendingJobs) {
    const claim = await prisma.dmJob.updateMany({
      where: { id: job.id, status: "PENDING" },
      data: { status: "PROCESSING" },
    });
    if (claim.count === 0) continue;

    const sentLastHour = await prisma.dmJob.count({
      where: {
        accountId: job.accountId,
        status: "SENT",
        sentAt: { gte: new Date(Date.now() - 3600_000) },
      },
    });
    
    if (sentLastHour >= HOURLY_DM_LIMIT) {
      await prisma.dmJob.update({
        where: { id: job.id },
        data: { status: "PENDING", nextRetryAt: new Date(Date.now() + 10 * 60_000) },
      });
      continue;
    }

    const res = await executeDmJob(job);
    if (res.ok) sent++;
    else failed++;
  }

  // 2. Refresh Instagram long-lived tokens expiring within 7 days
  const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const expiringAccounts = await prisma.instagramAccount.findMany({
    where: {
      isActive: true,
      tokenExpiresAt: { lte: sevenDaysFromNow },
    },
  });

  let tokensRefreshed = 0;
  for (const acc of expiringAccounts) {
    if (acc.igUserId.startsWith("demo_") || acc.platform === "FACEBOOK") continue;
    try {
      const currentToken = decryptToken(acc.accessTokenEnc);
      const refreshed = await refreshLongLivedToken(currentToken);
      await prisma.instagramAccount.update({
        where: { id: acc.id },
        data: {
          accessTokenEnc: encryptToken(refreshed.accessToken),
          tokenExpiresAt: new Date(Date.now() + refreshed.expiresIn * 1000),
        },
      });
      tokensRefreshed++;
    } catch (err) {
      console.error(`Token refresh failed for @${acc.username}:`, err);
    }
  }

  // Expire stale WAITING_INPUT FlowExecutions
  await prisma.flowExecution.updateMany({
    where: { status: "WAITING_INPUT", updatedAt: { lt: new Date(now.getTime() - 24 * 3600_000) } },
    data: { status: "EXPIRED" }
  });

  // 3. Resume delayed flow executions and follow-up nudges
  const flowSummary = await processDueFlowExecutions(25);

  try {
    await prisma.webhookLog.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - 30 * 24 * 3600_000) } }
    });
    await prisma.trackedLinkClick.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - 90 * 24 * 3600_000) } }
    });
  } catch (err) {
    console.error("Cleanup error:", err);
  }

  return {
    processedJobs: pendingJobs.length,
    sent,
    failed,
    tokensRefreshed,
    flowsProcessed: flowSummary,
    timestamp: new Date().toISOString(),
  };
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await runCronTasks();
  return NextResponse.json(summary);
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await runCronTasks();
  return NextResponse.json(summary);
}
