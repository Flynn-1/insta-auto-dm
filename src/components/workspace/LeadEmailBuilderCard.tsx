"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Code2,
  Mail,
  Monitor,
  Palette,
  Smartphone,
  Sparkles,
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
  type StudioLeadEmailConfig,
} from "@/lib/emailTemplates";

export interface LeadEmailBuilderCardProps {
  value: StudioLeadEmailConfig;
  onChange: (next: StudioLeadEmailConfig) => void;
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

function TemplateMiniWireframe({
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
        className="w-full overflow-hidden rounded-md border border-black/10 bg-[#faf8f5] p-1.5"
      >
        <div className="overflow-hidden rounded-[4px] border border-black/10 bg-white">
          <div className="h-1 w-full" style={{ backgroundColor: color }} />
          <div className="space-y-1 p-1.5">
            <div className="h-1 w-7 rounded-full opacity-70" style={{ backgroundColor: color }} />
            <div className="h-1.5 w-3/4 rounded-full bg-[#161412]/80" />
            <div className="h-1 w-full rounded-full bg-[#161412]/15" />
            <div className="h-2.5 w-10 rounded-[3px]" style={{ backgroundColor: color }} />
          </div>
        </div>
      </div>
    );
  }

  if (style === "offer-hero") {
    return (
      <div
        aria-hidden="true"
        className="w-full overflow-hidden rounded-md border border-black/10 bg-[#f4f4f5] p-1.5"
      >
        <div className="overflow-hidden rounded-[4px] border border-black/10 bg-white">
          <div
            className="flex flex-col items-center gap-1 px-2 py-2"
            style={{ backgroundColor: color }}
          >
            <div className="h-1 w-8 rounded-full bg-white/75" />
            <div className="h-1.5 w-14 rounded-full bg-white" />
          </div>
          <div className="space-y-1 p-1.5">
            <div
              className="rounded-[3px] border-l-2 bg-[#f4f4f5] p-1"
              style={{ borderLeftColor: color }}
            >
              <div className="h-1 w-4/5 rounded-full bg-[#161412]/25" />
            </div>
            <div className="mx-auto h-2.5 w-12 rounded-[3px]" style={{ backgroundColor: color }} />
          </div>
        </div>
      </div>
    );
  }

  if (style === "vip-booking") {
    return (
      <div
        aria-hidden="true"
        className="w-full overflow-hidden rounded-md border border-black/10 bg-[#f4f4f5] p-1.5"
      >
        <div className="overflow-hidden rounded-[4px] border border-black/15 bg-white">
          <div className="space-y-1 bg-[#111113] p-1.5">
            <div className="h-1.5 w-9 rounded-full bg-[#22c55e]/80" />
            <div className="h-1.5 w-3/4 rounded-full bg-white/90" />
            <div className="h-0.5 w-5 rounded-full" style={{ backgroundColor: color }} />
          </div>
          <div className="space-y-1 p-1.5">
            <div className="h-1 w-full rounded-full bg-[#161412]/15" />
            <div className="h-2.5 w-full rounded-[3px]" style={{ backgroundColor: color }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-md border border-black/10 bg-[#f4f4f5] p-1.5"
    >
      <div className="space-y-1 rounded-[4px] border border-black/10 bg-white p-1.5">
        <div className="h-1.5 w-9 rounded-full" style={{ backgroundColor: color }} />
        <div className="h-1.5 w-3/4 rounded-full bg-[#18181b]/85" />
        <div className="h-1 w-full rounded-full bg-[#18181b]/15" />
        <div className="h-2.5 w-full rounded-[3px]" style={{ backgroundColor: color }} />
      </div>
    </div>
  );
}

export default function LeadEmailBuilderCard({
  value,
  onChange,
  accountUsername,
}: LeadEmailBuilderCardProps) {
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const htmlRef = useRef<HTMLTextAreaElement>(null);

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
        value.subject.trim() || "Your message from AutoDM Studio",
        sampleVars,
        false
      ),
    [value.subject, sampleVars]
  );

  const previewHtml = useMemo(() => {
    if (value.emailMode === "HTML") {
      const rawHtml =
        value.htmlBody.trim() || buildStarterCustomHtml(value);
      return previewInterpolate(rawHtml, sampleVars, true);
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
                <span
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#1D4ED8]/40 bg-[#1D4ED8]/10 px-3 text-xs font-semibold text-[var(--lg-text-primary)]"
                  title="Email is always captured when lead collection is enabled"
                >
                  <Check className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  <span>Email</span>
                  {value.sendEmailEnabled && (
                    <span className="rounded bg-[#1D4ED8] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Required
                    </span>
                  )}
                </span>

                {(
                  [
                    { key: "collectName", label: "Name" },
                    { key: "collectPhone", label: "Phone" },
                    { key: "collectCustom", label: "Custom Field" },
                  ] as const
                ).map((item) => {
                  const active = value[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => patch({ [item.key]: !active })}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                        active
                          ? "border-[#1D4ED8] bg-[#1D4ED8]/10 text-[var(--lg-text-primary)]"
                          : "border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 items-center justify-center rounded border ${
                          active
                            ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                            : "border-[var(--lg-glass-border)] bg-transparent"
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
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
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[var(--lg-text-primary)]">
                                {preset.name}
                              </p>
                              <div className="mt-0.5 flex items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                                  style={{
                                    backgroundColor: preset.defaultBrandColor,
                                  }}
                                />
                                <span className="rounded bg-[var(--lg-canvas)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--lg-text-muted)]">
                                  {preset.badge}
                                </span>
                              </div>
                            </div>
                            {selected && (
                              <span
                                aria-hidden="true"
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-white"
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
                      className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] focus-within:ring-2 focus-within:ring-[#1D4ED8]"
                      title="Pick custom brand color"
                    >
                      <span className="sr-only">Pick custom brand color</span>
                      <input
                        type="color"
                        value={sanitizeBrandColor(value.brandColor)}
                        onChange={(e) => patch({ brandColor: e.target.value })}
                        className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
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
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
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
                      placeholder="Sent via AutoDM Studio"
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
            <div className="space-y-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-3">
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

              <div className="overflow-x-auto rounded-lg border border-[var(--lg-glass-border)] bg-[#f4f4f5] p-2">
                <div
                  className={
                    previewViewport === "mobile"
                      ? "mx-auto w-full max-w-[320px] overflow-hidden rounded-lg border border-black/10 bg-white shadow-sm"
                      : "w-full overflow-hidden rounded-lg border border-black/10 bg-white shadow-sm"
                  }
                >
                  <iframe
                    title="Email layout preview"
                    sandbox=""
                    srcDoc={previewHtml}
                    className="block h-[380px] w-full border-0 bg-white"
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
