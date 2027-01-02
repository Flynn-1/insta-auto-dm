import {
  renderEmailTemplateHtml,
  type EmailTemplateStyle,
} from "./emailTemplates";

export const SYSTEM_EMAIL_SLUGS = [
  "verify-email",
  "reset-password",
  "welcome",
  "newsletter-welcome",
  "marketing",
] as const;

export type SystemEmailSlug = (typeof SYSTEM_EMAIL_SLUGS)[number];

export const CUSTOM_EMAIL_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,60}$/;

export function isBuiltInEmailSlug(slug: string): slug is SystemEmailSlug {
  return (SYSTEM_EMAIL_SLUGS as readonly string[]).includes(slug);
}

export interface SystemEmailTemplateDto {
  slug: string;
  name: string;
  subject: string;
  templateStyle: EmailTemplateStyle;
  brandColor: string;
  headerTitle: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  footerText: string;
  htmlBody: string;
  useRawHtml: boolean;
  isCustom?: boolean;
  updatedAt?: string | null;
}

export const SYSTEM_EMAIL_SAMPLE_VARS: Record<string, string> = {
  name: "Alex",
  email: "alex@example.com",
  code: "482910",
  url: "https://dm.cylrc.in/reset-password?token=sample-preview",
  year: String(new Date().getFullYear()),
};

export const DEFAULT_SYSTEM_EMAIL_TEMPLATES: Record<
  SystemEmailSlug,
  SystemEmailTemplateDto
> = {
  "verify-email": {
    slug: "verify-email",
    name: "Verification / OTP",
    subject: "Your cylrcDM verification code: {{code}}",
    templateStyle: "editorial-newsletter",
    brandColor: "#0f0f0f",
    headerTitle: "Verify your email",
    body: "Hi {{name}},\n\nEnter this one-time code to verify your cylrcDM account:\n\n{{code}}\n\nThis code expires in 10 minutes. If you didn't request it, you can safely ignore this email.",
    ctaLabel: "Open cylrcDM",
    ctaUrl: "https://dm.cylrc.in/login",
    footerText: "Sent by cylrcDM Studio · Do not share your code with anyone.",
    htmlBody: "",
    useRawHtml: false,
  },
  "reset-password": {
    slug: "reset-password",
    name: "Password Reset",
    subject: "Reset your cylrcDM Studio password",
    templateStyle: "editorial-newsletter",
    brandColor: "#0f0f0f",
    headerTitle: "Reset your password",
    body: "Hi {{name}},\n\nClick the button below to choose a new password for your cylrcDM Studio account. This link expires in 15 minutes and can only be used once.\n\nIf you did not request a password reset, you can safely ignore this email.",
    ctaLabel: "Reset Password",
    ctaUrl: "{{url}}",
    footerText: "Sent by cylrcDM Studio · Security Notification",
    htmlBody: "",
    useRawHtml: false,
  },
  welcome: {
    slug: "welcome",
    name: "Onboarding Welcome",
    subject: "Welcome to cylrcDM Studio, {{name}}!",
    templateStyle: "creator-drop",
    brandColor: "#1D4ED8",
    headerTitle: "Welcome to cylrcDM",
    body: "Hi {{name}},\n\nYou're in! Connect your Instagram or Facebook Page, pick one of 29 ready-made templates, and launch your first auto-DM in under 60 seconds.",
    ctaLabel: "Open Studio",
    ctaUrl: "https://dm.cylrc.in/dashboard",
    footerText: "Sent by cylrcDM Studio · Built for creators",
    htmlBody: "",
    useRawHtml: false,
  },
  "newsletter-welcome": {
    slug: "newsletter-welcome",
    name: "Newsletter Welcome",
    subject: "You're in — Weekly Instagram Growth Playbooks",
    templateStyle: "editorial-newsletter",
    brandColor: "#0f0f0f",
    headerTitle: "Welcome to the playbook",
    body: "Hi {{name}},\n\nThanks for subscribing to cylrcDM's weekly Instagram growth playbooks.\n\nEvery week we share practical Reel-to-DM workflows, comment-trigger templates, and real creator experiments — straight to your inbox with zero fluff.",
    ctaLabel: "Try cylrcDM Free",
    ctaUrl: "https://cylrc.in",
    footerText: "Sent by cylrcDM Studio · You subscribed at cylrc.in",
    htmlBody: "",
    useRawHtml: false,
  },
  marketing: {
    slug: "marketing",
    name: "Marketing / Announcement",
    subject: "New in cylrcDM: faster automations & AI Co-Pilot",
    templateStyle: "offer-hero",
    brandColor: "#1D4ED8",
    headerTitle: "What's new in cylrcDM",
    body: "Hi {{name}},\n\nWe just shipped new upgrades to help you turn Reel comments and Story replies into DMs even faster — all 100% free with unlimited contacts.\n\nJump into your dashboard to try it out today.",
    ctaLabel: "See What's New",
    ctaUrl: "https://dm.cylrc.in/dashboard",
    footerText: "Sent by cylrcDM Studio · You're receiving this as a cylrcDM user.",
    htmlBody: "",
    useRawHtml: false,
  },
};

function interpolateRaw(input: string, vars: Record<string, string>): string {
  return input.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? vars[key] : match
  );
}

export function renderSystemEmail(
  template: SystemEmailTemplateDto,
  vars: Record<string, string>,
  opts?: { preview?: boolean }
): { subject: string; html: string; text: string } {
  const subject = interpolateRaw(template.subject, vars);
  const headerTitle = interpolateRaw(template.headerTitle, vars);
  const body = interpolateRaw(template.body, vars);
  const ctaLabel = template.ctaLabel ? interpolateRaw(template.ctaLabel, vars) : "";
  const ctaUrl = template.ctaUrl ? interpolateRaw(template.ctaUrl, vars) : "";
  const footerText = template.footerText
    ? interpolateRaw(template.footerText, vars)
    : "";

  const text = [
    headerTitle,
    "",
    body,
    ctaLabel && ctaUrl ? `\n${ctaLabel}: ${ctaUrl}` : "",
    footerText ? `\n${footerText}` : "",
  ]
    .filter((line) => line !== undefined)
    .join("\n")
    .trim();

  if (template.useRawHtml && template.htmlBody.trim()) {
    return {
      subject,
      html: interpolateRaw(template.htmlBody, vars),
      text,
    };
  }

  const html = renderEmailTemplateHtml({
    templateStyle: template.templateStyle,
    brandColor: template.brandColor,
    headerTitle,
    subject,
    body,
    ctaLabel,
    ctaUrl,
    footerText,
    preview: opts?.preview,
  });

  return { subject, html, text };
}
