import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [users, userCount, accountCount, ruleCount, sentDmCount, pendingDmCount] =
    await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          _count: { select: { accounts: true } },
        },
      }),
      prisma.user.count(),
      prisma.instagramAccount.count(),
      prisma.automationRule.count(),
      prisma.dmJob.count({ where: { status: "SENT" } }),
      prisma.dmJob.count({
        where: { status: { in: ["PENDING", "AWAITING_FOLLOW"] } },
      }),
    ]);

  return NextResponse.json({
    stats: {
      userCount,
      accountCount,
      ruleCount,
      sentDmCount,
      pendingDmCount,
    },
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      accountCount: u._count.accounts,
      createdAt: u.createdAt.toISOString(),
    })),
  });
}
