export type EmailTemplateStyle =
  | "creator-drop"
  | "editorial-newsletter"
  | "offer-hero"
  | "vip-booking";

export const EMAIL_TEMPLATE_STYLES = [
  "creator-drop",
  "editorial-newsletter",
  "offer-hero",
  "vip-booking",
] as const;

export interface EmailTemplatePreset {
  id: EmailTemplateStyle;
  name: string;
  badge: string;
  description: string;
  defaultBrandColor: string;
  defaultSubject: string;
  defaultHeaderTitle: string;
  defaultBody: string;
  defaultCtaLabel: string;
  defaultCtaUrl: string;
  defaultFooterText: string;
}

export interface SavedEmailTemplate {
  id: string;
  name: string;
  emailMode: "TEMPLATE" | "HTML";
  templateStyle: EmailTemplateStyle;
  brandColor: string;
  subject: string;
  headerTitle: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  footerText: string;
  htmlBody: string;
  createdAt: string;
}

export const EMAIL_TEMPLATE_PRESETS: EmailTemplatePreset[] = [
  {
    id: "creator-drop",
    name: "Creator Resource Drop",
    badge: "Minimal Card",
    description: "Clean white card, accent badge, and full-width download CTA.",
    defaultBrandColor: "#1D4ED8",
    defaultSubject: "Here's your free resource, {name}!",
    defaultHeaderTitle: "Your Resource Is Ready",
    defaultBody:
      "Hey {name},\n\nThanks for dropping a comment! Here's the exact link I promised so you can dive right in.\n\nReply directly to this email if you have any questions.",
    defaultCtaLabel: "Access Your Resource",
    defaultCtaUrl: "https://cylrc.com/guide",
    defaultFooterText: "Sent via cylrcDM Studio · Reply anytime if you need help.",
  },
  {
    id: "editorial-newsletter",
    name: "Editorial Newsletter",
    badge: "Editorial",
    description: "Magazine top rule, serif headline, and personal sign-off.",
    defaultBrandColor: "#161412",
    defaultSubject: "The creator playbook you requested",
    defaultHeaderTitle: "The Weekly Creator Dispatch",
    defaultBody:
      "Hi {name},\n\nI put together the full breakdown from my latest Reel so you can bookmark it and apply it step by step.\n\nInside, you'll find the exact templates, prompts, and checklists I use every week.",
    defaultCtaLabel: "Read the Full Issue",
    defaultCtaUrl: "https://cylrc.com/dispatch",
    defaultFooterText: "Warmly,\nSent from cylrcDM Studio",
  },
  {
    id: "offer-hero",
    name: "Flash Offer Hero",
    badge: "Bold Hero",
    description: "Full-width colored hero banner with highlighted offer box.",
    defaultBrandColor: "#B45309",
    defaultSubject: "Your private launch invite is open",
    defaultHeaderTitle: "48-Hour Creator Launch Offer",
    defaultBody:
      "Hey {name} — you're in!\n\nBecause you commented on the Reel, you unlocked early access plus 25% off before doors close this week.\n\nUse code CREATOR25 at checkout.",
    defaultCtaLabel: "Claim Early Access",
    defaultCtaUrl: "https://cylrc.com/offer",
    defaultFooterText: "Limited-time invite · Sent via cylrcDM Studio",
  },
  {
    id: "vip-booking",
    name: "VIP Booking",
    badge: "Dark VIP",
    description: "Refined dark header with status pill and calendar CTA.",
    defaultBrandColor: "#15803D",
    defaultSubject: "Next step: pick a time for your VIP session",
    defaultHeaderTitle: "Your VIP Consultation Invite",
    defaultBody:
      "Hi {name},\n\nThanks for reaching out on Instagram. I've reserved a few 1-on-1 slots this week so we can map out your strategy together.\n\nPick the time that works best for your timezone below.",
    defaultCtaLabel: "Book Your Calendar Slot",
    defaultCtaUrl: "https://cylrc.com/book",
    defaultFooterText: "VIP Concierge · Sent via cylrcDM Studio",
  },
];

export interface StudioLeadEmailConfig {
  collectLeadEnabled: boolean;
  collectEmail: boolean;
  collectName: boolean;
  namePrompt: string;
  emailPrompt: string;
  invalidEmailPrompt: string;
  collectPhone: boolean;
  phonePrompt: string;
  collectCustom: boolean;
  customFieldKey: string;
  customPrompt: string;
  sendEmailEnabled: boolean;
  emailMode: "TEMPLATE" | "HTML";
  templateStyle: EmailTemplateStyle;
  subject: string;
  headerTitle: string;
  brandColor: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  footerText: string;
  htmlBody: string;
  fallbackDmMessage: string;
}

const DEFAULT_PRESET = EMAIL_TEMPLATE_PRESETS[0];

export const DEFAULT_STUDIO_LEAD_EMAIL_CONFIG: StudioLeadEmailConfig = {
  collectLeadEnabled: false,
  collectEmail: true,
  collectName: false,
  namePrompt: "What's your first name so I can personalize this for you?",
  emailPrompt: "Drop your best email below and I'll send it straight to your inbox!",
  invalidEmailPrompt:
    "That doesn't look like a valid email address. Reply with your email (e.g. you@domain.com).",
  collectPhone: false,
  phonePrompt: "What's the best phone number to text you updates?",
  collectCustom: false,
  customFieldKey: "goal",
  customPrompt: "What's your #1 goal right now?",
  sendEmailEnabled: false,
  emailMode: "TEMPLATE",
  templateStyle: DEFAULT_PRESET.id,
  subject: DEFAULT_PRESET.defaultSubject,
  headerTitle: DEFAULT_PRESET.defaultHeaderTitle,
  brandColor: DEFAULT_PRESET.defaultBrandColor,
  body: DEFAULT_PRESET.defaultBody,
  ctaLabel: DEFAULT_PRESET.defaultCtaLabel,
  ctaUrl: DEFAULT_PRESET.defaultCtaUrl,
  footerText: DEFAULT_PRESET.defaultFooterText,
  htmlBody: "",
  fallbackDmMessage:
    "I tried sending your email but couldn't deliver it — here's your link directly instead!",
};

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeBrandColor(
  color?: string | null,
  fallback = "#1D4ED8"
): string {
  const trimmed = color?.trim() || "";
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

export function sanitizeHttpsUrl(raw?: string | null): string | null {
  const trimmed = raw?.trim() || "";
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function getContrastingTextColor(hex: string): "#ffffff" | "#0f0f0f" {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const linear = [r, g, b].map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  return luminance > 0.42 ? "#0f0f0f" : "#ffffff";
}

function formatParagraphs(
  body: string,
  style: string,
  emptyFallback = ""
): string {
  const parts = (body || "")
    .trim()
    .split(/\r?\n\r?\n+/)
    .filter((p) => p.trim().length > 0);
  if (parts.length === 0) {
    return emptyFallback
      ? `<p style="${style}">${escapeHtml(emptyFallback)}</p>`
      : "";
  }
  return parts
    .map(
      (p, idx) =>
        `<p style="${style}${idx === parts.length - 1 ? "margin-bottom:0;" : ""}">${escapeHtml(
          p.trim()
        ).replace(/\r?\n/g, "<br />")}</p>`
    )
    .join("");
}

export interface RenderEmailTemplateOptions {
  templateStyle?: EmailTemplateStyle | null;
  headerTitle?: string | null;
  brandColor?: string | null;
  subject: string;
  body: string;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  footerText?: string | null;
  preview?: boolean;
}

function getSafeAccentTextOnLight(hex: string): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const linear = [r, g, b].map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  return luminance > 0.5 ? "#262626" : hex;
}

const PREVIEW_SCROLLBAR_STYLE = `<style>html,body{scrollbar-width:thin;scrollbar-color:#d4d4d8 transparent;}body::-webkit-scrollbar{width:6px;height:6px;}body::-webkit-scrollbar-thumb{background:#d4d4d8;border-radius:999px;}body::-webkit-scrollbar-track{background:transparent;}</style>`;

function wrapEmailDocument(opts: {
  title: string;
  outerBg: string;
  cardBg: string;
  borderColor: string;
  borderRadius: number;
  maxWidth: number;
  preview: boolean;
  innerRows: string;
}): string {
  const fontStack =
    "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const headStyle = opts.preview ? `\n  ${PREVIEW_SCROLLBAR_STYLE}` : "";

  if (opts.preview) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${opts.title}</title>${headStyle}
</head>
<body style="margin:0;padding:0;background-color:${opts.cardBg};font-family:${fontStack};-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:${opts.cardBg};border-collapse:collapse;">
    ${opts.innerRows}
  </table>
</body>
</html>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${opts.title}</title>
</head>
<body style="margin:0;padding:0;background-color:${opts.outerBg};font-family:${fontStack};-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${opts.outerBg};padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:${opts.maxWidth}px;background-color:${opts.cardBg};border-radius:${opts.borderRadius}px;overflow:hidden;border:1px solid ${opts.borderColor};">
          ${opts.innerRows}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderEmailTemplateHtml(
  opts: RenderEmailTemplateOptions
): string {
  const style: EmailTemplateStyle =
    opts.templateStyle &&
    (EMAIL_TEMPLATE_STYLES as readonly string[]).includes(opts.templateStyle)
      ? opts.templateStyle
      : "creator-drop";

  const preset =
    EMAIL_TEMPLATE_PRESETS.find((p) => p.id === style) || DEFAULT_PRESET;
  const accent = sanitizeBrandColor(opts.brandColor, preset.defaultBrandColor);
  const accentText = getContrastingTextColor(accent);
  const accentOnLight = getSafeAccentTextOnLight(accent);
  const preview = Boolean(opts.preview);
  const fontStack =
    "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const monoStack =
    "ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace";
  const title = escapeHtml(
    opts.headerTitle?.trim() || opts.subject.trim() || "Message"
  );
  const safeSubject = escapeHtml(opts.subject.trim() || "Message");
  const safeCtaUrl = sanitizeHttpsUrl(opts.ctaUrl);
  const safeCtaLabel = opts.ctaLabel?.trim()
    ? escapeHtml(opts.ctaLabel.trim())
    : "";
  const safeFooter = opts.footerText?.trim()
    ? escapeHtml(opts.footerText.trim()).replace(/\r?\n/g, "<br />")
    : "Sent via cylrcDM Studio";

  if (style === "editorial-newsletter") {
    const paragraphs = formatParagraphs(
      opts.body,
      `margin:0 0 18px 0;font-family:${fontStack};font-size:15px;line-height:1.75;color:#292524;`
    );
    const ctaBlock =
      safeCtaUrl && safeCtaLabel
        ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 2px 0;">
            <tr>
              <td align="left" bgcolor="${accent}" style="border-radius:6px;">
                <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-family:${fontStack};font-size:14px;font-weight:600;letter-spacing:-0.005em;color:${accentText};text-decoration:none;border-radius:6px;">${safeCtaLabel} &rarr;</a>
              </td>
            </tr>
          </table>`
        : "";

    const innerRows = `<tr>
            <td height="3" bgcolor="${accent}" style="background-color:${accent};font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:30px 32px 22px 32px;background-color:#faf8f5;border-bottom:1px solid #e7e5e4;">
              <p style="margin:0 0 10px 0;font-family:${monoStack};font-size:10px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:${accentOnLight};">CREATOR DISPATCH</p>
              <h1 style="margin:0;font-family:Georgia,'Times New Roman',Times,serif;font-size:27px;line-height:1.22;font-weight:700;letter-spacing:-0.015em;color:#161412;">${title}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 30px 32px;background-color:#ffffff;">
              ${paragraphs}
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 22px 32px;border-top:1px solid #e7e5e4;background-color:#faf8f5;">
              <p style="margin:0;font-size:12px;line-height:1.6;color:#78716c;">${safeFooter}</p>
            </td>
          </tr>`;

    return wrapEmailDocument({
      title: safeSubject,
      outerBg: "#faf8f5",
      cardBg: "#ffffff",
      borderColor: "#e7e5e4",
      borderRadius: 8,
      maxWidth: 560,
      preview,
      innerRows,
    });
  }

  if (style === "offer-hero") {
    const paragraphs = formatParagraphs(
      opts.body,
      `margin:0 0 16px 0;font-family:${fontStack};font-size:15px;line-height:1.7;color:#27272a;`
    );
    const ctaBlock =
      safeCtaUrl && safeCtaLabel
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 4px 0;">
            <tr>
              <td align="center">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="center" bgcolor="${accent}" style="border-radius:8px;">
                      <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 32px;font-family:${fontStack};font-size:14px;font-weight:600;letter-spacing:-0.005em;color:${accentText};text-decoration:none;border-radius:8px;">${safeCtaLabel}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>`
        : "";

    const innerRows = `<tr>
            <td align="center" bgcolor="${accent}" style="padding:38px 32px 34px 32px;background-color:${accent};">
              <p style="margin:0 0 12px 0;font-family:${fontStack};font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${accentText};opacity:0.85;">EXCLUSIVE ACCESS</p>
              <h1 style="margin:0;font-family:${fontStack};font-size:28px;line-height:1.18;font-weight:800;letter-spacing:-0.03em;color:${accentText};">${title}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 30px 32px;background-color:#ffffff;">
              ${paragraphs}
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 32px 22px 32px;border-top:1px solid #f0f0f0;background-color:#fafafa;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#71717a;">${safeFooter}</p>
            </td>
          </tr>`;

    return wrapEmailDocument({
      title: safeSubject,
      outerBg: "#f5f5f5",
      cardBg: "#ffffff",
      borderColor: "#e5e5e5",
      borderRadius: 12,
      maxWidth: 560,
      preview,
      innerRows,
    });
  }

  if (style === "vip-booking") {
    const paragraphs = formatParagraphs(
      opts.body,
      `margin:0 0 16px 0;font-family:${fontStack};font-size:15px;line-height:1.7;color:#27272a;`
    );
    const ctaBlock =
      safeCtaUrl && safeCtaLabel
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 2px 0;">
            <tr>
              <td align="center" bgcolor="${accent}" style="border-radius:8px;">
                <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:block;padding:14px 24px;font-family:${fontStack};font-size:14px;font-weight:600;letter-spacing:-0.005em;color:${accentText};text-decoration:none;border-radius:8px;text-align:center;">${safeCtaLabel}</a>
              </td>
            </tr>
          </table>`
        : "";

    const innerRows = `<tr>
            <td bgcolor="#0f0f0f" style="padding:32px 32px 28px 32px;background-color:#0f0f0f;">
              <p style="margin:0 0 14px 0;font-family:${monoStack};font-size:10px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#d4d4d8;"><span style="color:${accent};font-size:10px;line-height:1;">&#9679;</span>&nbsp;&nbsp;PRIORITY INVITE</p>
              <h1 style="margin:0 0 18px 0;font-family:${fontStack};font-size:24px;line-height:1.24;font-weight:700;letter-spacing:-0.025em;color:#ffffff;">${title}</h1>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="32" height="2" bgcolor="${accent}" style="background-color:${accent};font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 32px 28px 32px;background-color:#ffffff;">
              ${paragraphs}
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 22px 32px;border-top:1px solid #ebebeb;background-color:#fafafa;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#71717a;">${safeFooter}</p>
            </td>
          </tr>`;

    return wrapEmailDocument({
      title: safeSubject,
      outerBg: "#f5f5f5",
      cardBg: "#ffffff",
      borderColor: "#e5e5e5",
      borderRadius: 12,
      maxWidth: 560,
      preview,
      innerRows,
    });
  }

  // Default: "creator-drop" (Creator Resource Drop)
  const paragraphs = formatParagraphs(
    opts.body,
    `margin:0 0 16px 0;font-family:${fontStack};font-size:15px;line-height:1.7;color:#3f3f46;`
  );
  const ctaBlock =
    safeCtaUrl && safeCtaLabel
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 2px 0;">
          <tr>
            <td align="left" bgcolor="${accent}" style="border-radius:8px;">
              <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-family:${fontStack};font-size:14px;font-weight:600;letter-spacing:-0.005em;color:${accentText};text-decoration:none;border-radius:8px;">${safeCtaLabel}</a>
            </td>
          </tr>
        </table>`
      : "";

  const innerRows = `<tr>
            <td height="3" bgcolor="${accent}" style="background-color:${accent};font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:32px 32px 28px 32px;background-color:#ffffff;">
              <p style="margin:0 0 12px 0;font-family:${fontStack};font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${accentOnLight};">RESOURCE DELIVERY</p>
              <h1 style="margin:0 0 20px 0;font-family:${fontStack};font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.025em;color:#0f0f0f;">${title}</h1>
              ${paragraphs}
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 22px 32px;border-top:1px solid #f0f0f0;background-color:#fafafa;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#71717a;">${safeFooter}</p>
            </td>
          </tr>`;

  return wrapEmailDocument({
    title: safeSubject,
    outerBg: "#f5f5f5",
    cardBg: "#ffffff",
    borderColor: "#e5e5e5",
    borderRadius: 12,
    maxWidth: 560,
    preview,
    innerRows,
  });
}

export function buildStarterCustomHtml(config?: Partial<StudioLeadEmailConfig>): string {
  return renderEmailTemplateHtml({
    templateStyle: config?.templateStyle || "creator-drop",
    headerTitle: config?.headerTitle || DEFAULT_PRESET.defaultHeaderTitle,
    brandColor: config?.brandColor || DEFAULT_PRESET.defaultBrandColor,
    subject: config?.subject || DEFAULT_PRESET.defaultSubject,
    body: config?.body || DEFAULT_PRESET.defaultBody,
    ctaLabel: config?.ctaLabel || DEFAULT_PRESET.defaultCtaLabel,
    ctaUrl: config?.ctaUrl || DEFAULT_PRESET.defaultCtaUrl,
    footerText: config?.footerText || DEFAULT_PRESET.defaultFooterText,
  });
}

export interface RawFlowStepLike {
  stepType: string;
  config?: Record<string, unknown> | null;
}

export function stepsToStudioLeadEmailConfig(
  steps: RawFlowStepLike[] | null | undefined
): StudioLeadEmailConfig {
  const next: StudioLeadEmailConfig = { ...DEFAULT_STUDIO_LEAD_EMAIL_CONFIG };
  if (!Array.isArray(steps) || steps.length === 0) return next;

  let hasAnyWaitForInput = false;
  let hasEmailInput = false;

  for (const step of steps) {
    const cfg =
      step.config && typeof step.config === "object" ? step.config : {};

    if (step.stepType === "WAIT_FOR_INPUT") {
      hasAnyWaitForInput = true;
      const field = typeof cfg.field === "string" ? cfg.field : "";
      const prompt = typeof cfg.prompt === "string" ? cfg.prompt : "";
      const invalidPrompt =
        typeof cfg.invalidPrompt === "string" ? cfg.invalidPrompt : "";

      if (field === "name") {
        next.collectName = true;
        if (prompt) next.namePrompt = prompt;
      } else if (field === "email") {
        hasEmailInput = true;
        if (prompt) next.emailPrompt = prompt;
        if (invalidPrompt) next.invalidEmailPrompt = invalidPrompt;
      } else if (field === "phone") {
        next.collectPhone = true;
        if (prompt) next.phonePrompt = prompt;
      } else if (field === "custom") {
        next.collectCustom = true;
        if (typeof cfg.customFieldKey === "string" && cfg.customFieldKey) {
          next.customFieldKey = cfg.customFieldKey;
        }
        if (prompt) next.customPrompt = prompt;
      }
    } else if (step.stepType === "SEND_EMAIL") {
      next.sendEmailEnabled = true;
      next.emailMode = cfg.emailMode === "HTML" ? "HTML" : "TEMPLATE";
      if (
        typeof cfg.templateStyle === "string" &&
        (EMAIL_TEMPLATE_STYLES as readonly string[]).includes(cfg.templateStyle)
      ) {
        next.templateStyle = cfg.templateStyle as EmailTemplateStyle;
      }
      if (typeof cfg.subject === "string" && cfg.subject) {
        next.subject = cfg.subject;
      }
      if (typeof cfg.headerTitle === "string") {
        next.headerTitle = cfg.headerTitle;
      }
      if (typeof cfg.brandColor === "string" && /^#[0-9a-fA-F]{6}$/.test(cfg.brandColor)) {
        next.brandColor = cfg.brandColor;
      }
      if (typeof cfg.body === "string") {
        next.body = cfg.body;
      }
      if (typeof cfg.ctaLabel === "string") {
        next.ctaLabel = cfg.ctaLabel;
      }
      if (typeof cfg.ctaUrl === "string") {
        next.ctaUrl = cfg.ctaUrl;
      }
      if (typeof cfg.footerText === "string") {
        next.footerText = cfg.footerText;
      }
      if (typeof cfg.htmlBody === "string") {
        next.htmlBody = cfg.htmlBody;
      }
      if (typeof cfg.fallbackDmMessage === "string") {
        next.fallbackDmMessage = cfg.fallbackDmMessage;
      }
    }
  }

  if (hasAnyWaitForInput) {
    next.collectLeadEnabled = true;
    next.collectEmail = hasEmailInput;
  }

  return next;
}

export interface StudioGeneratedStep {
  order: number;
  stepType: "WAIT_FOR_INPUT" | "SEND_EMAIL";
  config: Record<string, unknown>;
}

export function studioLeadEmailConfigToSteps(
  config: StudioLeadEmailConfig
): StudioGeneratedStep[] {
  const steps: StudioGeneratedStep[] = [];
  let order = 0;

  if (config.collectLeadEnabled) {
    if (config.collectName) {
      steps.push({
        order: order++,
        stepType: "WAIT_FOR_INPUT",
        config: {
          field: "name",
          prompt:
            config.namePrompt.trim() ||
            DEFAULT_STUDIO_LEAD_EMAIL_CONFIG.namePrompt,
        },
      });
    }

    if (config.collectEmail) {
      steps.push({
        order: order++,
        stepType: "WAIT_FOR_INPUT",
        config: {
          field: "email",
          prompt:
            config.emailPrompt.trim() ||
            DEFAULT_STUDIO_LEAD_EMAIL_CONFIG.emailPrompt,
          invalidPrompt:
            config.invalidEmailPrompt.trim() ||
            DEFAULT_STUDIO_LEAD_EMAIL_CONFIG.invalidEmailPrompt,
        },
      });
    }

    if (config.collectPhone) {
      steps.push({
        order: order++,
        stepType: "WAIT_FOR_INPUT",
        config: {
          field: "phone",
          prompt:
            config.phonePrompt.trim() ||
            DEFAULT_STUDIO_LEAD_EMAIL_CONFIG.phonePrompt,
        },
      });
    }

    if (config.collectCustom) {
      const cleanKey = config.customFieldKey
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 40);
      if (cleanKey) {
        steps.push({
          order: order++,
          stepType: "WAIT_FOR_INPUT",
          config: {
            field: "custom",
            customFieldKey: cleanKey,
            prompt:
              config.customPrompt.trim() ||
              DEFAULT_STUDIO_LEAD_EMAIL_CONFIG.customPrompt,
          },
        });
      }
    }
  }

  if (config.sendEmailEnabled) {
    const safeCtaUrl = sanitizeHttpsUrl(config.ctaUrl) || "";
    steps.push({
      order: order++,
      stepType: "SEND_EMAIL",
      config: {
        emailMode: config.emailMode,
        templateStyle: config.templateStyle,
        toField: "email",
        subject:
          config.subject.trim() || DEFAULT_STUDIO_LEAD_EMAIL_CONFIG.subject,
        body: config.body,
        htmlBody: config.emailMode === "HTML" ? config.htmlBody : null,
        headerTitle: config.headerTitle.trim() || null,
        brandColor: sanitizeBrandColor(config.brandColor),
        ctaLabel: config.ctaLabel.trim() || null,
        ctaUrl: safeCtaUrl,
        footerText: config.footerText.trim() || null,
        fallbackDmMessage: config.fallbackDmMessage.trim() || null,
      },
    });
  }

  return steps;
}
