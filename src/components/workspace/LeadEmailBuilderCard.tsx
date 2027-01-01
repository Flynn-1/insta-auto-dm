"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookmarkPlus,
  Check,
  Code2,
  Loader2,
  Mail,
  Monitor,
  Palette,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import JellySwitch from "@/components/ui/JellySwitch";
import JellyTabs from "@/components/ui/JellyTabs";
import {
  buildStarterCustomHtml,
  EMAIL_TEMPLATE_PRESETS,
  escapeHtml,
  renderEmailTemplateHtml,
  sanitizeBrandColor,
  sanitizeHttpsUrl,
  type EmailTemplatePreset,
  type EmailTemplateStyle,
  type SavedEmailTemplate,
  type StudioLeadEmailConfig,
} from "@/lib/emailTemplates";

export interface LeadEmailBuilderCardProps {
  value: StudioLeadEmailConfig;
  onChange: (next: StudioLeadEmailConfig) => void;
  accountId?: string;
  accountUsername?: string;
}

const BRAND_COLOR_PRESETS = [
  { label: "Creator Cobalt", hex: "#1D4ED8" },
  { label: "Espresso Ink", hex: "#161412" },
  { label: "Forest Mint", hex: "#15803D" },
  { label: "Amber Launch", hex: "#B45309" },
  { label: "Berry Rose", hex: "#BE123C" },
  { label: "Royal Violet", hex: "#6D28D9" },
] as const;

function previewInterpolate(
  input: string,
  vars: Record<string, string>,
  htmlEscape: boolean
): string {
  if (!input) return "";
  return input.replace(/\{([a-zA-Z0-9_-]+)\}/g, (match, key: string) => {
    const val = vars[key.toLowerCase()];
    if (val === undefined) return match;
    return htmlEscape ? escapeHtml(val) : val;
  });
}

export function TemplateMiniWireframe({
  style,
  color,
}: {
  style: EmailTemplateStyle;
  color: string;
}) {
  if (style === "editorial-newsletter") {
    return (
      <div
        aria-hidden="true"
        className="flex h-[76px] w-full flex-col overflow-hidden rounded-lg border border-black/[0.08] bg-white"
      >
        <div className="h-[3px] w-full shrink-0" style={{ backgroundColor: color }} />
        <div className="shrink-0 space-y-1 border-b border-[#e7e5e4] bg-[#faf8f5] px-2.5 py-2">
          <div className="h-1 w-8 rounded-full opacity-70" style={{ backgroundColor: color }} />
          <div className="h-2 w-4/5 rounded-sm bg-[#161412]/85" />
        </div>
        <div className="flex flex-1 flex-col justify-between bg-white px-2.5 py-2">
          <div className="space-y-1">
            <div className="h-1 w-full rounded-full bg-[#161412]/15" />
            <div className="h-1 w-2/3 rounded-full bg-[#161412]/10" />
          </div>
          <div className="h-2.5 w-11 rounded-[3px]" style={{ backgroundColor: color }} />
        </div>
      </div>
    );
  }

  if (style === "offer-hero") {
    return (
      <div
        aria-hidden="true"
        className="flex h-[76px] w-full flex-col overflow-hidden rounded-lg border border-black/[0.08] bg-white"
      >
        <div
          className="flex h-[32px] shrink-0 flex-col items-center justify-center gap-1 px-2"
          style={{ backgroundColor: color }}
        >
          <div className="h-1 w-7 rounded-full bg-white/70" />
          <div className="h-1.5 w-16 rounded-full bg-white" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-between bg-white px-3 py-2.5">
          <div className="w-full space-y-1">
            <div className="mx-auto h-1 w-4/5 rounded-full bg-[#161412]/15" />
            <div className="mx-auto h-1 w-3/5 rounded-full bg-[#161412]/10" />
          </div>
          <div className="h-2.5 w-12 rounded-[3px]" style={{ backgroundColor: color }} />
        </div>
      </div>
    );
  }

  if (style === "vip-booking") {
    return (
      <div
        aria-hidden="true"
        className="flex h-[76px] w-full flex-col overflow-hidden rounded-lg border border-black/[0.08] bg-white"
      >
        <div className="flex h-[34px] shrink-0 flex-col justify-center gap-1 bg-[#0f0f0f] px-2.5">
          <div className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
            <div className="h-1 w-8 rounded-full bg-white/60" />
          </div>
          <div className="h-1.5 w-3/4 rounded-full bg-white/95" />
          <div className="h-[2px] w-4 rounded-full" style={{ backgroundColor: color }} />
        </div>
        <div className="flex flex-1 flex-col justify-between bg-white px-2.5 py-2">
          <div className="space-y-1">
            <div className="h-1 w-full rounded-full bg-[#161412]/15" />
            <div className="h-1 w-3/4 rounded-full bg-[#161412]/10" />
          </div>
          <div className="h-2.5 w-full rounded-[3px]" style={{ backgroundColor: color }} />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-[76px] w-full flex-col overflow-hidden rounded-lg border border-black/[0.08] bg-white"
    >
      <div className="h-[3px] w-full shrink-0" style={{ backgroundColor: color }} />
      <div className="flex flex-1 flex-col justify-between px-2.5 py-2.5">
        <div className="space-y-1.5">
          <div className="h-1 w-9 rounded-full opacity-80" style={{ backgroundColor: color }} />
          <div className="h-2 w-3/4 rounded-sm bg-[#0f0f0f]/85" />
          <div className="space-y-1 pt-0.5">
            <div className="h-1 w-full rounded-full bg-[#0f0f0f]/15" />
            <div className="h-1 w-4/5 rounded-full bg-[#0f0f0f]/10" />
          </div>
        </div>
        <div className="h-2.5 w-12 rounded-[3px]" style={{ backgroundColor: color }} />
      </div>
    </div>
  );
}

export default function LeadEmailBuilderCard({
  value,
  onChange,
  accountId,
  accountUsername,
}: LeadEmailBuilderCardProps) {
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [savedTemplates, setSavedTemplates] = useState<SavedEmailTemplate[]>([]);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateNameDraft, setTemplateNameDraft] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const htmlRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!accountId) {
      setSavedTemplates([]);
      return;
    }
    const controller = new AbortController();
    fetch(`/api/email-templates?accountId=${encodeURIComponent(accountId)}`, {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.templates)) {
          setSavedTemplates(data.templates);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [accountId]);

  const showTempNotice = (msg: string) => {
    setTemplateNotice(msg);
    window.setTimeout(() => {
      setTemplateNotice((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const handleSaveTemplate = async () => {
    const cleanName = templateNameDraft.trim();
    if (!cleanName || !accountId) return;
    setSavingTemplate(true);
    try {
      const res = await fetch("/api/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          name: cleanName,
          emailMode: value.emailMode,
          templateStyle: value.templateStyle,
          brandColor: value.brandColor,
          subject: value.subject,
          headerTitle: value.headerTitle,
          body: value.body,
          ctaLabel: value.ctaLabel,
          ctaUrl: value.ctaUrl,
          footerText: value.footerText,
          htmlBody: value.emailMode === "HTML" ? value.htmlBody : "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showTempNotice(
          typeof data?.error === "string"
            ? data.error
            : "Could not save template."
        );
        return;
      }
      if (Array.isArray(data?.templates)) {
        setSavedTemplates(data.templates);
      }
      setTemplateNameDraft("");
      setShowSaveTemplate(false);
      showTempNotice(`Saved "${cleanName}" to My Templates.`);
    } catch {
      showTempNotice("Network error while saving template.");
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!accountId) return;
    try {
      const res = await fetch(
        `/api/email-templates?accountId=${encodeURIComponent(accountId)}&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data?.templates)) {
        setSavedTemplates(data.templates);
        showTempNotice("Removed saved template.");
      }
    } catch {
      showTempNotice("Could not remove template.");
    }
  };

  const applySavedTemplate = (tpl: SavedEmailTemplate) => {
    patch({
      emailMode: tpl.emailMode,
      templateStyle: tpl.templateStyle,
      brandColor: tpl.brandColor,
      subject: tpl.subject,
      headerTitle: tpl.headerTitle,
      body: tpl.body,
      ctaLabel: tpl.ctaLabel,
      ctaUrl: tpl.ctaUrl,
      footerText: tpl.footerText,
      htmlBody: tpl.htmlBody,
    });
    showTempNotice(`Applied "${tpl.name}".`);
  };

  const patch = (partial: Partial<StudioLeadEmailConfig>) => {
    onChange({ ...value, ...partial });
  };

  const applyTemplatePreset = (
    preset: EmailTemplatePreset,
    replaceCopy: boolean
  ) => {
    const isUsingAnyPresetBody = EMAIL_TEMPLATE_PRESETS.some(
      (p) => p.defaultBody.trim() === value.body.trim()
    );
    const shouldReplaceCopy = replaceCopy || isUsingAnyPresetBody || !value.body.trim();

    if (shouldReplaceCopy) {
      patch({
        templateStyle: preset.id,
        brandColor: preset.defaultBrandColor,
        subject: preset.defaultSubject,
        headerTitle: preset.defaultHeaderTitle,
        body: preset.defaultBody,
        ctaLabel: preset.defaultCtaLabel,
        ctaUrl: value.ctaUrl.trim() || preset.defaultCtaUrl,
        footerText: preset.defaultFooterText,
      });
    } else {
      patch({
        templateStyle: preset.id,
        brandColor: preset.defaultBrandColor,
      });
    }
  };

  const insertVariable = (token: string, target: "body" | "html") => {
    const ref = target === "body" ? bodyRef.current : htmlRef.current;
    const current = target === "body" ? value.body : value.htmlBody;
    if (!ref) {
      patch(
        target === "body"
          ? { body: `${current}${current ? " " : ""}${token}` }
          : { htmlBody: `${current}${token}` }
      );
      return;
    }
    const start = ref.selectionStart ?? current.length;
    const end = ref.selectionEnd ?? current.length;
    const updated = current.slice(0, start) + token + current.slice(end);
    patch(target === "body" ? { body: updated } : { htmlBody: updated });
    requestAnimationFrame(() => {
      ref.focus();
      const pos = start + token.length;
      ref.setSelectionRange(pos, pos);
    });
  };

  const variableChips = useMemo(() => {
    const base = ["{username}", "{name}", "{email}", "{phone}"];
    const cleanKey = value.customFieldKey
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, "");
    if (value.collectLeadEnabled && value.collectCustom && cleanKey) {
      base.push(`{${cleanKey}}`);
    }
    return base;
  }, [value.collectLeadEnabled, value.collectCustom, value.customFieldKey]);

  const sampleVars = useMemo(() => {
    const cleanKey = value.customFieldKey
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .toLowerCase();
    const vars: Record<string, string> = {
      username: accountUsername?.replace(/^@/, "") || "alex.creator",
      name: "Alex",
      email: "alex@example.com",
      phone: "+1 (555) 014-8920",
    };
    if (cleanKey) vars[cleanKey] = "Grow to 50k followers";
    return vars;
  }, [accountUsername, value.customFieldKey]);

  const previewSubject = useMemo(
    () =>
      previewInterpolate(
        value.subject.trim() || "Your message from cylrcDM Studio",
        sampleVars,
        false
      ),
    [value.subject, sampleVars]
  );

  const previewHtml = useMemo(() => {
    if (value.emailMode === "HTML") {
      const rawHtml =
        value.htmlBody.trim() || buildStarterCustomHtml(value);
      const interpolated = previewInterpolate(rawHtml, sampleVars, true);
      if (/scrollbar-width/i.test(interpolated)) return interpolated;
      const scrollbarStyle = `<style>html,body{scrollbar-width:thin;scrollbar-color:#d4d4d8 transparent;}body::-webkit-scrollbar{width:6px;height:6px;}body::-webkit-scrollbar-thumb{background:#d4d4d8;border-radius:999px;}body::-webkit-scrollbar-track{background:transparent;}</style>`;
      return /<\/head>/i.test(interpolated)
        ? interpolated.replace(/<\/head>/i, `${scrollbarStyle}</head>`)
        : `${scrollbarStyle}${interpolated}`;
    }
    return renderEmailTemplateHtml({
      templateStyle: value.templateStyle,
      headerTitle: previewInterpolate(value.headerTitle, sampleVars, false),
      brandColor: value.brandColor,
      subject: previewSubject,
      body: previewInterpolate(value.body, sampleVars, false),
      ctaLabel: previewInterpolate(value.ctaLabel, sampleVars, false),
      ctaUrl: previewInterpolate(value.ctaUrl, sampleVars, false),
      footerText: previewInterpolate(value.footerText, sampleVars, false),
      preview: true,
    });
  }, [value, sampleVars, previewSubject]);

  const ctaUrlInvalid =
    value.ctaUrl.trim().length > 0 && !sanitizeHttpsUrl(value.ctaUrl);

  const activePreset =
    EMAIL_TEMPLATE_PRESETS.find((p) => p.id === value.templateStyle) ||
    EMAIL_TEMPLATE_PRESETS[0];

  const inputClass =
    "min-h-[44px] w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]";

  const textareaClass =
    "w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2.5 text-xs leading-relaxed text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]";

  return (
    <div className="space-y-3">
      {/* Section A: Collect Lead Details in DM */}
      <section
        aria-label="Collect lead details in DM"
        className="space-y-3 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3"
      >
        <JellySwitch
          size="sm"
          labelPosition="left"
          checked={value.collectLeadEnabled}
          onChange={(checked) => patch({ collectLeadEnabled: checked })}
          label={
            <span className="inline-flex items-center gap-1.5 text-[var(--lg-text-primary)]">
              <UserCheck
                className="h-3.5 w-3.5 shrink-0 text-[var(--lg-accent-text)]"
                aria-hidden="true"
              />
              <span>Collect lead details in DM</span>
            </span>
          }
        />

        {value.collectLeadEnabled && (
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                Fields to capture
              </p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "collectEmail", label: "Email" },
                    { key: "collectName", label: "Name" },
                    { key: "collectPhone", label: "Phone" },
                    { key: "collectCustom", label: "Custom Field" },
                  ] as const
                ).map((item) => {
                  const lockedForSmtp =
                    item.key === "collectEmail" && value.sendEmailEnabled;
                  const active = lockedForSmtp ? true : value[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      disabled={lockedForSmtp}
                      aria-pressed={active}
                      title={
                        lockedForSmtp
                          ? "Email is required while automated email (SMTP) is enabled"
                          : undefined
                      }
                      onClick={() => patch({ [item.key]: !active })}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                        active
                          ? "border-[#1D4ED8] bg-[#1D4ED8]/10 text-[var(--lg-text-primary)]"
                          : "border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                      } ${lockedForSmtp ? "cursor-not-allowed opacity-95" : ""}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          active
                            ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                            : "border-[var(--lg-glass-border)] bg-transparent"
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                      </span>
                      <span>{item.label}</span>
                      {lockedForSmtp && (
                        <span className="rounded bg-[#1D4ED8] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Required for SMTP
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {!value.collectEmail &&
                !value.collectName &&
                !value.collectPhone &&
                !value.collectCustom && (
                  <p className="text-[11px] font-medium text-[var(--lg-text-muted)]">
                    Select at least one field to capture in DM.
                  </p>
                )}
            </div>

            {value.collectName && (
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                  DM prompt for Name
                </label>
                <input
                  type="text"
                  maxLength={1000}
                  value={value.namePrompt}
                  onChange={(e) => patch({ namePrompt: e.target.value })}
                  placeholder="What's your first name?"
                  className={inputClass}
                />
              </div>
            )}

            {value.collectEmail && (
              <>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    DM prompt for Email
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={value.emailPrompt}
                    onChange={(e) => patch({ emailPrompt: e.target.value })}
                    placeholder="Drop your best email below and I'll send it right over!"
                    className={textareaClass}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    Invalid email retry message
                  </label>
                  <input
                    type="text"
                    maxLength={1000}
                    value={value.invalidEmailPrompt}
                    onChange={(e) => patch({ invalidEmailPrompt: e.target.value })}
                    placeholder="Please reply with a valid email address."
                    className={inputClass}
                  />
                </div>
              </>
            )}

            {value.collectPhone && (
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                  DM prompt for Phone
                </label>
                <input
                  type="text"
                  maxLength={1000}
                  value={value.phonePrompt}
                  onChange={(e) => patch({ phonePrompt: e.target.value })}
                  placeholder="What's your phone number?"
                  className={inputClass}
                />
              </div>
            )}

            {value.collectCustom && (
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    Custom field key
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={value.customFieldKey}
                    onChange={(e) =>
                      patch({
                        customFieldKey: e.target.value.replace(
                          /[^a-zA-Z0-9_-]/g,
                          ""
                        ),
                      })
                    }
                    placeholder="goal"
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    Custom field DM prompt
                  </label>
                  <input
                    type="text"
                    maxLength={1000}
                    value={value.customPrompt}
                    onChange={(e) => patch({ customPrompt: e.target.value })}
                    placeholder="What's your #1 goal right now?"
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Section B: Send Automated Email via SMTP */}
      <section
        aria-label="Send automated email via SMTP"
        className="space-y-3 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <JellySwitch
              size="sm"
              labelPosition="left"
              checked={value.sendEmailEnabled}
              onChange={(checked) =>
                patch({
                  sendEmailEnabled: checked,
                  collectLeadEnabled: checked ? true : value.collectLeadEnabled,
                  collectEmail: checked ? true : value.collectEmail,
                })
              }
              label={
                <span className="inline-flex items-center gap-1.5 text-[var(--lg-text-primary)]">
                  <Mail
                    className="h-3.5 w-3.5 shrink-0 text-[var(--lg-accent-text)]"
                    aria-hidden="true"
                  />
                  <span>Send automated email (SMTP)</span>
                </span>
              }
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--lg-glass-border)] pt-2">
          <p className="text-[11px] leading-snug text-[var(--lg-text-muted)]">
            Sends via your connected BYOK SMTP server.
          </p>
          <Link
            href="/dashboard/setup?tab=smtp"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <span>Configure SMTP</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {value.sendEmailEnabled && (
          <div className="space-y-4 pt-1">
            <JellyTabs<"TEMPLATE" | "HTML">
              ariaLabel="Email editor mode"
              value={value.emailMode}
              onChange={(mode) => {
                if (mode === "HTML" && !value.htmlBody.trim()) {
                  patch({
                    emailMode: mode,
                    htmlBody: buildStarterCustomHtml(value),
                  });
                } else {
                  patch({ emailMode: mode });
                }
              }}
              fullWidth
              size="sm"
              variant="light"
              items={[
                {
                  value: "TEMPLATE",
                  label: (
                    <>
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pre-Built / Customize</span>
                    </>
                  ),
                },
                {
                  value: "HTML",
                  label: (
                    <>
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Custom HTML</span>
                    </>
                  ),
                },
              ]}
            />

            {value.emailMode === "TEMPLATE" ? (
              <div className="space-y-3.5">
                {/* 1-click Save & Reuse Bar */}
                {accountId && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                        My Saved Templates ({savedTemplates.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSaveTemplate((v) => !v)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2.5 text-[11px] font-semibold text-[#1D4ED8] hover:border-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save as My Template</span>
                      </button>
                    </div>

                    {showSaveTemplate && (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#1D4ED8]/30 bg-[var(--lg-surface)] p-2.5">
                        <input
                          type="text"
                          maxLength={60}
                          value={templateNameDraft}
                          onChange={(e) => setTemplateNameDraft(e.target.value)}
                          placeholder="Template name (e.g. Podcast Drop)"
                          className="h-9 min-w-[140px] flex-1 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs text-[var(--lg-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                        />
                        <button
                          type="button"
                          disabled={savingTemplate || !templateNameDraft.trim()}
                          onClick={() => void handleSaveTemplate()}
                          className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          {savingTemplate && (
                            <Loader2
                              className="h-3 w-3 animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowSaveTemplate(false);
                            setTemplateNameDraft("");
                          }}
                          className="inline-flex h-9 items-center rounded-lg border border-[var(--lg-glass-border)] px-2.5 text-xs text-[var(--lg-text-muted)]"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {templateNotice && (
                      <p
                        role="status"
                        className="rounded-lg bg-[#dcfce7] px-2.5 py-1.5 text-[11px] font-medium text-[#15803d]"
                      >
                        {templateNotice}
                      </p>
                    )}

                    {savedTemplates.length > 0 && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {savedTemplates.map((tpl) => (
                          <div
                            key={tpl.id}
                            className="flex items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-2"
                          >
                            <button
                              type="button"
                              onClick={() => applySavedTemplate(tpl)}
                              className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                            >
                              <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                                {tpl.name}
                              </p>
                              <p className="truncate text-[10px] text-[var(--lg-text-muted)]">
                                {tpl.emailMode === "HTML"
                                  ? "Custom HTML"
                                  : tpl.templateStyle}{" "}
                                · Tap to apply
                              </p>
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete saved template ${tpl.name}`}
                              onClick={() => void handleDeleteTemplate(tpl.id)}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--lg-text-muted)] hover:bg-[#fef2f2] hover:text-[#b91c1c]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 2x2 Visual Pre-Built Template Picker */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                      Pre-Built Templates
                    </span>
                    <button
                      type="button"
                      onClick={() => applyTemplatePreset(activePreset, true)}
                      className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-[11px] font-semibold text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                    >
                      Apply sample copy
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {EMAIL_TEMPLATE_PRESETS.map((preset) => {
                      const selected = value.templateStyle === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => applyTemplatePreset(preset, false)}
                          className={`group flex min-h-[44px] flex-col gap-2 rounded-xl border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                            selected
                              ? "border-[#1D4ED8] bg-[var(--lg-surface)] ring-2 ring-[#1D4ED8]/20"
                              : "border-[var(--lg-glass-border)] bg-[var(--lg-surface)] hover:border-[#1D4ED8]/50"
                          }`}
                        >
                          <TemplateMiniWireframe
                            style={preset.id}
                            color={
                              selected
                                ? sanitizeBrandColor(
                                    value.brandColor,
                                    preset.defaultBrandColor
                                  )
                                : preset.defaultBrandColor
                            }
                          />
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                                {preset.name}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-[var(--lg-text-muted)]">
                                {preset.badge}
                              </p>
                            </div>
                            {selected && (
                              <span
                                aria-hidden="true"
                                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-white"
                              >
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Brand Color Picker + Presets */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                      <Palette className="h-3 w-3" aria-hidden="true" />
                      Brand Color
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[var(--lg-text-muted)]">
                      {sanitizeBrandColor(value.brandColor)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <label
                      className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] transition hover:border-[#1D4ED8]/50 focus-within:ring-2 focus-within:ring-[#1D4ED8]"
                      title="Pick custom brand color"
                    >
                      <span className="sr-only">Pick custom brand color</span>
                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-black/15"
                        style={{
                          background:
                            "conic-gradient(from 0deg, #1D4ED8, #6D28D9, #BE123C, #B45309, #15803D, #1D4ED8)",
                        }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/90"
                          style={{
                            backgroundColor: sanitizeBrandColor(value.brandColor),
                          }}
                        />
                      </span>
                      <input
                        type="color"
                        value={sanitizeBrandColor(value.brandColor)}
                        onChange={(e) => patch({ brandColor: e.target.value })}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                    {BRAND_COLOR_PRESETS.map((swatch) => {
                      const active =
                        sanitizeBrandColor(value.brandColor).toLowerCase() ===
                        swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          aria-label={`Set brand color to ${swatch.label}`}
                          aria-pressed={active}
                          onClick={() => patch({ brandColor: swatch.hex })}
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                            active
                              ? "border-[#1D4ED8] bg-[var(--lg-surface)] ring-2 ring-[#1D4ED8]/25"
                              : "border-[var(--lg-glass-border)] bg-[var(--lg-surface)] hover:border-[#1D4ED8]/50"
                          }`}
                        >
                          <span
                            className="flex h-6 w-6 items-center justify-center rounded-full border border-black/15"
                            style={{ backgroundColor: swatch.hex }}
                          >
                            {active && (
                              <Check
                                className="h-3.5 w-3.5 text-white"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Subject & Header */}
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                      Email Subject
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={value.subject}
                      onChange={(e) => patch({ subject: e.target.value })}
                      placeholder="Here's your free resource, {name}!"
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                      Header Title
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={value.headerTitle}
                      onChange={(e) => patch({ headerTitle: e.target.value })}
                      placeholder="Your Resource Is Ready"
                      className={inputClass}
                    />
                  </div>

                  {/* Variable Chips */}
                  <div className="space-y-1">
                    <span className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                      Insert personalization variable
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {variableChips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => insertVariable(chip, "body")}
                          className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2.5 font-mono text-[11px] font-semibold text-[var(--lg-text-primary)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                      Email Body
                    </label>
                    <textarea
                      ref={bodyRef}
                      rows={4}
                      maxLength={10000}
                      value={value.body}
                      onChange={(e) => patch({ body: e.target.value })}
                      placeholder="Write your message..."
                      className={textareaClass}
                    />
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                        CTA Button Label
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={value.ctaLabel}
                        onChange={(e) => patch({ ctaLabel: e.target.value })}
                        placeholder="Access Your Resource"
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                        CTA Button URL (https://)
                      </label>
                      <input
                        type="url"
                        value={value.ctaUrl}
                        onChange={(e) => patch({ ctaUrl: e.target.value })}
                        placeholder="https://cylrc.com/guide"
                        className={inputClass}
                      />
                      {ctaUrlInvalid && (
                        <p className="text-[11px] font-medium text-red-600">
                          Must be a valid https:// URL to render in emails.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                      Footer Text
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={value.footerText}
                      onChange={(e) => patch({ footerText: e.target.value })}
                      placeholder="Sent via cylrcDM Studio"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    Email Subject
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={value.subject}
                    onChange={(e) => patch({ subject: e.target.value })}
                    placeholder="Here's your free resource, {name}!"
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                    Custom HTML Source
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {accountId && (
                      <button
                        type="button"
                        onClick={() => setShowSaveTemplate((v) => !v)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[#1D4ED8] hover:border-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save HTML Template</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        patch({ htmlBody: buildStarterCustomHtml(value) })
                      }
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                    >
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Insert Starter HTML</span>
                    </button>
                  </div>
                </div>
                {showSaveTemplate && accountId && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#1D4ED8]/30 bg-[var(--lg-surface)] p-2.5">
                    <input
                      type="text"
                      maxLength={60}
                      value={templateNameDraft}
                      onChange={(e) => setTemplateNameDraft(e.target.value)}
                      placeholder="Template name (e.g. Launch HTML)"
                      className="h-9 min-w-[140px] flex-1 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs text-[var(--lg-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                    />
                    <button
                      type="button"
                      disabled={savingTemplate || !templateNameDraft.trim()}
                      onClick={() => void handleSaveTemplate()}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {savingTemplate && (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      )}
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSaveTemplate(false);
                        setTemplateNameDraft("");
                      }}
                      className="inline-flex h-9 items-center rounded-lg border border-[var(--lg-glass-border)] px-2.5 text-xs text-[var(--lg-text-muted)]"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {variableChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => insertVariable(chip, "html")}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2.5 font-mono text-[11px] font-semibold text-[var(--lg-text-primary)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <textarea
                  ref={htmlRef}
                  rows={8}
                  maxLength={50000}
                  value={value.htmlBody}
                  onChange={(e) => patch({ htmlBody: e.target.value })}
                  placeholder="<!DOCTYPE html>..."
                  spellCheck={false}
                  className={`${textareaClass} font-mono text-[11px] leading-5`}
                />
              </div>
            )}

            {/* Optional Fallback DM */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                Fallback DM if email delivery fails (optional)
              </label>
              <input
                type="text"
                maxLength={1000}
                value={value.fallbackDmMessage}
                onChange={(e) => patch({ fallbackDmMessage: e.target.value })}
                placeholder="Here's your link directly in DM instead!"
                className={inputClass}
              />
            </div>

            {/* Live Sandboxed Email Preview */}
            <div className="space-y-3 border-t border-[var(--lg-glass-border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--lg-text-muted)]">
                    Live Email Preview
                  </p>
                  <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                    {previewSubject}
                  </p>
                </div>
                <JellyTabs<"desktop" | "mobile">
                  ariaLabel="Email preview viewport width"
                  value={previewViewport}
                  onChange={setPreviewViewport}
                  size="sm"
                  variant="light"
                  items={[
                    {
                      value: "desktop",
                      label: (
                        <>
                          <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Desktop</span>
                        </>
                      ),
                    },
                    {
                      value: "mobile",
                      label: (
                        <>
                          <Smartphone
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Mobile</span>
                        </>
                      ),
                    },
                  ]}
                />
              </div>

              <div
                className={
                  previewViewport === "mobile"
                    ? "overflow-hidden rounded-xl border border-[var(--lg-glass-border)] bg-[#f5f5f5]"
                    : "overflow-hidden rounded-xl border border-[var(--lg-glass-border)] bg-white"
                }
              >
                <div
                  className={
                    previewViewport === "mobile"
                      ? "mx-auto w-full max-w-[320px] border-x border-[var(--lg-glass-border)] bg-white"
                      : "w-full bg-white"
                  }
                >
                  <iframe
                    title="Email layout preview"
                    sandbox=""
                    srcDoc={previewHtml}
                    className="block h-[400px] w-full border-0 bg-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
