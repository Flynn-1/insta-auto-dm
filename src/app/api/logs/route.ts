import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [jobs, webhooks, sentCount, pendingCount, failedCount, activeRules] =
    await Promise.all([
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
      prisma.dmJob.count({ where: { status: "PENDING" } }),
      prisma.dmJob.count({ where: { status: "FAILED" } }),
      prisma.automationRule.count({ where: { isActive: true } }),
    ]);

  return NextResponse.json({
    stats: {
      sentCount,
      pendingCount,
      failedCount,
      activeRules,
    },
    jobs,
    webhooks,
  });
}
