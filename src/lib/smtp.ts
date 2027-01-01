import nodemailer from "nodemailer";
import { z } from "zod";
import { prisma } from "./prisma";
import { decryptToken } from "./crypto";
import { resolveAndValidateHost } from "./contacts";
import {
  escapeHtml,
  renderEmailTemplateHtml,
  type EmailTemplateStyle,
} from "./emailTemplates";
import type {
  SmtpConfigItem,
  SmtpProviderPreset,
} from "@/components/workspace/types";

export const ALLOWED_SMTP_PORTS = [465, 587, 2525] as const;

export const SMTP_PROVIDER_PRESETS: Record<
  SmtpProviderPreset,
  { label: string; host: string; port: number; secure: boolean; note: string }
> = {
  GMAIL: {
    label: "Gmail",
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    note: "Use a 16-character Google App Password (2-Step Verification must be enabled).",
  },
  HOSTINGER: {
    label: "Hostinger",
    host: "smtp.hostinger.com",
    port: 465,
    secure: true,
    note: "Use your Hostinger custom domain email address and mailbox password.",
  },
  BREVO: {
    label: "Brevo",
    host: "smtp-relay.brevo.com",
    port: 587,
    secure: false,
    note: "Use your Brevo SMTP login and SMTP key from Transactional → Settings.",
  },
  RESEND: {
    label: "Resend",
    host: "smtp.resend.com",
    port: 465,
    secure: true,
    note: "Set username to 'resend' and password to your Resend API key (re_...).",
  },
  MAILGUN: {
    label: "Mailgun",
    host: "smtp.mailgun.org",
    port: 587,
    secure: false,
    note: "Use your Mailgun domain SMTP username (postmaster@yourdomain.com) and password.",
  },
  CUSTOM: {
    label: "Custom SMTP",
    host: "",
    port: 465,
    secure: true,
    note: "Allowed ports: 465 (SMTPS), 587 (STARTTLS), or 2525 (Alt TLS).",
  },
};

const emailSchema = z.string().trim().email().max(254);

function stripHeaderLineBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function maskPasswordHint(rawPassword: string): string {
  const trimmed = rawPassword.trim();
  if (trimmed.length <= 6) return "••••••••";
  return `••••••${trimmed.slice(-2)}`;
}

export function buildDefaultSmtpConfigItem(accountId: string): SmtpConfigItem {
  return {
    accountId,
    enabled: false,
    provider: "CUSTOM",
    host: "",
    port: 465,
    secure: true,
    username: "",
    hasPassword: false,
    passwordHint: null,
    fromName: "",
    fromEmail: "",
    replyTo: null,
    dailySendCap: 200,
  };
}

export { escapeHtml };

export function interpolateVariables(
  template: string,
  variables: Record<string, string | null | undefined>,
  htmlEscapeValues: boolean
): string {
  if (!template) return "";
  const lookup = new Map<string, string>();
  for (const [k, v] of Object.entries(variables)) {
    lookup.set(k.toLowerCase(), v === null || v === undefined ? "" : String(v));
  }
  return template.replace(/\{([a-zA-Z0-9_-]+)\}/g, (match, key: string) => {
    const lower = key.toLowerCase();
    if (!lookup.has(lower)) return match;
    const val = lookup.get(lower) ?? "";
    return htmlEscapeValues ? escapeHtml(val) : val;
  });
}

export function renderBrandedEmailHtml(opts: {
  templateStyle?: EmailTemplateStyle | null;
  headerTitle?: string | null;
  brandColor?: string | null;
  subject: string;
  body: string;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  footerText?: string | null;
}): string {
  return renderEmailTemplateHtml(opts);
}

export function stripHtmlToText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6]|table)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: string }).code;
  if (code === "P2021" || code === "P2022") return true;
  const msg = String((err as { message?: string }).message || "");
  return (
    msg.includes("does not exist") ||
    msg.includes("SmtpConfig") ||
    msg.includes("Table")
  );
}

export interface StoredSmtpConfig extends SmtpConfigItem {
  passwordEnc: string | null;
}

export async function safeGetStoredSmtpConfig(
  accountId: string
): Promise<StoredSmtpConfig | null> {
  try {
    const row = await prisma.smtpConfig.findUnique({
      where: { accountId },
    });
    if (!row) return null;
    return {
      accountId: row.accountId,
      enabled: row.enabled,
      provider: (row.provider as SmtpProviderPreset) || "CUSTOM",
      host: row.host || "",
      port: row.port || 465,
      secure: row.secure ?? row.port === 465,
      username: row.username || "",
      hasPassword: Boolean(row.passwordEnc),
      passwordHint: row.passwordHint || null,
      passwordEnc: row.passwordEnc || null,
      fromName: row.fromName || "",
      fromEmail: row.fromEmail || "",
      replyTo: row.replyTo || null,
      dailySendCap: row.dailySendCap ?? 200,
    };
  } catch (err) {
    if (isMissingTableError(err)) return null;
    console.warn("SMTP config read warning:", err);
    return null;
  }
}

export function stripSecretFromSmtpConfig(
  cfg: StoredSmtpConfig | null,
  accountId: string
): SmtpConfigItem {
  if (!cfg) return buildDefaultSmtpConfigItem(accountId);
  const { passwordEnc, ...rest } = cfg;
  return {
    ...rest,
    hasPassword: Boolean(passwordEnc),
  };
}

function buildFromHeader(fromName: string, fromEmail: string): string {
  const cleanEmail = stripHeaderLineBreaks(fromEmail);
  const cleanName = stripHeaderLineBreaks(fromName).replace(/["\\]/g, "");
  return cleanName ? `"${cleanName}" <${cleanEmail}>` : cleanEmail;
}

function createHardenedTransport(opts: {
  host: string;
  port: number;
  username: string;
  password: string;
}) {
  return nodemailer.createTransport({
    host: opts.host.trim(),
    port: opts.port,
    secure: opts.port === 465,
    requireTLS: opts.port === 587,
    auth: {
      user: opts.username.trim(),
      pass: opts.password,
    },
    connectionTimeout: 10000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
    logger: false,
    debug: false,
  });
}

function formatSafeSmtpError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "SMTP delivery failed";
  return raw.slice(0, 240);
}

export interface SendByokEmailParams {
  accountId: string;
  to: string;
  subject: string;
  emailMode: "TEMPLATE" | "HTML";
  templateStyle?: EmailTemplateStyle | null;
  body?: string;
  htmlBody?: string | null;
  headerTitle?: string | null;
  brandColor?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  footerText?: string | null;
  variables?: Record<string, string | null | undefined>;
  isSimulated?: boolean;
}

export async function sendByokSmtpEmail(
  params: SendByokEmailParams
): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const parsedTo = emailSchema.safeParse(params.to);
  if (!parsedTo.success) {
    return { ok: false, error: "Invalid recipient email address" };
  }

  if (params.isSimulated) {
    return { ok: true, messageId: `sim-${Date.now()}` };
  }

  const cfg = await safeGetStoredSmtpConfig(params.accountId);
  if (!cfg || !cfg.enabled || !cfg.host.trim() || !cfg.passwordEnc) {
    return {
      ok: false,
      error: "SMTP is not enabled or configured for this account",
    };
  }

  if (!(ALLOWED_SMTP_PORTS as readonly number[]).includes(cfg.port)) {
    return {
      ok: false,
      error: "SMTP port is not allowed (must be 465, 587, or 2525)",
    };
  }

  const parsedFrom = emailSchema.safeParse(cfg.fromEmail || cfg.username);
  if (!parsedFrom.success) {
    return { ok: false, error: "Invalid SMTP sender email address" };
  }

  const hostCheck = await resolveAndValidateHost(cfg.host);
  if (!hostCheck.ok) {
    return { ok: false, error: hostCheck.error };
  }

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const sentLast24h = await prisma.dmJob.count({
    where: {
      accountId: params.accountId,
      triggerType: "EMAIL_SENT",
      status: "SENT",
      createdAt: { gte: since24h },
    },
  });
  if (sentLast24h >= cfg.dailySendCap) {
    return {
      ok: false,
      error: `Daily SMTP send cap (${cfg.dailySendCap}/24h) reached`,
    };
  }

  let password: string;
  try {
    password = decryptToken(cfg.passwordEnc);
  } catch {
    return { ok: false, error: "Stored SMTP credentials could not be decrypted" };
  }

  const vars = params.variables || {};
  const finalSubject = stripHeaderLineBreaks(
    interpolateVariables(params.subject, vars, false)
  );
  if (!finalSubject) {
    return { ok: false, error: "Email subject is empty" };
  }

  let html: string;
  if (params.emailMode === "HTML" && params.htmlBody?.trim()) {
    html = interpolateVariables(params.htmlBody, vars, true);
  } else {
    html = renderBrandedEmailHtml({
      templateStyle: params.templateStyle,
      headerTitle: params.headerTitle
        ? interpolateVariables(params.headerTitle, vars, false)
        : null,
      brandColor: params.brandColor,
      subject: finalSubject,
      body: interpolateVariables(params.body || "", vars, false),
      ctaLabel: params.ctaLabel
        ? interpolateVariables(params.ctaLabel, vars, false)
        : null,
      ctaUrl: params.ctaUrl
        ? interpolateVariables(params.ctaUrl, vars, false)
        : null,
      footerText: params.footerText
        ? interpolateVariables(params.footerText, vars, false)
        : null,
    });
  }
  const text = stripHtmlToText(html);

  const parsedReplyTo = cfg.replyTo?.trim()
    ? emailSchema.safeParse(cfg.replyTo.trim())
    : null;

  const transporter = createHardenedTransport({
    host: cfg.host,
    port: cfg.port,
    username: cfg.username,
    password,
  });

  try {
    const info = await transporter.sendMail({
      from: buildFromHeader(cfg.fromName, parsedFrom.data),
      to: parsedTo.data,
      ...(parsedReplyTo?.success ? { replyTo: parsedReplyTo.data } : {}),
      subject: finalSubject,
      html,
      text,
    });
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    return { ok: false, error: formatSafeSmtpError(err) };
  } finally {
    transporter.close();
  }
}

export async function verifyAndSendTestEmail(opts: {
  host: string;
  port: number;
  username: string;
  password: string;
  fromName?: string;
  fromEmail: string;
  replyTo?: string | null;
  toEmail: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const parsedTo = emailSchema.safeParse(opts.toEmail);
  if (!parsedTo.success) {
    return { ok: false, error: "Enter a valid recipient test email address" };
  }
  const parsedFrom = emailSchema.safeParse(opts.fromEmail || opts.username);
  if (!parsedFrom.success) {
    return { ok: false, error: "Enter a valid From Email address" };
  }
  if (!(ALLOWED_SMTP_PORTS as readonly number[]).includes(opts.port)) {
    return {
      ok: false,
      error: "SMTP port must be 465, 587, or 2525",
    };
  }
  if (!opts.host.trim() || !opts.username.trim() || !opts.password) {
    return {
      ok: false,
      error: "Host, username, and password are required to test SMTP",
    };
  }

  const hostCheck = await resolveAndValidateHost(opts.host);
  if (!hostCheck.ok) {
    return { ok: false, error: hostCheck.error };
  }

  const parsedReplyTo = opts.replyTo?.trim()
    ? emailSchema.safeParse(opts.replyTo.trim())
    : null;

  const subject = "cylrcDM Studio — SMTP Connection Verified";
  const html = renderBrandedEmailHtml({
    headerTitle: "SMTP Connection Verified",
    brandColor: "#1D4ED8",
    subject,
    body: `Your BYOK SMTP server (${opts.host.trim()}:${opts.port}) is connected and ready to deliver automated lead magnet emails from cylrcDM Studio.\n\nFor best inbox placement, ensure SPF, DKIM, and DMARC records are configured on your sending domain.`,
    footerText: "Test email sent from cylrcDM Studio Settings → Email (SMTP)",
  });
  const text = stripHtmlToText(html);

  const transporter = createHardenedTransport({
    host: opts.host,
    port: opts.port,
    username: opts.username,
    password: opts.password,
  });

  try {
    await transporter.verify();
    const info = await transporter.sendMail({
      from: buildFromHeader(opts.fromName || "cylrcDM Studio", parsedFrom.data),
      to: parsedTo.data,
      ...(parsedReplyTo?.success ? { replyTo: parsedReplyTo.data } : {}),
      subject,
      html,
      text,
    });
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    return { ok: false, error: formatSafeSmtpError(err) };
  } finally {
    transporter.close();
  }
}
