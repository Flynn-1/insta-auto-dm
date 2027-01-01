import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { demoGetAnalytics, isDemoUser } from "@/lib/demoStore";
import type {
  AnalyticsResponse,
  DailyClickPoint,
  RuleFunnelStat,
} from "@/components/portal/types";

export const dynamic = "force-dynamic";

interface ConversionSummary {
  bookedCalls: number;
  orders: number;
  revenueUsd: number;
}

const globalForDemoConversions = globalThis as unknown as {
  __autodmDemoConversions?: Array<{
    accountId: string;
    type: string;
    amount: number | null;
    currency: string;
    createdAt: string;
  }>;
};

function aggregateConversions(
  rows: Array<{ dmMessage: string }>
): ConversionSummary {
  let bookedCalls = 0;
  let orders = 0;
  let revenueUsd = 0;

  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.dmMessage) as {
        type?: unknown;
        amount?: unknown;
        currency?: unknown;
      };
      if (!parsed || typeof parsed !== "object") continue;
      if (parsed.type === "BOOKED_CALL") bookedCalls += 1;
      if (parsed.type === "ORDER") orders += 1;
      const currency =
        typeof parsed.currency === "string"
          ? parsed.currency.toUpperCase()
          : "USD";
      const amount =
        typeof parsed.amount === "number" && Number.isFinite(parsed.amount)
          ? parsed.amount
          : 0;
      if (amount > 0 && currency === "USD") {
        revenueUsd += amount;
      }
    } catch {
      // Skip malformed conversion JSON payloads without breaking analytics.
    }
  }

  return {
    bookedCalls,
    orders,
    revenueUsd: Math.round(revenueUsd * 100) / 100,
  };
}

function calcCtrPercent(clicks: number, triggered: number): number {
  if (triggered <= 0) return 0;
  return Math.round((clicks / triggered) * 1000) / 10;
}

function buildLast7DaysKeys(): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)
    );
    keys.push(d.toISOString().slice(0, 10));
  }
  return keys;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accountId = new URL(request.url).searchParams.get("accountId") || null;

  if (isDemoUser(user)) {
    const demoBase = demoGetAnalytics(accountId);
    const demoRows = (globalForDemoConversions.__autodmDemoConversions || [])
      .filter((c) => !accountId || c.accountId === accountId)
      .map((c) => ({ dmMessage: JSON.stringify(c) }));
    const extra = aggregateConversions(demoRows);
    return NextResponse.json({
      ...demoBase,
      conversions: {
        bookedCalls: 4 + extra.bookedCalls,
        orders: 6 + extra.orders,
        revenueUsd: Math.round((482 + extra.revenueUsd) * 100) / 100,
      },
    });
  }

  const dayKeys = buildLast7DaysKeys();
  const startDate = new Date(`${dayKeys[0]}T00:00:00.000Z`);

  const [rulesRaw, jobGroups, clickEvents, conversionJobs] = await Promise.all([
    prisma.automationRule.findMany({
      where: { account: { userId: user.id }, ...(accountId ? { accountId } : {}) },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        triggerType: true,
        isActive: true,
        triggerCount: true,
        trackedLinks: { select: { clicks: true } },
      },
    }),
    prisma.dmJob.groupBy({
      by: ["ruleId", "status"],
      where: { account: { userId: user.id }, ...(accountId ? { accountId } : {}) },
      _count: { _all: true },
    }),
    prisma.trackedLinkClick.findMany({
      where: {
        createdAt: { gte: startDate },
        trackedLink: { rule: { account: { userId: user.id }, ...(accountId ? { accountId } : {}) } }
      },
      select: { createdAt: true },
    }),
    prisma.dmJob.findMany({
      where: {
        triggerType: "CONVERSION",
        account: { userId: user.id },
        ...(accountId ? { accountId } : {}),
      },
      select: { dmMessage: true },
    }),
  ]);

  const countsByRule = new Map<
    string,
    { followPrompted: number; sent: number; failed: number }
  >();
  for (const row of jobGroups) {
    if (!row.ruleId) continue;
    const entry = countsByRule.get(row.ruleId) ?? {
      followPrompted: 0,
      sent: 0,
      failed: 0,
    };
    const count = row._count._all;
    if (row.status === "AWAITING_FOLLOW") entry.followPrompted += count;
    if (row.status === "SENT") entry.sent += count;
    if (row.status === "FAILED") entry.failed += count;
    countsByRule.set(row.ruleId, entry);
  }

  const rules: RuleFunnelStat[] = rulesRaw.map((rule) => {
    const jobCounts = countsByRule.get(rule.id) ?? {
      followPrompted: 0,
      sent: 0,
      failed: 0,
    };
    const clicks = rule.trackedLinks.reduce((sum, l) => sum + l.clicks, 0);
    return {
      ruleId: rule.id,
      name: rule.name,
      triggerType: rule.triggerType,
      isActive: rule.isActive,
      triggered: rule.triggerCount,
      followPrompted: jobCounts.followPrompted,
      sent: jobCounts.sent,
      failed: jobCounts.failed,
      clicks,
      ctrPercent: calcCtrPercent(clicks, rule.triggerCount),
    };
  });

  const dailyBuckets = new Map<string, number>();
  for (const key of dayKeys) {
    dailyBuckets.set(key, 0);
  }
  for (const evt of clickEvents) {
    const key = evt.createdAt.toISOString().slice(0, 10);
    if (dailyBuckets.has(key)) {
      dailyBuckets.set(key, (dailyBuckets.get(key) ?? 0) + 1);
    }
  }
  const dailyClicks: DailyClickPoint[] = dayKeys.map((date) => ({
    date,
    clicks: dailyBuckets.get(date) ?? 0,
  }));

  const totalsBase = rules.reduce(
    (acc, r) => {
      acc.triggered += r.triggered;
      acc.followPrompted += r.followPrompted;
      acc.sent += r.sent;
      acc.failed += r.failed;
      acc.clicks += r.clicks;
      return acc;
    },
    { triggered: 0, followPrompted: 0, sent: 0, failed: 0, clicks: 0 }
  );

  const conversions = aggregateConversions(conversionJobs);

  const response: AnalyticsResponse & { conversions: ConversionSummary } = {
    rules,
    dailyClicks,
    totals: {
      ...totalsBase,
      ctrPercent: calcCtrPercent(totalsBase.clicks, totalsBase.triggered),
    },
    conversions,
  };

  return NextResponse.json(response);
}
