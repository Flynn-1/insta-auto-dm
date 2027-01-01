import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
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

        const safeName = escapeHtml(user.name || "there");
        await transporter.sendMail({
          from,
          to: user.email,
          subject: "Reset your cylrcDM Studio password",
          text: `Hi ${user.name || "there"},\n\nUse the link below to reset your cylrcDM Studio password. This link expires in 15 minutes and can only be used once.\n\n${resetUrl}\n\nIf you didn't request this, you can safely ignore this email.`,
          html: `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;color:#0f0f0f;background:#ffffff;border:1px solid #e5e5e5;border-radius:16px;">
            <h2 style="margin:0 0 12px;font-size:20px;">Reset your password</h2>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#444444;">Hi ${safeName}, click the button below to choose a new password for your cylrcDM Studio account. This link expires in <strong>15 minutes</strong> and can only be used once.</p>
            <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:12px 22px;background:#0f0f0f;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:600;font-size:14px;">Reset Password</a>
            <p style="margin:20px 0 0;font-size:12px;color:#737373;">If you did not request a password reset, you can safely ignore this email.</p>
          </div>`,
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
