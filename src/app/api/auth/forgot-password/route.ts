import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_SYSTEM_EMAIL_TEMPLATES,
  renderSystemEmail,
} from "@/lib/systemEmails";
import type { EmailTemplateStyle } from "@/lib/emailTemplates";
import { createPasswordResetToken } from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

const forgotSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

const NEUTRAL_MESSAGE =
  "If an account exists for that email, we've sent a password reset link. It expires in 15 minutes.";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`forgot:ip:${ip}`, 3, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return rateLimitResponse(ipLimit.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Enter a valid email address" },
      { status: 400 }
    );
  }

  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid email address" },
      { status: 400 }
    );
  }

  const { email } = parsed.data;
  const pairLimit = checkRateLimit(
    `forgot:${ip}:${email}`,
    3,
    15 * 60 * 1000
  );
  if (!pairLimit.allowed) {
    return rateLimitResponse(pairLimit.retryAfterSec);
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, passwordHash: true },
    });

    if (user) {
      const token = createPasswordResetToken(user);
      const baseUrl = (
        process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
      ).replace(/\/+$/, "");
      const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;

      const host = process.env.SMTP_HOST?.trim();
      const smtpUser = process.env.SMTP_USER?.trim();
      const smtpPass = process.env.SMTP_PASS;
      if (host && smtpUser && smtpPass) {
        const port = Number(process.env.SMTP_PORT || 587);
        const secure =
          process.env.SMTP_SECURE === "true" || port === 465;
        const from =
          process.env.SMTP_FROM?.trim() || `cylrcDM Studio <${smtpUser}>`;

        const transporter = nodemailer.createTransport({
          host,
          port,
          secure,
          auth: { user: smtpUser, pass: smtpPass },
          connectionTimeout: 10_000,
        });

        let customRow: {
          slug: string;
          name: string;
          subject: string;
          templateStyle: string;
          brandColor: string;
          headerTitle: string;
          body: string;
          ctaLabel: string;
          ctaUrl: string;
          footerText: string;
          htmlBody: string | null;
          useRawHtml: boolean;
        } | null = null;
        try {
          customRow = await prisma.systemEmailTemplate.findUnique({
            where: { slug: "reset-password" },
          });
        } catch {
          // Fallback to built-in template if table not pushed yet.
        }

        const def = DEFAULT_SYSTEM_EMAIL_TEMPLATES["reset-password"];
        const rendered = renderSystemEmail(
          customRow
            ? {
                slug: "reset-password",
                name: customRow.name,
                subject: customRow.subject,
                templateStyle: customRow.templateStyle as EmailTemplateStyle,
                brandColor: customRow.brandColor,
                headerTitle: customRow.headerTitle,
                body: customRow.body,
                ctaLabel: customRow.ctaLabel,
                ctaUrl: customRow.ctaUrl,
                footerText: customRow.footerText,
                htmlBody: customRow.htmlBody || "",
                useRawHtml: customRow.useRawHtml,
              }
            : def,
          {
            name: user.name || "there",
            email: user.email,
            url: resetUrl,
            year: String(new Date().getFullYear()),
          }
        );

        await transporter.sendMail({
          from,
          to: user.email,
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
        });
      } else {
        console.warn(
          "Password reset requested, but server SMTP_HOST/SMTP_USER/SMTP_PASS env vars are not configured."
        );
      }
    }
  } catch (err) {
    console.error("Forgot password error:", err);
  }

  // Always return the same neutral response to prevent email enumeration.
  return NextResponse.json({ ok: true, message: NEUTRAL_MESSAGE });
}
