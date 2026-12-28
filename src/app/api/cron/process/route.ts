import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { executeDmJob } from "@/lib/automation";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { processDueFlowExecutions } from "@/lib/flows";
import { refreshLongLivedToken } from "@/lib/instagram";

export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    // Fail closed in production when CRON_SECRET is not configured.
    return process.env.NODE_ENV !== "production";
  }
  const headerToken = request.headers.get("x-cron-secret");
  const authHeader = request.headers.get("authorization");
  const queryToken = new URL(request.url).searchParams.get("secret");
  return (
    headerToken === secret ||
    authHeader === `Bearer ${secret}` ||
    queryToken === secret
  );
}

async function runCronTasks() {
  // 1. Retry up to 25 PENDING DM jobs whose backoff window has elapsed
  const now = new Date();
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
  for (const job of pendingJobs) {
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
    if (acc.igUserId.startsWith("demo_")) continue;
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

  // 3. Resume delayed flow executions and follow-up nudges
  const flowSummary = await processDueFlowExecutions(25);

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
