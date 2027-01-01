"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  MessageSquare,
  Monitor,
  Palette,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  UserPlus,
  Webhook,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellyTabs from "@/components/ui/JellyTabs";
import { fetchCachedJson, peekCachedJson } from "@/lib/clientCache";
import {
  buildStarterCustomHtml,
  EMAIL_TEMPLATE_PRESETS,
  EMAIL_TEMPLATE_STYLES,
  escapeHtml,
  renderEmailTemplateHtml,
  sanitizeBrandColor,
  type EmailTemplatePreset,
  type EmailTemplateStyle,
  type SavedEmailTemplate,
} from "@/lib/emailTemplates";
import { TemplateMiniWireframe } from "./LeadEmailBuilderCard";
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
  templateStyle?: EmailTemplateStyle;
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
  { label: "Creator Cobalt", hex: "#1D4ED8" },
  { label: "Espresso Ink", hex: "#161412" },
  { label: "Forest Mint", hex: "#15803D" },
  { label: "Amber Launch", hex: "#B45309" },
  { label: "Berry Rose", hex: "#BE123C" },
  { label: "Royal Violet", hex: "#6D28D9" },
] as const;

const FIELD_OPTIONS: Array<{ value: WaitField; label: string }> = [
  { value: "email", label: "Email Address (email)" },
  { value: "phone", label: "Phone Number (phone)" },
  { value: "name", label: "Full Name (name)" },
  { value: "text", label: "Free Text Reply (text)" },
  { value: "custom", label: "Custom Field (company, budget...)" },
];

let uidCounter = 1;
function nextUid() {
  uidCounter += 1;
  return `seq_${Date.now()}_${uidCounter}`;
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
    const interpolated = interpolatePreviewVars(raw, sampleVars, true);
    if (/scrollbar-width/i.test(interpolated)) return interpolated;
    const scrollbarStyle = `<style>html,body{scrollbar-width:thin;scrollbar-color:#d4d4d8 transparent;}body::-webkit-scrollbar{width:6px;height:6px;}body::-webkit-scrollbar-thumb{background:#d4d4d8;border-radius:999px;}body::-webkit-scrollbar-track{background:transparent;}</style>`;
    return /<\/head>/i.test(interpolated)
      ? interpolated.replace(/<\/head>/i, `${scrollbarStyle}</head>`)
      : `${scrollbarStyle}${interpolated}`;
  }

  return renderEmailTemplateHtml({
    templateStyle: cfg.templateStyle || "creator-drop",
    headerTitle: interpolatePreviewVars(
      cfg.headerTitle?.trim() || cfg.subject || "Your Message",
      sampleVars,
      false
    ),
    brandColor: cfg.brandColor,
    subject: interpolatePreviewVars(
      cfg.subject?.trim() || "Your message from cylrcDM Studio",
      sampleVars,
      false
    ),
    body: interpolatePreviewVars(cfg.body || "", sampleVars, false),
    ctaLabel: interpolatePreviewVars(cfg.ctaLabel || "", sampleVars, false),
    ctaUrl: interpolatePreviewVars(cfg.ctaUrl || "", sampleVars, false),
    footerText: interpolatePreviewVars(cfg.footerText || "", sampleVars, false),
    preview: true,
  });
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
    case "SEND_EMAIL": {
      const preset = EMAIL_TEMPLATE_PRESETS[0];
      return {
        uid,
        stepType: "SEND_EMAIL",
        config: {
          emailMode: "TEMPLATE",
          templateStyle: preset.id,
          toField: "email",
          subject: preset.defaultSubject,
          body: preset.defaultBody,
          htmlBody: "",
          headerTitle: preset.defaultHeaderTitle,
          brandColor: preset.defaultBrandColor,
          ctaLabel: preset.defaultCtaLabel,
          ctaUrl: preset.defaultCtaUrl,
          footerText: preset.defaultFooterText,
          fallbackDmMessage:
            "I couldn't deliver the email just now — reply with your email and I'll resend it!",
        },
      };
    }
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
  const [previewViewportByUid, setPreviewViewportByUid] = useState<
    Record<string, "desktop" | "mobile">
  >({});
  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [savedTemplates, setSavedTemplates] = useState<SavedEmailTemplate[]>([]);
  const [saveTplUid, setSaveTplUid] = useState<string | null>(null);
  const [tplNameDraft, setTplNameDraft] = useState("");
  const [savingTpl, setSavingTpl] = useState(false);

  const selectedAccountId = useMemo(
    () => rules.find((r) => r.id === selectedRuleId)?.accountId || "",
    [rules, selectedRuleId]
  );

  useEffect(() => {
    if (!selectedAccountId) {
      setSavedTemplates([]);
      return;
    }
    const controller = new AbortController();
    fetch(
      `/api/email-templates?accountId=${encodeURIComponent(selectedAccountId)}`,
      { signal: controller.signal }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.templates)) {
          setSavedTemplates(data.templates);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [selectedAccountId]);

  const handleSaveSeqTemplate = async (cfg: SendEmailConfig) => {
    const cleanName = tplNameDraft.trim();
    if (!cleanName || !selectedAccountId) return;
    setSavingTpl(true);
    try {
      const res = await fetch("/api/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          name: cleanName,
          emailMode: cfg.emailMode,
          templateStyle: cfg.templateStyle || "creator-drop",
          brandColor: cfg.brandColor || "#1D4ED8",
          subject: cfg.subject || "",
          headerTitle: cfg.headerTitle || "",
          body: cfg.body || "",
          ctaLabel: cfg.ctaLabel || "",
          ctaUrl: cfg.ctaUrl || "",
          footerText: cfg.footerText || "",
          htmlBody: cfg.emailMode === "HTML" ? cfg.htmlBody || "" : "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data?.templates)) {
        setSavedTemplates(data.templates);
        setSaveTplUid(null);
        setTplNameDraft("");
        setBanner({ type: "ok", text: `Saved "${cleanName}" to My Templates.` });
      }
    } finally {
      setSavingTpl(false);
    }
  };

  const handleDeleteSeqTemplate = async (id: string) => {
    if (!selectedAccountId) return;
    const res = await fetch(
      `/api/email-templates?accountId=${encodeURIComponent(selectedAccountId)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data?.templates)) {
      setSavedTemplates(data.templates);
    }
  };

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
              const rawStyle =
                typeof cfg.templateStyle === "string" &&
                (EMAIL_TEMPLATE_STYLES as readonly string[]).includes(
                  cfg.templateStyle
                )
                  ? (cfg.templateStyle as EmailTemplateStyle)
                  : "creator-drop";
              return {
                uid: nextUid(),
                stepType: "SEND_EMAIL",
                config: {
                  emailMode:
                    cfg.emailMode === "HTML" ? "HTML" : ("TEMPLATE" as EmailMode),
                  templateStyle: rawStyle,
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
        templateStyle: "creator-drop",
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
              templateStyle: c.templateStyle || "creator-drop",
              toField: c.toField.trim() || "email",
              subject: c.subject.trim(),
              body: c.body || "",
              htmlBody: c.htmlBody || "",
              headerTitle: c.headerTitle?.trim() || null,
              brandColor: sanitizeBrandColor(c.brandColor),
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
      <div className="flex flex-wrap items-start justify-between gap-3 md:flex-nowrap md:items-center">
        <div className="min-w-0 flex-1">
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
          className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-xs font-bold text-[var(--lg-text-primary)] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] md:min-h-[40px]"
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
              className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#fff100] px-4 text-xs font-bold text-[#0f0f0f] transition-colors hover:bg-[#0f0f0f] hover:text-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              1-Click: DM → Email Lead Magnet
            </button>

            <button
              type="button"
              disabled={!selectedRuleId || saving}
              onClick={handleSaveSequence}
              className="lg-prominent inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 font-mono text-xs font-bold uppercase tracking-[0.04em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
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
            className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Ask Lead Question
          </button>
          <button
            type="button"
            disabled={!selectedRuleId}
            onClick={() => addStep("SEND_EMAIL")}
            className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Send Email (SMTP)
          </button>
          <button
            type="button"
            disabled={!selectedRuleId}
            onClick={() => addStep("MESSAGE")}
            className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Follow-up DM
          </button>
          <button
            type="button"
            disabled={!selectedRuleId}
            onClick={() => addStep("DELAY")}
            className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Wait Delay
          </button>
          <button
            type="button"
            disabled={!selectedRuleId}
            onClick={() => addStep("WEBHOOK")}
            className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:opacity-50"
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
                    const previewViewport =
                      previewViewportByUid[step.uid] ?? "desktop";
                    const previewHtml = buildEmailPreviewHtml(c, sampleVars);
                    const activeTemplateStyle =
                      c.templateStyle || "creator-drop";
                    const activePreset =
                      EMAIL_TEMPLATE_PRESETS.find(
                        (p) => p.id === activeTemplateStyle
                      ) || EMAIL_TEMPLATE_PRESETS[0];

                    const applyTemplatePreset = (
                      preset: EmailTemplatePreset,
                      replaceCopy: boolean
                    ) => {
                      const isUsingAnyPresetBody = EMAIL_TEMPLATE_PRESETS.some(
                        (p) => p.defaultBody.trim() === (c.body || "").trim()
                      );
                      const shouldReplaceCopy =
                        replaceCopy ||
                        isUsingAnyPresetBody ||
                        !(c.body || "").trim();

                      if (shouldReplaceCopy) {
                        updateStepConfig<SendEmailConfig>(step.uid, {
                          templateStyle: preset.id,
                          brandColor: preset.defaultBrandColor,
                          subject: preset.defaultSubject,
                          headerTitle: preset.defaultHeaderTitle,
                          body: preset.defaultBody,
                          ctaLabel: preset.defaultCtaLabel,
                          ctaUrl:
                            (c.ctaUrl || "").trim() || preset.defaultCtaUrl,
                          footerText: preset.defaultFooterText,
                        });
                      } else {
                        updateStepConfig<SendEmailConfig>(step.uid, {
                          templateStyle: preset.id,
                          brandColor: preset.defaultBrandColor,
                        });
                      }
                    };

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
                            className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:border-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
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
                                {/* My Saved Templates (Reusable across automations) */}
                                {selectedAccountId && (
                                  <div className="space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                                        My Saved Templates ({savedTemplates.length})
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSaveTplUid(
                                            saveTplUid === step.uid
                                              ? null
                                              : step.uid
                                          )
                                        }
                                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2.5 text-[11px] font-semibold text-[#1D4ED8] hover:border-[#1D4ED8]"
                                      >
                                        <BookmarkPlus
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                        Save as My Template
                                      </button>
                                    </div>
                                    {saveTplUid === step.uid && (
                                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#1D4ED8]/30 bg-[var(--lg-surface)] p-2.5">
                                        <input
                                          type="text"
                                          maxLength={60}
                                          value={tplNameDraft}
                                          onChange={(e) =>
                                            setTplNameDraft(e.target.value)
                                          }
                                          placeholder="Template name..."
                                          className="h-9 min-w-[140px] flex-1 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                                        />
                                        <button
                                          type="button"
                                          disabled={
                                            savingTpl || !tplNameDraft.trim()
                                          }
                                          onClick={() =>
                                            void handleSaveSeqTemplate(c)
                                          }
                                          className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 text-xs font-semibold text-white disabled:opacity-50"
                                        >
                                          Save
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSaveTplUid(null);
                                            setTplNameDraft("");
                                          }}
                                          className="inline-flex h-9 items-center rounded-lg border border-[var(--lg-glass-border)] px-2.5 text-xs text-[var(--lg-text-muted)]"
                                        >
                                          Cancel
                                        </button>
                                      </div>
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
                                              onClick={() =>
                                                updateStepConfig<SendEmailConfig>(
                                                  step.uid,
                                                  {
                                                    emailMode: tpl.emailMode,
                                                    templateStyle:
                                                      tpl.templateStyle,
                                                    brandColor: tpl.brandColor,
                                                    subject: tpl.subject,
                                                    headerTitle: tpl.headerTitle,
                                                    body: tpl.body,
                                                    ctaLabel: tpl.ctaLabel,
                                                    ctaUrl: tpl.ctaUrl,
                                                    footerText: tpl.footerText,
                                                    htmlBody: tpl.htmlBody,
                                                  }
                                                )
                                              }
                                              className="min-w-0 flex-1 text-left"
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
                                              onClick={() =>
                                                void handleDeleteSeqTemplate(
                                                  tpl.id
                                                )
                                              }
                                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--lg-text-muted)] hover:bg-[#fef2f2] hover:text-[#b91c1c]"
                                            >
                                              <Trash2
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                              />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* 2x2 Pre-Built Template Picker */}
                                <div className="space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                                      Pre-Built Templates
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        applyTemplatePreset(activePreset, true)
                                      }
                                      className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-[11px] font-semibold text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                                    >
                                      Apply sample copy
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {EMAIL_TEMPLATE_PRESETS.map((preset) => {
                                      const selected =
                                        activeTemplateStyle === preset.id;
                                      return (
                                        <button
                                          key={preset.id}
                                          type="button"
                                          aria-pressed={selected}
                                          onClick={() =>
                                            applyTemplatePreset(preset, false)
                                          }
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
                                                    c.brandColor,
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

                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                                      <Palette
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                      Brand Color
                                    </span>
                                    <span className="font-mono text-[11px] font-semibold text-[var(--lg-text-muted)]">
                                      {sanitizeBrandColor(c.brandColor)}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <label
                                      className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] transition hover:border-[#1D4ED8]/50 focus-within:ring-2 focus-within:ring-[#1D4ED8]"
                                      title="Pick custom brand color"
                                    >
                                      <span className="sr-only">
                                        Pick custom brand color
                                      </span>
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
                                            backgroundColor: sanitizeBrandColor(
                                              c.brandColor
                                            ),
                                          }}
                                        />
                                      </span>
                                      <input
                                        type="color"
                                        value={sanitizeBrandColor(c.brandColor)}
                                        onChange={(e) =>
                                          updateStepConfig<SendEmailConfig>(
                                            step.uid,
                                            { brandColor: e.target.value }
                                          )
                                        }
                                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                      />
                                    </label>
                                    {BRAND_COLOR_PRESETS.map((swatch) => {
                                      const active =
                                        sanitizeBrandColor(
                                          c.brandColor
                                        ).toLowerCase() ===
                                        swatch.hex.toLowerCase();
                                      return (
                                        <button
                                          key={swatch.hex}
                                          type="button"
                                          aria-label={`Set brand color to ${swatch.label}`}
                                          aria-pressed={active}
                                          onClick={() =>
                                            updateStepConfig<SendEmailConfig>(
                                              step.uid,
                                              { brandColor: swatch.hex }
                                            )
                                          }
                                          className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                                            active
                                              ? "border-[#1D4ED8] bg-[var(--lg-surface)] ring-2 ring-[#1D4ED8]/25"
                                              : "border-[var(--lg-glass-border)] bg-[var(--lg-surface)] hover:border-[#1D4ED8]/50"
                                          }`}
                                        >
                                          <span
                                            className="flex h-6 w-6 items-center justify-center rounded-full border border-black/15"
                                            style={{
                                              backgroundColor: swatch.hex,
                                            }}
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
                                        {
                                          htmlBody: buildStarterCustomHtml({
                                            templateStyle:
                                              c.templateStyle || "creator-drop",
                                            headerTitle:
                                              c.headerTitle || undefined,
                                            brandColor:
                                              c.brandColor || undefined,
                                            subject: c.subject,
                                            body: c.body,
                                            ctaLabel: c.ctaLabel || undefined,
                                            ctaUrl: c.ctaUrl || undefined,
                                            footerText:
                                              c.footerText || undefined,
                                          }),
                                        }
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
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--lg-text-muted)]">
                                    Live Email Preview
                                  </p>
                                  <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                                    {interpolatePreviewVars(
                                      c.subject.trim() ||
                                        "Your message from cylrcDM Studio",
                                      sampleVars,
                                      false
                                    )}
                                  </p>
                                </div>
                                <JellyTabs<"desktop" | "mobile">
                                  ariaLabel="Email preview viewport width"
                                  value={previewViewport}
                                  onChange={(mode) =>
                                    setPreviewViewportByUid((prev) => ({
                                      ...prev,
                                      [step.uid]: mode,
                                    }))
                                  }
                                  size="sm"
                                  variant="light"
                                  items={[
                                    {
                                      value: "desktop",
                                      label: (
                                        <>
                                          <Monitor
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                          />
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
                                    title="Email preview"
                                    sandbox=""
                                    srcDoc={previewHtml}
                                    className="block h-[400px] w-full border-0 bg-white"
                                  />
                                </div>
                              </div>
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
