"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  MessageSquare,
  Save,
  Sparkles,
  Trash2,
  UserPlus,
  Webhook,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellyTabs from "@/components/ui/JellyTabs";
import { fetchCachedJson, peekCachedJson } from "@/lib/clientCache";
import type { AutomationRuleItem } from "./types";

type WaitField = "email" | "phone" | "name" | "text" | "custom";
type EmailMode = "TEMPLATE" | "HTML";

interface WaitForInputConfig {
  field: WaitField;
  customFieldKey?: string | null;
  prompt: string;
  invalidPrompt?: string;
}

interface SendEmailConfig {
  emailMode: EmailMode;
  toField: string;
  subject: string;
  body: string;
  htmlBody?: string | null;
  headerTitle?: string | null;
  brandColor?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  footerText?: string | null;
  fallbackDmMessage?: string | null;
}

interface MessageConfig {
  text: string;
  buttonTitle?: string | null;
  buttonUrl?: string | null;
}

interface DelayConfig {
  delayMinutes: number;
}

interface WebhookConfig {
  url: string;
  secret?: string | null;
}

type SequenceStep =
  | { uid: string; stepType: "WAIT_FOR_INPUT"; config: WaitForInputConfig }
  | { uid: string; stepType: "SEND_EMAIL"; config: SendEmailConfig }
  | { uid: string; stepType: "MESSAGE"; config: MessageConfig }
  | { uid: string; stepType: "DELAY"; config: DelayConfig }
  | { uid: string; stepType: "WEBHOOK"; config: WebhookConfig }
  | { uid: string; stepType: string; config: Record<string, unknown> };

const BRAND_COLOR_PRESETS = [
  "#0f0f0f",
  "#1D4ED8",
  "#15803D",
  "#DB2777",
  "#D97706",
];

const FIELD_OPTIONS: Array<{ value: WaitField; label: string }> = [
  { value: "email", label: "Email Address (email)" },
  { value: "phone", label: "Phone Number (phone)" },
  { value: "name", label: "Full Name (name)" },
  { value: "text", label: "Free Text Reply (text)" },
  { value: "custom", label: "Custom Field (company, budget...)" },
];

const STARTER_HTML_EMAIL = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#161412;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e5e5;">
    <tr>
      <td style="background:#0f0f0f;padding:24px 28px;color:#ffffff;">
        <p style="margin:0;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#fff100;font-weight:700;">Instant Delivery</p>
        <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;">Here is your guide, {name}!</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;font-size:15px;line-height:1.6;">
        <p style="margin:0 0 16px;">Hey @{username}, thanks for connecting with us on Instagram.</p>
        <p style="margin:0 0 24px;">Tap the button below to grab your resource right away:</p>
        <a href="https://yourdomain.com/guide" style="display:inline-block;background:#1D4ED8;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:999px;">Download Your Resource</a>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#faf8f5;font-size:12px;color:#524e48;">
        Sent because you requested our link via Instagram DM.
      </td>
    </tr>
  </table>
</body>
</html>`;

let uidCounter = 1;
function nextUid() {
  uidCounter += 1;
  return `seq_${Date.now()}_${uidCounter}`;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function interpolatePreviewVars(
  template: string,
  vars: Record<string, string>,
  escapeValues: boolean
): string {
  return template.replace(/\{([a-zA-Z0-9_-]+)\}/g, (match, key: string) => {
    const val = vars[key.toLowerCase()];
    if (val === undefined) return match;
    return escapeValues ? escapeHtml(val) : val;
  });
}

function buildEmailPreviewHtml(
  cfg: SendEmailConfig,
  sampleVars: Record<string, string>
): string {
  if (cfg.emailMode === "HTML") {
    const raw = cfg.htmlBody?.trim() || "";
    if (!raw) {
      return `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;color:#525252;font-size:13px;">Enter custom HTML or click <strong>Insert Starter HTML</strong> to preview your email.</body></html>`;
    }
    return interpolatePreviewVars(raw, sampleVars, true);
  }

  const brand = /^#[0-9a-fA-F]{6}$/.test(cfg.brandColor || "")
    ? (cfg.brandColor as string)
    : "#0f0f0f";
  const headerTitle = escapeHtml(
    interpolatePreviewVars(
      cfg.headerTitle?.trim() || cfg.subject || "Your Message",
      sampleVars,
      false
    )
  );
  const bodyText = interpolatePreviewVars(cfg.body || "", sampleVars, false);
  const paragraphs = bodyText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#262626;">${escapeHtml(p).replace(/\n/g, "<br />")}</p>`
    )
    .join("");

  const safeCtaUrl =
    cfg.ctaUrl && /^https:\/\//i.test(cfg.ctaUrl.trim())
      ? escapeHtml(cfg.ctaUrl.trim())
      : "";
  const ctaHtml =
    cfg.ctaLabel?.trim() && safeCtaUrl
      ? `<div style="margin:22px 0 8px;"><a href="${safeCtaUrl}" style="display:inline-block;background:${brand};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:999px;">${escapeHtml(cfg.ctaLabel.trim())}</a></div>`
      : "";

  const footer = cfg.footerText?.trim()
    ? `<div style="padding:14px 24px;background:#faf8f5;border-top:1px solid #ece8e1;font-size:11px;color:#524e48;">${escapeHtml(interpolatePreviewVars(cfg.footerText.trim(), sampleVars, false))}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:20px;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e5e5;">
    <div style="background:${brand};padding:22px 24px;color:#ffffff;">
      <h1 style="margin:0;font-size:19px;line-height:1.3;font-weight:700;">${headerTitle}</h1>
    </div>
    <div style="padding:24px;">
      ${paragraphs || '<p style="margin:0;color:#737373;font-size:13px;">Write your email body to see the live preview here.</p>'}
      ${ctaHtml}
    </div>
    ${footer}
  </div>
</body>
</html>`;
}

function createDefaultStep(
  type: "WAIT_FOR_INPUT" | "SEND_EMAIL" | "MESSAGE" | "DELAY" | "WEBHOOK"
): SequenceStep {
  const uid = nextUid();
  switch (type) {
    case "WAIT_FOR_INPUT":
      return {
        uid,
        stepType: "WAIT_FOR_INPUT",
        config: {
          field: "email",
          customFieldKey: null,
          prompt: "What is the best email address to send your link to?",
          invalidPrompt:
            "That doesn't look like a valid email address. Please reply with your email.",
        },
      };
    case "SEND_EMAIL":
      return {
        uid,
        stepType: "SEND_EMAIL",
        config: {
          emailMode: "TEMPLATE",
          toField: "email",
          subject: "Here is your free guide, {name}!",
          body: "Hey {name},\n\nThanks for reaching out on Instagram (@{username})! Here is the resource you requested.",
          htmlBody: "",
          headerTitle: "Your Resource Is Ready",
          brandColor: "#1D4ED8",
          ctaLabel: "Open Resource",
          ctaUrl: "https://yourdomain.com/resource",
          footerText: "You received this email after messaging us on Instagram.",
          fallbackDmMessage:
            "I couldn't deliver the email just now — reply with your email and I'll resend it!",
        },
      };
    case "MESSAGE":
      return {
        uid,
        stepType: "MESSAGE",
        config: {
          text: "Awesome, {name}! Just sent it to your inbox — check your email in a moment.",
          buttonTitle: "",
          buttonUrl: "",
        },
      };
    case "DELAY":
      return {
        uid,
        stepType: "DELAY",
        config: { delayMinutes: 15 },
      };
    case "WEBHOOK":
      return {
        uid,
        stepType: "WEBHOOK",
        config: { url: "https://hooks.zapier.com/hooks/catch/...", secret: "" },
      };
  }
}

export default function SequencesView() {
  const [rules, setRules] = useState<AutomationRuleItem[]>(
    () =>
      peekCachedJson<{ rules?: AutomationRuleItem[] }>("/api/rules")?.rules ||
      []
  );
  const [selectedRuleId, setSelectedRuleId] = useState<string>(
    () => rules[0]?.id || ""
  );
  const [steps, setSteps] = useState<SequenceStep[]>([]);
  const [loadingRules, setLoadingRules] = useState(rules.length === 0);
  const [loadingSteps, setLoadingSteps] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpenByUid, setPreviewOpenByUid] = useState<
    Record<string, boolean>
  >({});
  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetchCachedJson<{ rules?: AutomationRuleItem[] }>("/api/rules")
      .then((data) => {
        if (!active) return;
        const list = data?.rules || [];
        setRules(list);
        setSelectedRuleId((prev) =>
          prev && list.some((r) => r.id === prev) ? prev : list[0]?.id || ""
        );
      })
      .finally(() => {
        if (active) setLoadingRules(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadSteps = useCallback(async (ruleId: string) => {
    if (!ruleId) {
      setSteps([]);
      return;
    }
    setLoadingSteps(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/rules/${encodeURIComponent(ruleId)}/steps`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data?.steps)) {
        const mapped: SequenceStep[] = data.steps.map(
          (row: { stepType: string; config?: Record<string, unknown> }) => {
            const cfg = row.config || {};
            if (row.stepType === "WAIT_FOR_INPUT") {
              return {
                uid: nextUid(),
                stepType: "WAIT_FOR_INPUT",
                config: {
                  field: (cfg.field as WaitField) || "email",
                  customFieldKey: (cfg.customFieldKey as string) || "",
                  prompt: String(cfg.prompt || ""),
                  invalidPrompt: String(cfg.invalidPrompt || ""),
                },
              };
            }
            if (row.stepType === "SEND_EMAIL") {
              return {
                uid: nextUid(),
                stepType: "SEND_EMAIL",
                config: {
                  emailMode:
                    cfg.emailMode === "HTML" ? "HTML" : ("TEMPLATE" as EmailMode),
                  toField: String(cfg.toField || "email"),
                  subject: String(cfg.subject || ""),
                  body: String(cfg.body || ""),
                  htmlBody: String(cfg.htmlBody || ""),
                  headerTitle: String(cfg.headerTitle || ""),
                  brandColor: String(cfg.brandColor || "#1D4ED8"),
                  ctaLabel: String(cfg.ctaLabel || ""),
                  ctaUrl: String(cfg.ctaUrl || ""),
                  footerText: String(cfg.footerText || ""),
                  fallbackDmMessage: String(cfg.fallbackDmMessage || ""),
                },
              };
            }
            if (row.stepType === "MESSAGE") {
              return {
                uid: nextUid(),
                stepType: "MESSAGE",
                config: {
                  text: String(cfg.text || ""),
                  buttonTitle: String(cfg.buttonTitle || ""),
                  buttonUrl: String(cfg.buttonUrl || ""),
                },
              };
            }
            if (row.stepType === "DELAY") {
              return {
                uid: nextUid(),
                stepType: "DELAY",
                config: { delayMinutes: Number(cfg.delayMinutes) || 0 },
              };
            }
            if (row.stepType === "WEBHOOK") {
              return {
                uid: nextUid(),
                stepType: "WEBHOOK",
                config: {
                  url: String(cfg.url || ""),
                  secret: String(cfg.secret || ""),
                },
              };
            }
            return {
              uid: nextUid(),
              stepType: row.stepType,
              config: cfg,
            };
          }
        );
        setSteps(mapped);
      } else {
        setSteps([]);
      }
    } catch {
      setBanner({ type: "err", text: "Failed to load sequence steps." });
    } finally {
      setLoadingSteps(false);
    }
  }, []);

  useEffect(() => {
    if (selectedRuleId) {
      void loadSteps(selectedRuleId);
    }
  }, [selectedRuleId, loadSteps]);

  const availableVariables = useMemo(() => {
    const vars = new Set(["username", "name", "email", "phone"]);
    for (const s of steps) {
      if (s.stepType === "WAIT_FOR_INPUT") {
        const c = s.config as WaitForInputConfig;
        const key = c.customFieldKey?.trim();
        if (c.field === "custom" && key) {
          vars.add(key);
        }
      }
    }
    return Array.from(vars);
  }, [steps]);

  const sampleVars = useMemo(() => {
    const map: Record<string, string> = {
      username: "alex.creates",
      name: "Alex Rivera",
      email: "alex@example.com",
      phone: "+1 555-0199",
    };
    for (const v of availableVariables) {
      if (!map[v.toLowerCase()]) {
        map[v.toLowerCase()] = `Sample ${v}`;
      }
    }
    return map;
  }, [availableVariables]);

  const updateStepConfig = <T extends SequenceStep["config"]>(
    uid: string,
    patch: Partial<T>
  ) => {
    setSteps((prev) =>
      prev.map((step) =>
        step.uid === uid
          ? ({ ...step, config: { ...step.config, ...patch } } as SequenceStep)
          : step
      )
    );
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    setSteps((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeStep = (uid: string) => {
    setSteps((prev) => prev.filter((s) => s.uid !== uid));
  };

  const addStep = (
    type: "WAIT_FOR_INPUT" | "SEND_EMAIL" | "MESSAGE" | "DELAY" | "WEBHOOK"
  ) => {
    const created = createDefaultStep(type);
    setSteps((prev) => [...prev, created]);
    if (type === "SEND_EMAIL") {
      setPreviewOpenByUid((prev) => ({ ...prev, [created.uid]: true }));
    }
  };

  const applyLeadMagnetPreset = () => {
    const nameStep: SequenceStep = {
      uid: nextUid(),
      stepType: "WAIT_FOR_INPUT",
      config: {
        field: "name",
        customFieldKey: null,
        prompt: "Before I send your free guide, what's your first name?",
        invalidPrompt: "Just reply with your first name so I can personalize it!",
      },
    };
    const emailStep: SequenceStep = {
      uid: nextUid(),
      stepType: "WAIT_FOR_INPUT",
      config: {
        field: "email",
        customFieldKey: null,
        prompt: "Nice to meet you, {name}! What email should I send it to?",
        invalidPrompt:
          "That doesn't look like a valid email address. Please reply with your email.",
      },
    };
    const emailSendStep: SequenceStep = {
      uid: nextUid(),
      stepType: "SEND_EMAIL",
      config: {
        emailMode: "TEMPLATE",
        toField: "email",
        subject: "Your Free Lead Magnet Is Here, {name}!",
        body: "Hey {name},\n\nThanks for dropping a message on Instagram (@{username}). Tap the button below to access your resource immediately.",
        htmlBody: "",
        headerTitle: "Your Free Guide Is Ready",
        brandColor: "#1D4ED8",
        ctaLabel: "Download Now",
        ctaUrl: "https://yourdomain.com/lead-magnet",
        footerText: "Sent automatically via our Instagram DM sequence.",
        fallbackDmMessage:
          "Thanks {name}! Here is your backup link directly in DM: https://yourdomain.com/lead-magnet",
      },
    };
    setSteps((prev) => [...prev, nameStep, emailStep, emailSendStep]);
    setPreviewOpenByUid((prev) => ({ ...prev, [emailSendStep.uid]: true }));
    setBanner({
      type: "ok",
      text: "Added 3-step DM -> Email Lead Magnet preset. Customize the copy and click Save Sequence.",
    });
  };

  const handleSaveSequence = async () => {
    if (!selectedRuleId) return;
    setSaving(true);
    setBanner(null);
    try {
      const payloadSteps = steps.map((step, index) => {
        if (step.stepType === "WAIT_FOR_INPUT") {
          const c = step.config as WaitForInputConfig;
          return {
            order: index,
            stepType: "WAIT_FOR_INPUT",
            config: {
              field: c.field,
              ...(c.field === "custom" && c.customFieldKey?.trim()
                ? { customFieldKey: c.customFieldKey.trim() }
                : {}),
              prompt: c.prompt.trim(),
              ...(c.invalidPrompt?.trim()
                ? { invalidPrompt: c.invalidPrompt.trim() }
                : {}),
            },
          };
        }
        if (step.stepType === "SEND_EMAIL") {
          const c = step.config as SendEmailConfig;
          return {
            order: index,
            stepType: "SEND_EMAIL",
            config: {
              emailMode: c.emailMode,
              toField: c.toField.trim() || "email",
              subject: c.subject.trim(),
              body: c.body || "",
              htmlBody: c.htmlBody || "",
              headerTitle: c.headerTitle?.trim() || null,
              brandColor:
                c.brandColor && /^#[0-9a-fA-F]{6}$/.test(c.brandColor)
                  ? c.brandColor
                  : "#1D4ED8",
              ctaLabel: c.ctaLabel?.trim() || null,
              ctaUrl: c.ctaUrl?.trim() || "",
              footerText: c.footerText?.trim() || null,
              fallbackDmMessage: c.fallbackDmMessage?.trim() || null,
            },
          };
        }
        if (step.stepType === "MESSAGE") {
          const c = step.config as MessageConfig;
          return {
            order: index,
            stepType: "MESSAGE",
            config: {
              text: c.text.trim(),
              buttonTitle: c.buttonTitle?.trim() || null,
              buttonUrl: c.buttonUrl?.trim() || "",
            },
          };
        }
        if (step.stepType === "DELAY") {
          const c = step.config as DelayConfig;
          return {
            order: index,
            stepType: "DELAY",
            config: {
              delayMinutes: Math.max(
                0,
                Math.min(1440, Math.round(Number(c.delayMinutes) || 0))
              ),
            },
          };
        }
        if (step.stepType === "WEBHOOK") {
          const c = step.config as WebhookConfig;
          return {
            order: index,
            stepType: "WEBHOOK",
            config: {
              url: c.url.trim(),
              secret: c.secret?.trim() || null,
            },
          };
        }
        return {
          order: index,
          stepType: step.stepType,
          config: step.config,
        };
      });

      const res = await fetch(
        `/api/rules/${encodeURIComponent(selectedRuleId)}/steps`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ steps: payloadSteps }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          typeof data?.error === "string"
            ? data.error
            : "Please check required fields (prompts, email subject, valid https:// URLs) and try again.";
        setBanner({ type: "err", text: msg });
        return;
      }
      setBanner({
        type: "ok",
        text: `Saved ${payloadSteps.length} sequence step${payloadSteps.length === 1 ? "" : "s"}.`,
      });
    } catch {
      setBanner({
        type: "err",
        text: "Network error while saving sequence steps.",
      });
    } finally {
      setSaving(false);
    }
  };

  const ruleOptions = useMemo(
    () =>
      rules.map((r) => ({
        value: r.id,
        label: r.account?.username
          ? `${r.name} (@${r.account.username})`
          : r.name,
      })),
    [rules]
  );

  return (
    <div className="space-y-6 pb-8 text-[var(--lg-text-primary)]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em]">
            Lead Capture &amp; Email Sequences
          </h1>
          <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
            Collect lead details inside Instagram DM and automatically deliver
            branded or custom HTML emails via your own SMTP server.
          </p>
        </div>
        <Link
          href="/dashboard/setup?tab=smtp"
          className="lg-jelly-btn inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-xs font-bold text-[var(--lg-text-primary)] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          Configure SMTP Settings
        </Link>
      </div>

      {/* Top Controls Bar */}
      <div className="lg-squircle-inner lg-surface-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label
              htmlFor="sequence-rule-select"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
            >
              Attached Automation Rule
            </label>
            {loadingRules ? (
              <div className="h-11 animate-pulse rounded-full bg-[var(--lg-surface-2)]" />
            ) : rules.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 py-2.5 text-xs">
                <span>Create an automation rule first to attach a sequence.</span>
                <Link
                  href="/dashboard/studio"
                  className="font-bold text-[#1D4ED8] underline"
                >
                  Open Studio
                </Link>
              </div>
            ) : (
              <JellySelect
                id="sequence-rule-select"
                ariaLabel="Select automation rule for sequence"
                value={selectedRuleId}
                onChange={setSelectedRuleId}
                options={ruleOptions}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!selectedRuleId}
              onClick={applyLeadMagnetPreset}
              className="lg-jelly-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#fff100] px-4 text-xs font-bold text-[#0f0f0f] transition-colors hover:bg-[#0f0f0f] hover:text-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              1-Click: DM → Email Lead Magnet
            </button>

            <button
              type="button"
              disabled={!selectedRuleId || saving}
              onClick={handleSaveSequence}
              className="lg-prominent inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-5 font-mono text-xs font-bold uppercase tracking-[0.04em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{saving ? "Saving..." : "Save Sequence"}</span>
            </button>
          </div>
        </div>

        {/* Add Step Buttons */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--lg-glass-border)] pt-3.5">
          <span className="mr-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
            Add Step:
          </span>
          <button
            type="button"
            disabled={!selectedRuleId}
            onClick={() => addStep("WAIT_FOR_INPUT")}
            className="lg-jelly-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Ask Lead Question
          </button>
          <button
            type="button"
            disabled={!selectedRuleId}
            onClick={() => addStep("SEND_EMAIL")}
            className="lg-jelly-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Send Email (SMTP)
          </button>
          <button
            type="button"
            disabled={!selectedRuleId}
            onClick={() => addStep("MESSAGE")}
            className="lg-jelly-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Follow-up DM
          </button>
          <button
            type="button"
            disabled={!selectedRuleId}
            onClick={() => addStep("DELAY")}
            className="lg-jelly-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Wait Delay
          </button>
          <button
            type="button"
            disabled={!selectedRuleId}
            onClick={() => addStep("WEBHOOK")}
            className="lg-jelly-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
          >
            <Webhook className="h-3.5 w-3.5" aria-hidden="true" />
            Outbound Webhook
          </button>
        </div>
      </div>

      {banner && (
        <div
          role={banner.type === "err" ? "alert" : "status"}
          className="lg-squircle-inner flex items-center gap-2.5 px-4 py-3 text-xs font-semibold"
          style={
            banner.type === "ok"
              ? {
                  backgroundColor: "var(--lg-positive-bg)",
                  color: "var(--lg-positive-text)",
                }
              : {
                  backgroundColor: "var(--lg-negative-bg)",
                  color: "var(--lg-negative-text)",
                }
          }
        >
          {banner.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Steps List */}
      {loadingSteps ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="lg-squircle-inner h-36 animate-pulse bg-[var(--lg-surface-2)]"
            />
          ))}
        </div>
      ) : steps.length === 0 ? (
        <section className="lg-squircle-inner lg-surface-card flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff100] text-[#0f0f0f]">
            <Mail className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold">
            No follow-up steps on this automation yet
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--lg-text-muted)]">
            Use the <strong>1-Click: DM → Email Lead Magnet</strong> preset
            above or add individual steps to capture a follower&apos;s name,
            email, or custom fields and send an automated SMTP email.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {steps.map((step, index) => {
            const stepTitle =
              step.stepType === "WAIT_FOR_INPUT"
                ? "Ask Lead Question"
                : step.stepType === "SEND_EMAIL"
                  ? "Send Automated Email (SMTP)"
                  : step.stepType === "MESSAGE"
                    ? "Follow-up DM"
                    : step.stepType === "DELAY"
                      ? "Wait Delay"
                      : step.stepType === "WEBHOOK"
                        ? "Outbound Webhook"
                        : step.stepType;

            return (
              <article
                key={step.uid}
                className="lg-squircle-inner lg-surface-card overflow-hidden"
              >
                {/* Step Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/65 px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0f0f0f] font-mono text-xs font-bold text-[#fff100]">
                      {index + 1}
                    </span>
                    <span className="text-sm font-bold text-[var(--lg-text-primary)]">
                      {stepTitle}
                    </span>
                    <span className="rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--lg-text-muted)]">
                      {step.stepType}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveStep(index, -1)}
                      aria-label={`Move step ${index + 1} up`}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)] transition hover:bg-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-35"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={index === steps.length - 1}
                      onClick={() => moveStep(index, 1)}
                      aria-label={`Move step ${index + 1} down`}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)] transition hover:bg-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-35"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStep(step.uid)}
                      aria-label={`Delete step ${index + 1}`}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[#b91c1c] transition hover:bg-[#fee2e2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b91c1c]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Step Card Body */}
                <div className="p-4 sm:p-5">
                  {step.stepType === "WAIT_FOR_INPUT" && (() => {
                    const c = step.config as WaitForInputConfig;
                    return (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-[var(--lg-text-primary)]">
                              Lead Field to Capture
                            </label>
                            <JellySelect
                              ariaLabel="Lead field to capture"
                              value={c.field}
                              onChange={(val) =>
                                updateStepConfig<WaitForInputConfig>(step.uid, {
                                  field: val as WaitField,
                                })
                              }
                              options={FIELD_OPTIONS}
                            />
                          </div>

                          {c.field === "custom" && (
                            <div className="space-y-1.5">
                              <label
                                htmlFor={`custom-key-${step.uid}`}
                                className="block text-xs font-bold text-[var(--lg-text-primary)]"
                              >
                                Custom Field Key (letters, numbers, _ or -)
                              </label>
                              <input
                                id={`custom-key-${step.uid}`}
                                type="text"
                                maxLength={40}
                                value={c.customFieldKey || ""}
                                onChange={(e) =>
                                  updateStepConfig<WaitForInputConfig>(
                                    step.uid,
                                    {
                                      customFieldKey: e.target.value.replace(
                                        /[^a-zA-Z0-9_-]/g,
                                        ""
                                      ),
                                    }
                                  )
                                }
                                placeholder="company, budget, goal..."
                                className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                              />
                            </div>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor={`prompt-${step.uid}`}
                            className="block text-xs font-bold text-[var(--lg-text-primary)]"
                          >
                            DM Question Prompt
                          </label>
                          <textarea
                            id={`prompt-${step.uid}`}
                            rows={2}
                            maxLength={1000}
                            value={c.prompt}
                            onChange={(e) =>
                              updateStepConfig<WaitForInputConfig>(step.uid, {
                                prompt: e.target.value,
                              })
                            }
                            placeholder="What is the best email address to send your guide to?"
                            className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3 text-xs leading-relaxed text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor={`invalid-${step.uid}`}
                            className="block text-xs font-bold text-[var(--lg-text-primary)]"
                          >
                            Invalid Reply Prompt (optional)
                          </label>
                          <input
                            id={`invalid-${step.uid}`}
                            type="text"
                            maxLength={1000}
                            value={c.invalidPrompt || ""}
                            onChange={(e) =>
                              updateStepConfig<WaitForInputConfig>(step.uid, {
                                invalidPrompt: e.target.value,
                              })
                            }
                            placeholder="That doesn't look like a valid email address. Please try again."
                            className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {step.stepType === "SEND_EMAIL" && (() => {
                    const c = step.config as SendEmailConfig;
                    const showPreview = previewOpenByUid[step.uid] ?? true;
                    const previewHtml = buildEmailPreviewHtml(c, sampleVars);

                    const insertVariable = (varName: string) => {
                      const token = `{${varName}}`;
                      if (c.emailMode === "HTML") {
                        updateStepConfig<SendEmailConfig>(step.uid, {
                          htmlBody: `${c.htmlBody || ""}${token}`,
                        });
                      } else {
                        updateStepConfig<SendEmailConfig>(step.uid, {
                          body: `${c.body || ""}${token}`,
                        });
                      }
                    };

                    return (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <JellyTabs<EmailMode>
                            ariaLabel="Email composer mode"
                            value={c.emailMode}
                            onChange={(mode) =>
                              updateStepConfig<SendEmailConfig>(step.uid, {
                                emailMode: mode,
                              })
                            }
                            size="sm"
                            variant="editorial"
                            items={[
                              { value: "TEMPLATE", label: "Branded Layout" },
                              { value: "HTML", label: "Custom HTML" },
                            ]}
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setPreviewOpenByUid((prev) => ({
                                ...prev,
                                [step.uid]: !showPreview,
                              }))
                            }
                            className="lg-jelly-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                          >
                            {showPreview ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                Hide Preview
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                Show Live Preview
                              </>
                            )}
                          </button>
                        </div>

                        {/* Shared fields: Recipient Field + Subject + Variable Chips */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          <div className="space-y-1.5">
                            <label
                              htmlFor={`to-field-${step.uid}`}
                              className="block text-xs font-bold text-[var(--lg-text-primary)]"
                            >
                              Recipient Email Field
                            </label>
                            <input
                              id={`to-field-${step.uid}`}
                              type="text"
                              maxLength={60}
                              value={c.toField}
                              onChange={(e) =>
                                updateStepConfig<SendEmailConfig>(step.uid, {
                                  toField: e.target.value,
                                })
                              }
                              placeholder="email"
                              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                            />
                          </div>

                          <div className="space-y-1.5 md:col-span-2">
                            <label
                              htmlFor={`subject-${step.uid}`}
                              className="block text-xs font-bold text-[var(--lg-text-primary)]"
                            >
                              Email Subject
                            </label>
                            <input
                              id={`subject-${step.uid}`}
                              type="text"
                              maxLength={200}
                              value={c.subject}
                              onChange={(e) =>
                                updateStepConfig<SendEmailConfig>(step.uid, {
                                  subject: e.target.value,
                                })
                              }
                              placeholder="Here is your guide, {name}!"
                              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                            />
                          </div>
                        </div>

                        {/* Variable Insertion Chips */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                            Insert Variable:
                          </span>
                          {availableVariables.map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => insertVariable(v)}
                              className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-[11px] font-semibold text-[var(--lg-text-primary)] transition hover:border-[#0f0f0f] hover:bg-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                            >
                              {`{${v}}`}
                            </button>
                          ))}
                        </div>

                        {/* Editor + Live Preview Grid */}
                        <div
                          className={`grid grid-cols-1 gap-5 ${
                            showPreview ? "lg:grid-cols-2" : ""
                          }`}
                        >
                          <div className="space-y-4">
                            {c.emailMode === "TEMPLATE" ? (
                              <>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                  <div className="space-y-1.5">
                                    <label
                                      htmlFor={`header-${step.uid}`}
                                      className="block text-xs font-bold text-[var(--lg-text-primary)]"
                                    >
                                      Header Title
                                    </label>
                                    <input
                                      id={`header-${step.uid}`}
                                      type="text"
                                      maxLength={120}
                                      value={c.headerTitle || ""}
                                      onChange={(e) =>
                                        updateStepConfig<SendEmailConfig>(
                                          step.uid,
                                          { headerTitle: e.target.value }
                                        )
                                      }
                                      placeholder="Your Resource Is Ready"
                                      className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                    />
                                  </div>

                                  <div className="space-y-1.5">
                                    <label
                                      htmlFor={`color-${step.uid}`}
                                      className="block text-xs font-bold text-[var(--lg-text-primary)]"
                                    >
                                      Brand Accent Color
                                    </label>
                                    <div className="flex items-center gap-2">
                                      <input
                                        id={`color-${step.uid}`}
                                        type="color"
                                        value={
                                          /^#[0-9a-fA-F]{6}$/.test(
                                            c.brandColor || ""
                                          )
                                            ? (c.brandColor as string)
                                            : "#1D4ED8"
                                        }
                                        onChange={(e) =>
                                          updateStepConfig<SendEmailConfig>(
                                            step.uid,
                                            { brandColor: e.target.value }
                                          )
                                        }
                                        className="h-11 w-12 shrink-0 cursor-pointer rounded-xl border border-[var(--lg-glass-border)] bg-white p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                      />
                                      <input
                                        type="text"
                                        aria-label="Brand color hex code"
                                        value={c.brandColor || ""}
                                        onChange={(e) =>
                                          updateStepConfig<SendEmailConfig>(
                                            step.uid,
                                            { brandColor: e.target.value }
                                          )
                                        }
                                        placeholder="#1D4ED8"
                                        className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                      />
                                    </div>
                                    <div className="flex flex-wrap gap-1 pt-1">
                                      {BRAND_COLOR_PRESETS.map((hex) => (
                                        <button
                                          key={hex}
                                          type="button"
                                          aria-label={`Set brand color ${hex}`}
                                          onClick={() =>
                                            updateStepConfig<SendEmailConfig>(
                                              step.uid,
                                              { brandColor: hex }
                                            )
                                          }
                                          className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-[var(--lg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                        >
                                          <span
                                            aria-hidden="true"
                                            style={{ backgroundColor: hex }}
                                            className={`block h-6 w-6 rounded-full border-2 ${
                                              c.brandColor?.toLowerCase() ===
                                              hex.toLowerCase()
                                                ? "border-[#fff100] ring-2 ring-[#0f0f0f]"
                                                : "border-white/80"
                                            }`}
                                          />
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </div>

                                <div className="space-y-1.5">
                                  <label
                                    htmlFor={`body-${step.uid}`}
                                    className="block text-xs font-bold text-[var(--lg-text-primary)]"
                                  >
                                    Email Body
                                  </label>
                                  <textarea
                                    id={`body-${step.uid}`}
                                    rows={4}
                                    maxLength={10000}
                                    value={c.body}
                                    onChange={(e) =>
                                      updateStepConfig<SendEmailConfig>(
                                        step.uid,
                                        { body: e.target.value }
                                      )
                                    }
                                    placeholder="Hey {name}, thanks for messaging us on Instagram..."
                                    className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3 text-xs leading-relaxed text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                  />
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                  <div className="space-y-1.5">
                                    <label
                                      htmlFor={`cta-label-${step.uid}`}
                                      className="block text-xs font-bold text-[var(--lg-text-primary)]"
                                    >
                                      CTA Button Label (optional)
                                    </label>
                                    <input
                                      id={`cta-label-${step.uid}`}
                                      type="text"
                                      maxLength={60}
                                      value={c.ctaLabel || ""}
                                      onChange={(e) =>
                                        updateStepConfig<SendEmailConfig>(
                                          step.uid,
                                          { ctaLabel: e.target.value }
                                        )
                                      }
                                      placeholder="Download Free Guide"
                                      className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                    />
                                  </div>
                                  <div className="space-y-1.5">
                                    <label
                                      htmlFor={`cta-url-${step.uid}`}
                                      className="block text-xs font-bold text-[var(--lg-text-primary)]"
                                    >
                                      CTA Button URL (https://)
                                    </label>
                                    <input
                                      id={`cta-url-${step.uid}`}
                                      type="url"
                                      value={c.ctaUrl || ""}
                                      onChange={(e) =>
                                        updateStepConfig<SendEmailConfig>(
                                          step.uid,
                                          { ctaUrl: e.target.value }
                                        )
                                      }
                                      placeholder="https://yourdomain.com/guide"
                                      className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                    />
                                  </div>
                                </div>

                                <div className="space-y-1.5">
                                  <label
                                    htmlFor={`footer-${step.uid}`}
                                    className="block text-xs font-bold text-[var(--lg-text-primary)]"
                                  >
                                    Footer Text (optional)
                                  </label>
                                  <input
                                    id={`footer-${step.uid}`}
                                    type="text"
                                    maxLength={300}
                                    value={c.footerText || ""}
                                    onChange={(e) =>
                                      updateStepConfig<SendEmailConfig>(
                                        step.uid,
                                        { footerText: e.target.value }
                                      )
                                    }
                                    placeholder="Sent because you requested our link on Instagram."
                                    className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                  />
                                </div>
                              </>
                            ) : (
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <label
                                    htmlFor={`html-${step.uid}`}
                                    className="flex items-center gap-1.5 text-xs font-bold text-[var(--lg-text-primary)]"
                                  >
                                    <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Custom HTML Email Body
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateStepConfig<SendEmailConfig>(
                                        step.uid,
                                        { htmlBody: STARTER_HTML_EMAIL }
                                      )
                                    }
                                    className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-[11px] font-bold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                  >
                                    Insert Starter HTML
                                  </button>
                                </div>
                                <textarea
                                  id={`html-${step.uid}`}
                                  rows={11}
                                  maxLength={50000}
                                  value={c.htmlBody || ""}
                                  onChange={(e) =>
                                    updateStepConfig<SendEmailConfig>(
                                      step.uid,
                                      { htmlBody: e.target.value }
                                    )
                                  }
                                  placeholder="<html><body>...</body></html>"
                                  className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3 font-mono text-xs leading-relaxed text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                                />
                              </div>
                            )}

                            <div className="space-y-1.5">
                              <label
                                htmlFor={`fallback-${step.uid}`}
                                className="block text-xs font-bold text-[var(--lg-text-primary)]"
                              >
                                Fallback DM Message (if email is missing or SMTP fails)
                              </label>
                              <input
                                id={`fallback-${step.uid}`}
                                type="text"
                                maxLength={1000}
                                value={c.fallbackDmMessage || ""}
                                onChange={(e) =>
                                  updateStepConfig<SendEmailConfig>(step.uid, {
                                    fallbackDmMessage: e.target.value,
                                  })
                                }
                                placeholder="Couldn't reach your inbox — here's your link directly!"
                                className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                              />
                            </div>
                          </div>

                          {showPreview && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                                  Live Sandboxed Email Preview
                                </span>
                                <span className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                                  Scripts blocked
                                </span>
                              </div>
                              <iframe
                                title="Email preview"
                                sandbox=""
                                srcDoc={previewHtml}
                                className="h-[300px] w-full rounded-xl border border-[var(--lg-glass-border)] bg-white"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {step.stepType === "MESSAGE" && (() => {
                    const c = step.config as MessageConfig;
                    return (
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label
                            htmlFor={`msg-${step.uid}`}
                            className="block text-xs font-bold text-[var(--lg-text-primary)]"
                          >
                            Follow-up DM Text
                          </label>
                          <textarea
                            id={`msg-${step.uid}`}
                            rows={3}
                            maxLength={1000}
                            value={c.text}
                            onChange={(e) =>
                              updateStepConfig<MessageConfig>(step.uid, {
                                text: e.target.value,
                              })
                            }
                            placeholder="Just sent the guide to {email}!"
                            className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3 text-xs leading-relaxed text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <label
                              htmlFor={`msg-btn-title-${step.uid}`}
                              className="block text-xs font-bold text-[var(--lg-text-primary)]"
                            >
                              Button Title (optional, max 20 chars)
                            </label>
                            <input
                              id={`msg-btn-title-${step.uid}`}
                              type="text"
                              maxLength={20}
                              value={c.buttonTitle || ""}
                              onChange={(e) =>
                                updateStepConfig<MessageConfig>(step.uid, {
                                  buttonTitle: e.target.value,
                                })
                              }
                              placeholder="Open Link"
                              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label
                              htmlFor={`msg-btn-url-${step.uid}`}
                              className="block text-xs font-bold text-[var(--lg-text-primary)]"
                            >
                              Button URL (optional)
                            </label>
                            <input
                              id={`msg-btn-url-${step.uid}`}
                              type="url"
                              value={c.buttonUrl || ""}
                              onChange={(e) =>
                                updateStepConfig<MessageConfig>(step.uid, {
                                  buttonUrl: e.target.value,
                                })
                              }
                              placeholder="https://yourdomain.com"
                              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {step.stepType === "DELAY" && (() => {
                    const c = step.config as DelayConfig;
                    return (
                      <div className="space-y-3">
                        <div className="max-w-xs space-y-1.5">
                          <label
                            htmlFor={`delay-${step.uid}`}
                            className="block text-xs font-bold text-[var(--lg-text-primary)]"
                          >
                            Wait Duration (minutes, max 1440)
                          </label>
                          <input
                            id={`delay-${step.uid}`}
                            type="number"
                            min={0}
                            max={1440}
                            value={c.delayMinutes}
                            onChange={(e) =>
                              updateStepConfig<DelayConfig>(step.uid, {
                                delayMinutes: Math.max(
                                  0,
                                  Math.min(1440, Number(e.target.value) || 0)
                                ),
                              })
                            }
                            className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { label: "5 min", value: 5 },
                            { label: "30 min", value: 30 },
                            { label: "1 hour", value: 60 },
                            { label: "12 hours", value: 720 },
                          ].map((preset) => (
                            <button
                              key={preset.value}
                              type="button"
                              onClick={() =>
                                updateStepConfig<DelayConfig>(step.uid, {
                                  delayMinutes: preset.value,
                                })
                              }
                              className={`min-h-[44px] rounded-full px-3.5 font-mono text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] ${
                                c.delayMinutes === preset.value
                                  ? "bg-[#0f0f0f] text-white"
                                  : "border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-secondary)] hover:border-[#0f0f0f]"
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {step.stepType === "WEBHOOK" && (() => {
                    const c = step.config as WebhookConfig;
                    return (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-1.5">
                          <label
                            htmlFor={`webhook-url-${step.uid}`}
                            className="block text-xs font-bold text-[var(--lg-text-primary)]"
                          >
                            Webhook Endpoint URL (https://)
                          </label>
                          <input
                            id={`webhook-url-${step.uid}`}
                            type="url"
                            value={c.url}
                            onChange={(e) =>
                              updateStepConfig<WebhookConfig>(step.uid, {
                                url: e.target.value,
                              })
                            }
                            placeholder="https://hooks.zapier.com/hooks/catch/..."
                            className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label
                            htmlFor={`webhook-secret-${step.uid}`}
                            className="block text-xs font-bold text-[var(--lg-text-primary)]"
                          >
                            Signing Secret (optional)
                          </label>
                          <input
                            id={`webhook-secret-${step.uid}`}
                            type="password"
                            autoComplete="off"
                            value={c.secret || ""}
                            onChange={(e) =>
                              updateStepConfig<WebhookConfig>(step.uid, {
                                secret: e.target.value,
                              })
                            }
                            placeholder="HMAC-SHA256 secret"
                            className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {step.stepType !== "WAIT_FOR_INPUT" &&
                    step.stepType !== "SEND_EMAIL" &&
                    step.stepType !== "MESSAGE" &&
                    step.stepType !== "DELAY" &&
                    step.stepType !== "WEBHOOK" && (
                      <p className="text-xs text-[var(--lg-text-muted)]">
                        Existing <span className="font-mono font-semibold">{step.stepType}</span>{" "}
                        step preserved automatically when saving.
                      </p>
                    )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
