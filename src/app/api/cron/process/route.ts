import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { executeDmJob } from "@/lib/automation";
import {
  parseBasicPayload,
  serializeBasicPayload,
  type HealthAlertsSettings,
} from "@/lib/basicPayload";
import { resolveAndValidateHost, validateSafeHttpsUrl } from "@/lib/contacts";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { processDueFlowExecutions } from "@/lib/flows";
import { refreshLongLivedToken } from "@/lib/instagram";
import { sendByokSmtpEmail } from "@/lib/smtp";

export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest): boolean {
  const secret = (process.env.CRON_K1 || process.env.CRON_SECRET || "")
    .trim()
    .replace(/^["']|["']$/g, "");
  if (!secret) return process.env.NODE_ENV !== "production";
  const headerToken = request.headers.get("x-cron-secret")?.trim();
  const authHeader = request.headers.get("authorization");
  let token = "";
  if (headerToken) token = headerToken;
  else if (authHeader?.startsWith("Bearer ")) token = authHeader.slice(7).trim();
  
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

  // 4. Phase E: Account health checks (token expiry < 5d, failure rate > 20% in 1h with >= 5 attempts)
  let healthAlertsSent = 0;
  try {
    healthAlertsSent = await runAccountHealthAlerts(now);
  } catch (err) {
    console.error("Health alerts error:", err);
  }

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
    healthAlertsSent,
    timestamp: new Date().toISOString(),
  };
}

const ALERT_COOLDOWN_MS = 24 * 3600_000;
const TOKEN_ALERT_THRESHOLD_MS = 5 * 24 * 3600_000;

function isAlertCooldownElapsed(lastAlertIso: string | undefined, nowMs: number): boolean {
  if (!lastAlertIso) return true;
  const ts = new Date(lastAlertIso).getTime();
  if (Number.isNaN(ts)) return true;
  return nowMs - ts >= ALERT_COOLDOWN_MS;
}

async function deliverHealthAlert(params: {
  accountId: string;
  username: string;
  alerts: HealthAlertsSettings;
  event: "account.token_expiring" | "account.high_failure_rate";
  title: string;
  message: string;
  meta: Record<string, unknown>;
}): Promise<boolean> {
  const { accountId, username, alerts, event, title, message, meta } = params;
  let delivered = false;

  if (alerts.emailEnabled && alerts.alertEmail) {
    try {
      const emailRes = await sendByokSmtpEmail({
        accountId,
        to: alerts.alertEmail,
        emailMode: "TEMPLATE",
        subject: `[cylrcDM Alert] ${title} (@${username})`,
        headerTitle: title,
        brandColor: "#B91C1C",
        body: `${message}\n\nAccount: @${username}\nEvent: ${event}\nTime: ${new Date().toISOString()}`,
        footerText: "Automated health alert from cylrcDM Studio",
      });
      if (emailRes.ok) delivered = true;
      else console.error(`Health alert email failed for @${username}:`, emailRes.error);
    } catch (err) {
      console.error(`Health alert email error for @${username}:`, err);
    }
  }

  if (alerts.webhookUrl) {
    try {
      const urlCheck = validateSafeHttpsUrl(alerts.webhookUrl);
      if (urlCheck.ok) {
        const parsed = new URL(urlCheck.url);
        const hostCheck = await resolveAndValidateHost(parsed.hostname);
        if (hostCheck.ok) {
          const res = await fetch(urlCheck.url, {
            method: "POST",
            redirect: "manual",
            headers: {
              "Content-Type": "application/json",
              "User-Agent": "cylrcDM-Studio-HealthAlert/1.0",
            },
            body: JSON.stringify({
              event,
              title,
              text: `${title} (@${username}): ${message}`,
              content: `${title} (@${username}): ${message}`,
              account: { id: accountId, username },
              ...meta,
              timestamp: new Date().toISOString(),
            }),
            signal: AbortSignal.timeout(5000),
          });
          if (res.ok) delivered = true;
          else console.error(`Health alert webhook returned ${res.status} for @${username}`);
        } else {
          console.error(`Health alert webhook blocked for @${username}:`, hostCheck.error);
        }
      } else {
        console.error(`Health alert webhook URL rejected for @${username}:`, urlCheck.error);
      }
    } catch (err) {
      console.error(`Health alert webhook error for @${username}:`, err);
    }
  }

  return delivered;
}

async function runAccountHealthAlerts(now: Date): Promise<number> {
  const nowMs = now.getTime();
  const oneHourAgo = new Date(nowMs - 3600_000);

  const accounts = await prisma.instagramAccount.findMany({
    where: {
      isActive: true,
      NOT: { igUserId: { startsWith: "demo_" } },
    },
    select: {
      id: true,
      username: true,
      platform: true,
      tokenExpiresAt: true,
    },
  });
  if (accounts.length === 0) return 0;

  const settingsRows = await prisma.accountBasicSettings.findMany({
    where: { accountId: { in: accounts.map((a) => a.id) } },
    select: { accountId: true, conversationStarters: true },
  });
  const settingsByAccount = new Map(
    settingsRows.map((r) => [r.accountId, r.conversationStarters])
  );

  let sentCount = 0;

  for (const acc of accounts) {
    const raw = settingsByAccount.get(acc.id);
    if (!raw) continue;
    const payload = parseBasicPayload(raw);
    const alerts = payload.healthAlerts;
    if (!alerts?.enabled) continue;
    if ((!alerts.emailEnabled || !alerts.alertEmail) && !alerts.webhookUrl) {
      continue;
    }

    const nextHealth: HealthAlertsSettings = { ...alerts };
    let dirty = false;

    // Check token expiry < 5 days away (skip Facebook Page tokens)
    if (
      acc.platform !== "FACEBOOK" &&
      acc.tokenExpiresAt &&
      acc.tokenExpiresAt.getTime() - nowMs < TOKEN_ALERT_THRESHOLD_MS &&
      isAlertCooldownElapsed(alerts.lastTokenAlertAt, nowMs)
    ) {
      const daysLeft = Math.max(
        0,
        Math.ceil((acc.tokenExpiresAt.getTime() - nowMs) / 86_400_000)
      );
      const ok = await deliverHealthAlert({
        accountId: acc.id,
        username: acc.username,
        alerts,
        event: "account.token_expiring",
        title: "Token expiring soon",
        message: `Access token for @${acc.username} expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}. Reconnect or refresh permissions in Settings to avoid paused automations.`,
        meta: { daysLeft, tokenExpiresAt: acc.tokenExpiresAt.toISOString() },
      });
      if (ok) {
        nextHealth.lastTokenAlertAt = now.toISOString();
        dirty = true;
        sentCount++;
      }
    }

    // Check last-hour DM failure rate > 20% with >= 5 attempts
    if (isAlertCooldownElapsed(alerts.lastFailureAlertAt, nowMs)) {
      const [recentSent, recentFailed] = await Promise.all([
        prisma.dmJob.count({
          where: {
            accountId: acc.id,
            status: "SENT",
            updatedAt: { gte: oneHourAgo },
          },
        }),
        prisma.dmJob.count({
          where: {
            accountId: acc.id,
            status: "FAILED",
            updatedAt: { gte: oneHourAgo },
          },
        }),
      ]);
      const totalAttempts = recentSent + recentFailed;
      if (totalAttempts >= 5 && recentFailed / totalAttempts > 0.2) {
        const failurePercent = Math.round((recentFailed / totalAttempts) * 100);
        const ok = await deliverHealthAlert({
          accountId: acc.id,
          username: acc.username,
          alerts,
          event: "account.high_failure_rate",
          title: "High DM failure rate",
          message: `${recentFailed} of ${totalAttempts} DM attempts failed in the past hour (${failurePercent}% failure rate). Check Activity Logs and Meta permissions.`,
          meta: {
            recentSent,
            recentFailed,
            totalAttempts,
            failurePercent,
          },
        });
        if (ok) {
          nextHealth.lastFailureAlertAt = now.toISOString();
          dirty = true;
          sentCount++;
        }
      }
    }

    if (dirty) {
      await prisma.accountBasicSettings.upsert({
        where: { accountId: acc.id },
        update: {
          conversationStarters: serializeBasicPayload({
            ...payload,
            healthAlerts: nextHealth,
          }),
        },
        create: {
          accountId: acc.id,
          conversationStarters: serializeBasicPayload({
            ...payload,
            healthAlerts: nextHealth,
          }),
        },
      });
    }
  }

  return sentCount;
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
