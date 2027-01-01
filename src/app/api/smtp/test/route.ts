import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { decryptToken } from "@/lib/crypto";
import { requireOwnedAccount } from "@/lib/ownership";
import {
  ALLOWED_SMTP_PORTS,
  safeGetStoredSmtpConfig,
  verifyAndSendTestEmail,
} from "@/lib/smtp";
import { demoGetStoredSmtpConfig, isDemoUser } from "@/lib/demoStore";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const testSchema = z.object({
  accountId: z.string().min(1),
  toEmail: z.string().trim().email().max(254),
  host: z.string().trim().max(255).optional(),
  port: z
    .number()
    .int()
    .refine(
      (p) => (ALLOWED_SMTP_PORTS as readonly number[]).includes(p),
      "Port must be 465, 587, or 2525"
    )
    .optional(),
  username: z.string().trim().max(255).optional(),
  password: z.string().max(400).optional(),
  fromName: z.string().trim().max(120).optional(),
  fromEmail: z.string().trim().max(254).optional(),
  replyTo: z.string().trim().max(254).nullable().optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const userRl = checkRateLimit(`smtp-test:user:${user.id}`, 10, 10 * 60_000);
  if (!userRl.allowed) {
    return rateLimitResponse(userRl.retryAfterSec);
  }
  const ipRl = checkRateLimit(`smtp-test:ip:${ip}`, 20, 10 * 60_000);
  if (!ipRl.allowed) {
    return rateLimitResponse(ipRl.retryAfterSec);
  }

  const body = await request.json().catch(() => ({}));
  const parsed = testSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const demo = isDemoUser(user);

  if (!demo) {
    const owned = await requireOwnedAccount(d.accountId, user.id);
    if (!owned) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }
  }

  const stored = demo
    ? demoGetStoredSmtpConfig(d.accountId)
    : await safeGetStoredSmtpConfig(d.accountId);

  const host = d.host?.trim() || stored?.host || "";
  const port = d.port ?? stored?.port ?? 465;
  const username = d.username?.trim() || stored?.username || "";
  const fromName = d.fromName?.trim() ?? stored?.fromName ?? "cylrcDM Studio";
  const fromEmail = d.fromEmail?.trim() || stored?.fromEmail || username;
  const replyTo = d.replyTo !== undefined ? d.replyTo : stored?.replyTo ?? null;

  const hostMatchesSaved =
    host.toLowerCase() === (stored?.host || "").trim().toLowerCase();
  const userMatchesSaved = username === (stored?.username || "").trim();

  let password = d.password?.trim() || "";
  if (!password && stored?.passwordEnc && hostMatchesSaved && userMatchesSaved) {
    try {
      password = decryptToken(stored.passwordEnc);
    } catch {
      password = "";
    }
  }

  if (!password && demo) {
    return NextResponse.json({
      ok: true,
      demoSimulated: true,
      messageId: `demo-test-${Date.now()}`,
      message: `Simulated test email to ${d.toEmail} (Demo Mode). Enter real SMTP credentials to test live delivery.`,
    });
  }

  if (!host || !username || !password || !fromEmail) {
    return NextResponse.json(
      {
        error:
          "Host, username, password, and From Email are required to send a test email.",
      },
      { status: 400 }
    );
  }

  const result = await verifyAndSendTestEmail({
    host,
    port,
    username,
    password,
    fromName,
    fromEmail,
    replyTo,
    toEmail: d.toEmail,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error || "SMTP connection test failed" },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    demoSimulated: false,
    messageId: result.messageId,
    message: `Test email sent to ${d.toEmail}`,
  });
}
