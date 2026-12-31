import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { encryptToken } from "@/lib/crypto";
import { isBlockedHostname } from "@/lib/contacts";
import { requireOwnedAccount } from "@/lib/ownership";
import {
  ALLOWED_SMTP_PORTS,
  maskPasswordHint,
  safeGetStoredSmtpConfig,
  SMTP_PROVIDER_PRESETS,
  stripSecretFromSmtpConfig,
} from "@/lib/smtp";
import {
  demoClearSmtpPassword,
  demoGetSmtpConfig,
  demoUpdateSmtpConfig,
  isDemoUser,
} from "@/lib/demoStore";

export const dynamic = "force-dynamic";

const providerEnum = z.enum([
  "GMAIL",
  "HOSTINGER",
  "BREVO",
  "RESEND",
  "MAILGUN",
  "CUSTOM",
]);

const optionalEmailSchema = z
  .string()
  .trim()
  .max(254)
  .refine(
    (v) => !v || z.string().email().safeParse(v).success,
    "Must be a valid email address"
  );

const updateSchema = z.object({
  accountId: z.string().min(1),
  enabled: z.boolean().default(false),
  provider: providerEnum.default("CUSTOM"),
  host: z.string().trim().max(255).default(""),
  port: z
    .number()
    .int()
    .refine(
      (p) => (ALLOWED_SMTP_PORTS as readonly number[]).includes(p),
      "Port must be 465, 587, or 2525"
    )
    .default(465),
  secure: z.boolean().default(true),
  username: z.string().trim().max(255).default(""),
  password: z.string().max(400).optional(),
  fromName: z.string().trim().max(120).default(""),
  fromEmail: optionalEmailSchema.default(""),
  replyTo: optionalEmailSchema.nullable().optional(),
  dailySendCap: z.number().int().min(1).max(10000).default(200),
});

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
    return NextResponse.json({
      config: demoGetSmtpConfig(accountId),
      presets: SMTP_PROVIDER_PRESETS,
    });
  }

  const owned = await requireOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const stored = await safeGetStoredSmtpConfig(accountId);
  return NextResponse.json({
    config: stripSecretFromSmtpConfig(stored, accountId),
    presets: SMTP_PROVIDER_PRESETS,
  });
}

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.host && isBlockedHostname(data.host)) {
    return NextResponse.json(
      { error: "Private, loopback, or internal SMTP hostnames are blocked" },
      { status: 400 }
    );
  }

  const rawPassword = data.password?.trim() || "";
  const hint = rawPassword ? maskPasswordHint(rawPassword) : undefined;
  const replyTo = data.replyTo?.trim() || null;
  const effectiveSecure = data.port === 465;

  if (isDemoUser(user)) {
    const updated = demoUpdateSmtpConfig(data.accountId, {
      enabled: data.enabled,
      provider: data.provider,
      host: data.host,
      port: data.port,
      secure: effectiveSecure,
      username: data.username,
      fromName: data.fromName,
      fromEmail: data.fromEmail,
      replyTo,
      dailySendCap: data.dailySendCap,
      ...(rawPassword ? { rawPassword, passwordHint: hint } : {}),
    });
    return NextResponse.json({ config: updated });
  }

  const owned = await requireOwnedAccount(data.accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const existing = await safeGetStoredSmtpConfig(data.accountId);
  const canReuseSavedPassword =
    Boolean(existing?.passwordEnc) &&
    data.host.toLowerCase() === (existing?.host || "").trim().toLowerCase() &&
    data.username === (existing?.username || "").trim();
  const nextPasswordEnc = rawPassword
    ? encryptToken(rawPassword)
    : canReuseSavedPassword
      ? existing!.passwordEnc
      : null;
  const nextHint = rawPassword
    ? hint!
    : canReuseSavedPassword
      ? existing!.passwordHint
      : null;

  if (data.enabled) {
    if (!data.host || !data.username || !data.fromEmail || !nextPasswordEnc) {
      return NextResponse.json(
        {
          error:
            "Host, username, From Email, and password are required before enabling SMTP.",
        },
        { status: 400 }
      );
    }
  }

  try {
    const saved = await prisma.smtpConfig.upsert({
      where: { accountId: data.accountId },
      update: {
        enabled: data.enabled,
        provider: data.provider,
        host: data.host,
        port: data.port,
        secure: effectiveSecure,
        username: data.username,
        passwordEnc: nextPasswordEnc,
        passwordHint: nextHint,
        fromName: data.fromName,
        fromEmail: data.fromEmail,
        replyTo,
        dailySendCap: data.dailySendCap,
      },
      create: {
        accountId: data.accountId,
        enabled: data.enabled,
        provider: data.provider,
        host: data.host,
        port: data.port,
        secure: effectiveSecure,
        username: data.username,
        passwordEnc: nextPasswordEnc,
        passwordHint: nextHint,
        fromName: data.fromName,
        fromEmail: data.fromEmail,
        replyTo,
        dailySendCap: data.dailySendCap,
      },
    });

    return NextResponse.json({
      config: {
        accountId: saved.accountId,
        enabled: saved.enabled,
        provider: saved.provider,
        host: saved.host,
        port: saved.port,
        secure: saved.secure,
        username: saved.username,
        hasPassword: Boolean(saved.passwordEnc),
        passwordHint: saved.passwordHint,
        fromName: saved.fromName,
        fromEmail: saved.fromEmail,
        replyTo: saved.replyTo,
        dailySendCap: saved.dailySendCap,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        error: msg.includes("does not exist")
          ? "Database table SmtpConfig is not migrated yet. Run `npx prisma db push`."
          : "Failed to save SMTP configuration.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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
    return NextResponse.json({ config: demoClearSmtpPassword(accountId) });
  }

  const owned = await requireOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  try {
    await prisma.smtpConfig.updateMany({
      where: { accountId },
      data: {
        enabled: false,
        passwordEnc: null,
        passwordHint: null,
      },
    });
  } catch {
    // Ignore if table not migrated yet
  }

  const stored = await safeGetStoredSmtpConfig(accountId);
  return NextResponse.json({
    config: stripSecretFromSmtpConfig(stored, accountId),
  });
}
