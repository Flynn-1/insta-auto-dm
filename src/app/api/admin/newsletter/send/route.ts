import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/adminAuth";
import { getSystemSmtpConfig } from "@/lib/mailer";
import {
  CUSTOM_EMAIL_SLUG_REGEX,
  DEFAULT_SYSTEM_EMAIL_TEMPLATES,
  isBuiltInEmailSlug,
  renderSystemEmail,
} from "@/lib/systemEmails";
import type { EmailTemplateStyle } from "@/lib/emailTemplates";

export const dynamic = "force-dynamic";

const sendSchema = z.object({
  audience: z.enum(["all", "footer", "onboarding", "test"]).default("all"),
  testEmail: z.string().trim().toLowerCase().email().optional(),
  templateSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(CUSTOM_EMAIL_SLUG_REGEX)
    .default("marketing"),
  subject: z.string().trim().min(1).max(200).optional(),
  headerTitle: z.string().trim().min(1).max(140).optional(),
  body: z.string().min(1).max(10000).optional(),
  ctaLabel: z.string().max(80).optional(),
  ctaUrl: z.string().max(1000).optional(),
});

export async function POST(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const raw = await request.json().catch(() => ({}));
  const parsed = sendSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid broadcast payload." },
      { status: 400 }
    );
  }

  const smtp = getSystemSmtpConfig();
  if (!smtp.host || !smtp.user || !smtp.pass) {
    return NextResponse.json(
      { error: "SMTP env vars are not configured on this server." },
      { status: 400 }
    );
  }

  const { audience, testEmail, templateSlug, subject, headerTitle, body, ctaLabel, ctaUrl } =
    parsed.data;

  let recipients: Array<{ email: string; name: string }> = [];
  if (audience === "test") {
    recipients = [{ email: testEmail || admin.email, name: admin.name || "Admin" }];
  } else {
    const subs = await prisma.newsletterSubscriber.findMany({
      where: {
        status: "subscribed",
        ...(audience === "footer"
          ? { source: "footer" }
          : audience === "onboarding"
            ? { source: "onboarding" }
            : {}),
      },
      select: { email: true, name: true },
      take: 500,
    });
    recipients = subs.map((s) => ({ email: s.email, name: s.name || "there" }));
  }

  if (recipients.length === 0) {
    return NextResponse.json(
      { error: "No subscribed recipients matched this audience." },
      { status: 400 }
    );
  }

  const customRow = await prisma.systemEmailTemplate
    .findUnique({ where: { slug: templateSlug } })
    .catch(() => null);
  const baseDef = isBuiltInEmailSlug(templateSlug)
    ? DEFAULT_SYSTEM_EMAIL_TEMPLATES[templateSlug]
    : DEFAULT_SYSTEM_EMAIL_TEMPLATES.marketing;
  if (!customRow && !isBuiltInEmailSlug(templateSlug)) {
    return NextResponse.json(
      { error: "Selected custom template was not found." },
      { status: 404 }
    );
  }
  const merged = {
    slug: templateSlug,
    name: customRow?.name ?? baseDef.name,
    subject: subject ?? customRow?.subject ?? baseDef.subject,
    templateStyle: (customRow?.templateStyle ??
      baseDef.templateStyle) as EmailTemplateStyle,
    brandColor: customRow?.brandColor ?? baseDef.brandColor,
    headerTitle: headerTitle ?? customRow?.headerTitle ?? baseDef.headerTitle,
    body: body ?? customRow?.body ?? baseDef.body,
    ctaLabel: ctaLabel ?? customRow?.ctaLabel ?? baseDef.ctaLabel,
    ctaUrl: ctaUrl ?? customRow?.ctaUrl ?? baseDef.ctaUrl,
    footerText: customRow?.footerText ?? baseDef.footerText,
    htmlBody: customRow?.htmlBody ?? "",
    useRawHtml: Boolean(!body && customRow?.useRawHtml),
  };

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: { user: smtp.user, pass: smtp.pass },
    connectionTimeout: 10_000,
  });

  let sent = 0;
  let failed = 0;
  const year = String(new Date().getFullYear());

  for (const r of recipients) {
    try {
      const rendered = renderSystemEmail(merged, {
        name: r.name,
        email: r.email,
        url: merged.ctaUrl || "https://cylrc.in",
        year,
      });
      await transporter.sendMail({
        from: smtp.from,
        to: r.email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
      });
      sent += 1;
    } catch (err) {
      failed += 1;
      console.warn(`[newsletter-send] failed for ${r.email}:`, err);
    }
  }

  return NextResponse.json({
    ok: true,
    sent,
    failed,
    total: recipients.length,
    message: `Sent ${sent} email${sent === 1 ? "" : "s"}${failed > 0 ? ` (${failed} failed)` : ""}.`,
  });
}
