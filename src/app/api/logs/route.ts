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
    ownedAccounts,
  ] = await Promise.all([
    prisma.dmJob.findMany({
      where: { account: { userId: user.id } },
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        rule: { select: { id: true, name: true } },
        account: { select: { id: true, username: true } },
      },
    }),
    prisma.webhookLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.dmJob.count({ where: { status: "SENT", account: { userId: user.id } } }),
    prisma.dmJob.count({
      where: { status: { in: ["PENDING", "AWAITING_FOLLOW"] }, account: { userId: user.id } },
    }),
    prisma.dmJob.count({ where: { status: "AWAITING_FOLLOW", account: { userId: user.id } } }),
    prisma.dmJob.count({ where: { status: "FAILED", account: { userId: user.id } } }),
    prisma.automationRule.count({ where: { isActive: true, account: { userId: user.id } } }),
    prisma.trackedLink.aggregate({ where: { rule: { account: { userId: user.id } } }, _sum: { clicks: true } }),
    prisma.flowExecution.count({ where: { status: "WAITING_INPUT", account: { userId: user.id } } }),
    prisma.flowExecution.count({ where: { status: "DELAYED", account: { userId: user.id } } }),
    prisma.instagramAccount.findMany({ where: { userId: user.id }, select: { id: true, igUserId: true } }),
  ]);

  const ownedAccIds = new Set(ownedAccounts.map((a) => a.id));
  const ownedIgIds = new Set(ownedAccounts.map((a) => a.igUserId));

  const filteredWebhooks = webhooks
    .filter((w) => {
      if (w.payloadJson) {
        try {
          const parsed = JSON.parse(w.payloadJson);
          const hasAcc = parsed.accountId && ownedAccIds.has(String(parsed.accountId));
          const hasIg = parsed.recipientId && ownedIgIds.has(String(parsed.recipientId));
          const hasEntry =
            Array.isArray(parsed.entry) &&
            parsed.entry.some((e: { id?: string | number }) =>
              ownedIgIds.has(String(e?.id || ""))
            );
          return Boolean(hasAcc || hasIg || hasEntry);
        } catch { }
      }
      return false;
    })
    .slice(0, 25)
    .map(w => ({ ...w, payloadJson: "{}" }));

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
    webhooks: filteredWebhooks,
  });
}
