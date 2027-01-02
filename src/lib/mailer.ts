import nodemailer from "nodemailer";
import { prisma } from "./prisma";
import {
  DEFAULT_SYSTEM_EMAIL_TEMPLATES,
  renderSystemEmail,
  type SystemEmailSlug,
} from "./systemEmails";
import type { EmailTemplateStyle } from "./emailTemplates";

function cleanEnv(raw: string | undefined): string {
  return (raw || "").trim().replace(/^["']|["']$/g, "");
}

export function getSystemSmtpConfig() {
  const host = cleanEnv(process.env.SMTP_HOST);
  const user = cleanEnv(process.env.SMTP_USER);
  const pass = (process.env.SMTP_PASS || "").replace(/^["']|["']$/g, "");
  const port = Number(cleanEnv(process.env.SMTP_PORT) || 587);
  const secure = cleanEnv(process.env.SMTP_SECURE) === "true" || port === 465;
  const from = cleanEnv(process.env.SMTP_FROM) || (user ? `cylrcDM Studio <${user}>` : "");
  return { host, user, pass, port, secure, from };
}

export async function sendSystemTemplateEmail(
  slug: SystemEmailSlug,
  toEmail: string,
  vars: Record<string, string>
): Promise<boolean> {
  const smtp = getSystemSmtpConfig();
  if (!smtp.host || !smtp.user || !smtp.pass) {
    console.warn(`[mailer] SMTP env vars missing; skipped "${slug}" email.`);
    return false;
  }

  let customRow: {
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
      where: { slug },
    });
  } catch {
    // Fallback to built-in defaults if table isn't migrated yet.
  }

  const def = DEFAULT_SYSTEM_EMAIL_TEMPLATES[slug];
  const rendered = renderSystemEmail(
    customRow
      ? {
          slug,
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
      year: String(new Date().getFullYear()),
      ...vars,
      email: toEmail,
    }
  );

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: { user: smtp.user, pass: smtp.pass },
    connectionTimeout: 10_000,
  });

  await transporter.sendMail({
    from: smtp.from,
    to: toEmail,
    subject: rendered.subject,
    text: rendered.text,
    html: rendered.html,
  });

  return true;
}
