import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { demoGetLogs, isDemoUser } from "@/lib/demoStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (isDemoUser(user)) {
    return NextResponse.json(demoGetLogs());
  }

  const [
    jobs,
    webhooks,
    sentCount,
    pendingCount,
    awaitingFollowCount,
    failedCount,
    activeRules,
    clickAgg,
    flowsWaitingCount,
    flowsDelayedCount,
  ] = await Promise.all([
    prisma.dmJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        rule: { select: { id: true, name: true } },
        account: { select: { id: true, username: true } },
      },
    }),
    prisma.webhookLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.dmJob.count({ where: { status: "SENT" } }),
    prisma.dmJob.count({
      where: { status: { in: ["PENDING", "AWAITING_FOLLOW"] } },
    }),
    prisma.dmJob.count({ where: { status: "AWAITING_FOLLOW" } }),
    prisma.dmJob.count({ where: { status: "FAILED" } }),
    prisma.automationRule.count({ where: { isActive: true } }),
    prisma.trackedLink.aggregate({ _sum: { clicks: true } }),
    prisma.flowExecution.count({ where: { status: "WAITING_INPUT" } }),
    prisma.flowExecution.count({ where: { status: "DELAYED" } }),
  ]);

  return NextResponse.json({
    stats: {
      sentCount,
      pendingCount,
      awaitingFollowCount,
      failedCount,
      activeRules,
      totalClicks: clickAgg._sum.clicks ?? 0,
      flowsWaitingCount,
      flowsDelayedCount,
    },
    jobs,
    webhooks,
  });
}
