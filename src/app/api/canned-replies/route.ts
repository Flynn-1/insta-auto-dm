import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";
import { requireOwnedAccount } from "@/lib/ownership";
import { validateSafeHttpsUrl } from "@/lib/contacts";
import {
  parseBasicPayload,
  serializeBasicPayload,
  type HealthAlertsSettings,
} from "@/lib/basicPayload";

export const dynamic = "force-dynamic";

const DEFAULT_HEALTH_ALERTS: HealthAlertsSettings = {
  enabled: false,
  emailEnabled: false,
  webhookUrl: "",
};

interface DemoAccountPrefs {
  cannedReplies?: string[];
  healthAlerts?: HealthAlertsSettings;
}

const DEMO_STORE_KEY = "__autodmCannedRepliesDemoStore";
function getDemoStore(): Map<string, DemoAccountPrefs> {
  const g = globalThis as unknown as Record<
    string,
    Map<string, DemoAccountPrefs> | undefined
  >;
  if (!g[DEMO_STORE_KEY]) {
    g[DEMO_STORE_KEY] = new Map();
  }
  return g[DEMO_STORE_KEY]!;
}

const putSchema = z.object({
  accountId: z.string().min(1),
  cannedReplies: z
    .array(z.string().trim().min(1).max(240))
    .max(15)
    .optional(),
  healthAlerts: z
    .object({
      enabled: z.boolean(),
      emailEnabled: z.boolean(),
      webhookUrl: z.string().trim().max(500).default(""),
      alertEmail: z.string().trim().max(254).optional().default(""),
    })
    .optional(),
});

const emailSchema = z.string().email().max(254);

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accountId = new URL(request.url).searchParams.get("accountId");
  if (!accountId) {
    return NextResponse.json(
      { error: "accountId is required" },
      { status: 400 }
    );
  }

  if (isDemoUser(user)) {
    const existing = getDemoStore().get(accountId);
    return NextResponse.json({
      accountId,
      cannedReplies: existing?.cannedReplies ?? null,
      healthAlerts: existing?.healthAlerts ?? DEFAULT_HEALTH_ALERTS,
    });
  }

  const owned = await requireOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const row = await prisma.accountBasicSettings.findUnique({
    where: { accountId },
    select: { conversationStarters: true },
  });
  const payload = parseBasicPayload(row?.conversationStarters);

  return NextResponse.json({
    accountId,
    cannedReplies: payload.cannedReplies ?? null,
    healthAlerts: payload.healthAlerts ?? DEFAULT_HEALTH_ALERTS,
  });
}

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request payload", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { accountId, cannedReplies, healthAlerts } = parsed.data;

  let validatedWebhookUrl = "";
  let validatedAlertEmail: string | undefined;
  if (healthAlerts) {
    if (healthAlerts.webhookUrl) {
      const check = validateSafeHttpsUrl(healthAlerts.webhookUrl);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      validatedWebhookUrl = check.url;
    }
    if (healthAlerts.alertEmail) {
      const mailCheck = emailSchema.safeParse(healthAlerts.alertEmail);
      if (!mailCheck.success) {
        return NextResponse.json(
          { error: "Enter a valid alert email address" },
          { status: 400 }
        );
      }
      validatedAlertEmail = mailCheck.data;
    }
    if (healthAlerts.enabled && healthAlerts.emailEnabled && !validatedAlertEmail) {
      return NextResponse.json(
        { error: "Enter an alert email address or disable email alerts" },
        { status: 400 }
      );
    }
  }

  if (isDemoUser(user)) {
    const store = getDemoStore();
    const prev = store.get(accountId) ?? {};
    const nextHealth: HealthAlertsSettings | undefined = healthAlerts
      ? {
          enabled: healthAlerts.enabled,
          emailEnabled: healthAlerts.emailEnabled,
          webhookUrl: validatedWebhookUrl,
          ...(validatedAlertEmail ? { alertEmail: validatedAlertEmail } : {}),
          ...(prev.healthAlerts?.lastTokenAlertAt
            ? { lastTokenAlertAt: prev.healthAlerts.lastTokenAlertAt }
            : {}),
          ...(prev.healthAlerts?.lastFailureAlertAt
            ? { lastFailureAlertAt: prev.healthAlerts.lastFailureAlertAt }
            : {}),
        }
      : prev.healthAlerts;

    const next: DemoAccountPrefs = {
      cannedReplies:
        cannedReplies !== undefined ? cannedReplies : prev.cannedReplies,
      healthAlerts: nextHealth,
    };
    store.set(accountId, next);

    return NextResponse.json({
      accountId,
      cannedReplies: next.cannedReplies ?? null,
      healthAlerts: next.healthAlerts ?? DEFAULT_HEALTH_ALERTS,
    });
  }

  const owned = await requireOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const existingRow = await prisma.accountBasicSettings.findUnique({
    where: { accountId },
    select: { conversationStarters: true },
  });
  const payload = parseBasicPayload(existingRow?.conversationStarters);

  const nextHealth: HealthAlertsSettings | undefined = healthAlerts
    ? {
        enabled: healthAlerts.enabled,
        emailEnabled: healthAlerts.emailEnabled,
        webhookUrl: validatedWebhookUrl,
        ...(validatedAlertEmail ? { alertEmail: validatedAlertEmail } : {}),
        ...(payload.healthAlerts?.lastTokenAlertAt
          ? { lastTokenAlertAt: payload.healthAlerts.lastTokenAlertAt }
          : {}),
        ...(payload.healthAlerts?.lastFailureAlertAt
          ? { lastFailureAlertAt: payload.healthAlerts.lastFailureAlertAt }
          : {}),
      }
    : payload.healthAlerts;

  const nextPayload = {
    ...payload,
    ...(cannedReplies !== undefined ? { cannedReplies } : {}),
    ...(nextHealth !== undefined ? { healthAlerts: nextHealth } : {}),
  };

  const serialized = serializeBasicPayload(nextPayload);
  await prisma.accountBasicSettings.upsert({
    where: { accountId },
    update: { conversationStarters: serialized },
    create: { accountId, conversationStarters: serialized },
  });

  return NextResponse.json({
    accountId,
    cannedReplies: nextPayload.cannedReplies ?? null,
    healthAlerts: nextPayload.healthAlerts ?? DEFAULT_HEALTH_ALERTS,
  });
}
