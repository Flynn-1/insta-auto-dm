import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import { requireAdminUser } from "@/lib/adminAuth";
import {
  EMAIL_TEMPLATE_STYLES,
  sanitizeBrandColor,
} from "@/lib/emailTemplates";
import {
  CUSTOM_EMAIL_SLUG_REGEX,
  renderSystemEmail,
  SYSTEM_EMAIL_SAMPLE_VARS,
} from "@/lib/systemEmails";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const testSendSchema = z.object({
  toEmail: z.string().trim().email().max(254),
  slug: z.string().trim().toLowerCase().regex(CUSTOM_EMAIL_SLUG_REGEX),
  name: z.string().trim().min(1).max(80),
  subject: z.string().trim().min(1).max(200),
  templateStyle: z.enum(EMAIL_TEMPLATE_STYLES).default("editorial-newsletter"),
  brandColor: z.string().max(20).default("#0f0f0f"),
  headerTitle: z.string().trim().min(1).max(140),
  body: z.string().min(1).max(10000),
  ctaLabel: z.string().max(80).default(""),
  ctaUrl: z.string().max(1000).default(""),
  footerText: z.string().max(300).default(""),
  htmlBody: z.string().max(50000).default(""),
  useRawHtml: z.boolean().default(false),
});

export async function POST(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const userRl = checkRateLimit(`admin-email-test:user:${admin.id}`, 10, 10 * 60_000);
  if (!userRl.allowed) return rateLimitResponse(userRl.retryAfterSec);
  const ipRl = checkRateLimit(`admin-email-test:ip:${ip}`, 20, 10 * 60_000);
  if (!ipRl.allowed) return rateLimitResponse(ipRl.retryAfterSec);

  const body = await request.json().catch(() => ({}));
  const parsed = testSendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid recipient email and template details." },
      { status: 400 }
    );
  }

  const host = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS;
  if (!host || !smtpUser || !smtpPass) {
    return NextResponse.json(
      { error: "Server SMTP settings are not configured yet." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const rendered = renderSystemEmail(
    {
      ...d,
      brandColor: sanitizeBrandColor(d.brandColor, "#0f0f0f"),
    },
    {
      ...SYSTEM_EMAIL_SAMPLE_VARS,
      email: d.toEmail,
    }
  );

  try {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === "true" || port === 465;
    const from =
      process.env.SMTP_FROM?.trim() || `cylrcDM Studio <${smtpUser}>`;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user: smtpUser, pass: smtpPass },
      connectionTimeout: 10_000,
    });

    await transporter.sendMail({
      from,
      to: d.toEmail,
      subject: `[Test] ${rendered.subject}`,
      text: rendered.text,
      html: rendered.html,
    });

    return NextResponse.json({
      ok: true,
      message: `Test email sent to ${d.toEmail}.`,
    });
  } catch (err) {
    console.error("Admin test email failed:", err);
    return NextResponse.json(
      { error: "Failed to send test email. Check server SMTP credentials." },
      { status: 500 }
    );
  }
}
