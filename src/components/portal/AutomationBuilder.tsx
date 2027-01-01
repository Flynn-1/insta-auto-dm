"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Clock,
  Eye,
  EyeOff,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Link2,
  MessageSquare,
  Plus,
  Trash2,
  UserPlus,
  Video,
  Webhook,
} from "lucide-react";
import {
  TRIGGER_TYPE_OPTIONS,
  type Account,
  type AutomationStepItem,
  type MediaItem,
  type RuleFormValues,
  type StepType,
  type TriggerType,
} from "./types";

type BuilderStepType = Exclude<StepType, "CONDITION">;

const ADDABLE_STEP_TYPES: Array<{
  type: BuilderStepType;
  label: string;
  hint: string;
}> = [
  { type: "MESSAGE", label: "Send message", hint: "Follow-up DM with optional button" },
  { type: "QUICK_REPLY", label: "Quick replies", hint: "Up to 13 tappable options" },
  { type: "DELAY", label: "Wait / delay", hint: "Pause before next step" },
  { type: "WAIT_FOR_INPUT", label: "Ask for input", hint: "Capture email, phone, or text" },
  { type: "FOLLOW_UP_NUDGE", label: "Follow-up nudge", hint: "Only sends if link unclicked" },
  { type: "WEBHOOK", label: "Webhook call", hint: "POST lead data to external URL" },
];

const STEP_LABELS: Record<StepType, string> = {
  MESSAGE: "Send message",
  QUICK_REPLY: "Quick replies",
  DELAY: "Wait / delay",
  WAIT_FOR_INPUT: "Ask for input",
  CONDITION: "Condition",
  WEBHOOK: "Webhook call",
  FOLLOW_UP_NUDGE: "Follow-up nudge",
};

function previewText(text: string): string {
  return text.replace(/\{username\}/gi, "@maya.studio");
}

function splitDmVariants(text: string): string[] {
  const parts = text
    .split(/\r?\n---\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text];
}

function makeDefaultStep(stepType: BuilderStepType, order: number): AutomationStepItem {
  switch (stepType) {
    case "MESSAGE":
      return {
        order,
        stepType,
        config: {
          text: "Here's one more helpful tip, {username}!",
          buttonTitle: "",
          buttonUrl: "",
        },
      };
    case "QUICK_REPLY":
      return {
        order,
        stepType,
        config: {
          text: "Which topic helps you most right now?",
          quickReplies: [
            { title: "Growth tips", payload: "growth_tips" },
            { title: "Templates", payload: "templates" },
          ],
        },
      };
    case "DELAY":
      return {
        order,
        stepType,
        config: { delayMinutes: 30 },
      };
    case "WAIT_FOR_INPUT":
      return {
        order,
        stepType,
        config: {
          field: "email",
          prompt: "Drop your best email address and I'll send the bonus PDF:",
          invalidPrompt: "Hmm, that doesn't look like a valid email. Try again?",
        },
      };
    case "FOLLOW_UP_NUDGE":
      return {
        order,
        stepType,
        config: {
          delayMinutes: 120,
          message: "Hey {username}, just checking in — did you get a chance to open the link?",
          buttonTitle: "",
          buttonUrl: "",
        },
      };
    case "WEBHOOK":
      return {
        order,
        stepType,
        config: { url: "", secret: "" },
      };
  }
}

function normalizeStepsForSave(steps: AutomationStepItem[]): AutomationStepItem[] {
  return steps.map((step, order) => {
    const cfg = step.config || {};
    if (step.stepType === "MESSAGE") {
      return {
        order,
        stepType: "MESSAGE",
        config: {
          text: String(cfg.text ?? "").trim(),
          buttonTitle: String(cfg.buttonTitle ?? "").trim() || null,
          buttonUrl: String(cfg.buttonUrl ?? "").trim() || null,
        },
      };
    }
    if (step.stepType === "QUICK_REPLY") {
      const rawReplies = Array.isArray(cfg.quickReplies) ? cfg.quickReplies : [];
      const quickReplies = rawReplies
        .map((item) => {
          const rec = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
          const title = String(rec.title ?? "").trim().slice(0, 20);
          const payload =
            String(rec.payload ?? "").trim() ||
            title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") ||
            "option";
          return { title, payload: payload.slice(0, 1000) };
        })
        .filter((item) => item.title.length > 0)
        .slice(0, 13);
      return {
        order,
        stepType: "QUICK_REPLY",
        config: {
          text: String(cfg.text ?? "").trim(),
          quickReplies,
        },
      };
    }
    if (step.stepType === "DELAY") {
      const mins = Math.max(0, Math.min(1440, Math.round(Number(cfg.delayMinutes) || 0)));
      return { order, stepType: "DELAY", config: { delayMinutes: mins } };
    }
    if (step.stepType === "WAIT_FOR_INPUT") {
      const field =
        cfg.field === "phone" || cfg.field === "text" ? cfg.field : "email";
      const invalidPrompt = String(cfg.invalidPrompt ?? "").trim();
      return {
        order,
        stepType: "WAIT_FOR_INPUT",
        config: {
          field,
          prompt: String(cfg.prompt ?? "").trim(),
          ...(invalidPrompt ? { invalidPrompt } : {}),
        },
      };
    }
    if (step.stepType === "FOLLOW_UP_NUDGE") {
      const mins = Math.max(0, Math.min(1440, Math.round(Number(cfg.delayMinutes) || 0)));
      return {
        order,
        stepType: "FOLLOW_UP_NUDGE",
        config: {
          delayMinutes: mins,
          message: String(cfg.message ?? "").trim(),
          buttonTitle: String(cfg.buttonTitle ?? "").trim() || null,
          buttonUrl: String(cfg.buttonUrl ?? "").trim() || null,
        },
      };
    }
    if (step.stepType === "WEBHOOK") {
      return {
        order,
        stepType: "WEBHOOK",
        config: {
          url: String(cfg.url ?? "").trim(),
          secret: String(cfg.secret ?? "").trim() || null,
        },
      };
    }
    return { order, stepType: step.stepType, config: cfg };
  });
}

function getStepSummary(step: AutomationStepItem): string {
  const cfg = step.config || {};
  switch (step.stepType) {
    case "MESSAGE":
      return String(cfg.text || "Follow-up message");
    case "QUICK_REPLY": {
      const count = Array.isArray(cfg.quickReplies) ? cfg.quickReplies.length : 0;
      return `${String(cfg.text || "Quick reply prompt")} (${count} options)`;
    }
    case "DELAY":
      return `Wait ${Number(cfg.delayMinutes) || 0} min`;
    case "WAIT_FOR_INPUT":
      return `Collect ${String(cfg.field || "email")}`;
    case "FOLLOW_UP_NUDGE":
      return `Nudge after ${Number(cfg.delayMinutes) || 0} min if unclicked`;
    case "WEBHOOK":
      return String(cfg.url || "Webhook URL");
    case "CONDITION":
      return `If ${String(cfg.field || "field")} = ${String(cfg.equals || "")}`;
  }
}

export default function AutomationBuilder({
  initialValues,
  editingRuleId,
  media,
  selectedAccount,
  saving,
  onSave,
  onCancel,
}: {
  initialValues: RuleFormValues;
  editingRuleId: string | null;
  media: MediaItem[];
  selectedAccount?: Account;
  saving: boolean;
  onSave: (values: RuleFormValues, steps: AutomationStepItem[]) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<RuleFormValues>(initialValues);
  const [showButton2, setShowButton2] = useState(
    Boolean(initialValues.button2Title || initialValues.button2Url)
  );
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [previewVariantIdx, setPreviewVariantIdx] = useState(0);

  // Multi-step flow builder state
  const [steps, setSteps] = useState<AutomationStepItem[]>([]);
  const [stepsLoading, setStepsLoading] = useState(false);
  const [stepsLoadError, setStepsLoadError] = useState<string | null>(null);
  const [newStepType, setNewStepType] = useState<BuilderStepType>("MESSAGE");

  const dmTextareaRef = useRef<HTMLTextAreaElement>(null);
  const prevEditingRuleIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const prevEditingRuleId = prevEditingRuleIdRef.current;
    prevEditingRuleIdRef.current = editingRuleId;
    if (!editingRuleId) {
      setSteps([]);
      setStepsLoadError(null);
      return;
    }
    // Preserve unsaved steps when a newly created rule receives its ID after a step-save failure
    if (prevEditingRuleId === null) {
      return;
    }
    let cancelled = false;
    setStepsLoading(true);
    setStepsLoadError(null);
    fetch(`/api/rules/${encodeURIComponent(editingRuleId)}/steps`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load flow steps.");
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const rows = Array.isArray(data?.steps) ? data.steps : [];
        const parsed: AutomationStepItem[] = rows.map(
          (row: Record<string, unknown>, idx: number) => {
            let config: Record<string, unknown> = {};
            if (row.config && typeof row.config === "object" && !Array.isArray(row.config)) {
              config = row.config as Record<string, unknown>;
            } else if (typeof row.configJson === "string") {
              try {
                const json = JSON.parse(row.configJson);
                if (json && typeof json === "object" && !Array.isArray(json)) {
                  config = json as Record<string, unknown>;
                }
              } catch {
                config = {};
              }
            }
            return {
              id: typeof row.id === "string" ? row.id : undefined,
              order: typeof row.order === "number" ? row.order : idx,
              stepType: String(row.stepType || "MESSAGE") as StepType,
              config,
            };
          }
        );
        setSteps(parsed.sort((a, b) => a.order - b.order));
      })
      .catch(() => {
        if (!cancelled) setStepsLoadError("Unable to load saved flow steps.");
      })
      .finally(() => {
        if (!cancelled) setStepsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editingRuleId]);

  const update = <K extends keyof RuleFormValues>(
    key: K,
    value: RuleFormValues[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const insertUsernameToken = () => {
    const el = dmTextareaRef.current;
    if (!el) {
      update("dmMessage", `${form.dmMessage} {username}`.trimStart());
      return;
    }
    const start = el.selectionStart ?? form.dmMessage.length;
    const end = el.selectionEnd ?? form.dmMessage.length;
    const next =
      form.dmMessage.slice(0, start) +
      "{username}" +
      form.dmMessage.slice(end);
    update("dmMessage", next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + "{username}".length;
      el.setSelectionRange(pos, pos);
    });
  };

  const addStep = (typeToAdd: BuilderStepType = newStepType) => {
    setSteps((prev) => [...prev, makeDefaultStep(typeToAdd, prev.length)]);
  };

  const removeStep = (index: number) => {
    setSteps((prev) =>
      prev.filter((_, i) => i !== index).map((s, order) => ({ ...s, order }))
    );
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setSteps((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next.map((s, order) => ({ ...s, order }));
    });
  };

  const updateStepConfig = (index: number, patch: Record<string, unknown>) => {
    setSteps((prev) =>
      prev.map((step, i) =>
        i === index ? { ...step, config: { ...step.config, ...patch } } : step
      )
    );
  };

  const isFacebook = selectedAccount?.platform === "FACEBOOK";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(
      isFacebook ? { ...form, requireFollow: false } : form,
      normalizeStepsForSave(steps)
    );
  };

  const replyLines = form.publicReplyText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const dmVariants = splitDmVariants(form.dmMessage);
  const safeVariantIdx = Math.min(previewVariantIdx, dmVariants.length - 1);
  const activePreviewMessage = dmVariants[safeVariantIdx] || "";
  const isKeywordOptionalTrigger =
    form.triggerType === "WELCOME" || form.triggerType === "DEFAULT_FALLBACK";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted transition hover:bg-surface-hover hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to automations
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {selectedAccount && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-ink hairline-border">
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  isFacebook
                    ? "bg-[#EFF6FF] text-[#1D4ED8]"
                    : "bg-[#FCE7F3] text-[#9D174D]"
                }`}
              >
                {isFacebook ? "FB" : "IG"}
              </span>
              @{selectedAccount.username}
            </span>
          )}
          <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
            {editingRuleId ? "Editing rule" : "New automation"}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <form
          onSubmit={handleSubmit}
          className="hairline-border card-elevation space-y-5 rounded-2xl bg-surface p-4 sm:p-6 lg:col-span-7"
        >
          {/* Step 1: Basics + Trigger + Cooldown */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="builder-name"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Automation name
              </label>
              <input
                id="builder-name"
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Reel Freebie Link"
                className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3.5 text-sm text-ink placeholder:text-stone-400"
              />
            </div>

            <div>
              <label
                htmlFor="builder-trigger"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Trigger type
              </label>
              <select
                id="builder-trigger"
                value={form.triggerType}
                onChange={(e) =>
                  update("triggerType", e.target.value as TriggerType)
                }
                className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
              >
                {TRIGGER_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="builder-cooldown"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Cooldown (hours)
              </label>
              <input
                id="builder-cooldown"
                type="number"
                min={0}
                max={720}
                step={1}
                value={form.cooldownHours}
                onChange={(e) =>
                  update(
                    "cooldownHours",
                    Math.max(0, Math.min(720, Math.round(Number(e.target.value) || 0)))
                  )
                }
                className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3.5 font-mono text-sm tabular-nums text-ink"
              />
              <p className="mt-1 text-[11px] text-muted">
                0 = no cooldown per user
              </p>
            </div>

            <div>
              <label
                htmlFor="builder-match"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Match mode
              </label>
              <select
                id="builder-match"
                value={form.matchMode}
                onChange={(e) =>
                  update(
                    "matchMode",
                    e.target.value as "CONTAINS" | "EXACT" | "ANY"
                  )
                }
                className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
              >
                <option value="CONTAINS">Contains keyword</option>
                <option value="EXACT">Exact match</option>
                <option value="ANY">Any text</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="builder-keywords"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Keywords
              </label>
              <input
                id="builder-keywords"
                disabled={form.matchMode === "ANY"}
                value={form.keywords}
                onChange={(e) => update("keywords", e.target.value)}
                placeholder="link, guide, pdf"
                className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3.5 text-sm text-ink disabled:opacity-50"
              />
              <p className="mt-1 text-[11px] text-muted">
                {isKeywordOptionalTrigger
                  ? "Optional for this trigger type"
                  : "Comma-separated"}
              </p>
            </div>
          </div>

          {/* Visual Post / Reel Picker */}
          {form.triggerType === "COMMENT" && (
            <div>
              <p className="mb-2 text-sm font-medium text-ink">
                Target post or Reel
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => update("mediaId", "ALL")}
                  className={`flex min-h-[60px] items-center gap-3 rounded-xl border p-3 text-left transition ${
                    form.mediaId === "ALL"
                      ? "border-[#111827] bg-canvas ring-1 ring-[#111827]"
                      : "border-black/[0.09] bg-surface hover:bg-canvas/60"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sidebar text-ink">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      All posts &amp; Reels
                    </p>
                    <p className="text-xs text-muted">
                      Trigger on any matching comment
                    </p>
                  </div>
                </button>

                {media.map((m) => {
                  const isSelected = form.mediaId === m.id;
                  const MediaIcon =
                    m.media_type === "VIDEO" ? Video : ImageIcon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => update("mediaId", m.id)}
                      className={`flex min-h-[60px] items-center gap-3 rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? "border-[#111827] bg-canvas ring-1 ring-[#111827]"
                          : "border-black/[0.09] bg-surface hover:bg-canvas/60"
                      }`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sidebar text-muted">
                        {m.thumbnail_url || m.media_url ? (
                          <img
                            src={m.thumbnail_url || m.media_url}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-10 w-10 object-cover"
                          />
                        ) : (
                          <MediaIcon className="h-4 w-4" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] font-semibold uppercase text-muted">
                          {m.media_type}
                        </p>
                        <p className="truncate text-xs font-medium text-ink">
                          {m.caption || m.id}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* DM Message + Personalization + A/B Variant tip */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="builder-dm"
                className="text-sm font-medium text-ink"
              >
                Primary Auto-DM message
              </label>
              <button
                type="button"
                onClick={insertUsernameToken}
                className="hairline-border inline-flex min-h-[36px] items-center gap-1 rounded-md bg-sidebar px-2.5 py-1 font-mono text-[11px] font-medium text-ink transition hover:bg-surface-hover"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                {"{username}"}
              </button>
            </div>
            <textarea
              ref={dmTextareaRef}
              id="builder-dm"
              required
              rows={4}
              value={form.dmMessage}
              onChange={(e) => update("dmMessage", e.target.value)}
              className="hairline-border w-full rounded-[10px] bg-canvas/50 px-3.5 py-2.5 text-sm leading-relaxed text-ink"
            />
            <p className="mt-1.5 text-xs text-muted">
              Tip: put <code className="font-mono-code rounded bg-sidebar px-1 py-0.5 text-ink">---</code> on its own line to separate A/B message variants
              {dmVariants.length > 1 ? (
                <span className="ml-1.5 font-semibold tabular-nums text-[#1D4ED8]">
                  ({dmVariants.length} variants active)
                </span>
              ) : null}
              .
            </p>
          </div>

          {/* CTA Link Buttons (up to 2) + Track Clicks */}
          <div className="space-y-3 rounded-xl bg-sidebar p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink">
                Link buttons (up to 2)
              </p>
              <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  checked={form.trackLinks}
                  onChange={(e) => update("trackLinks", e.target.checked)}
                  className="h-4 w-4 rounded accent-[#111827]"
                />
                Track clicks &amp; CTR
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="builder-btn1-title"
                  className="mb-1 block text-xs font-medium text-muted"
                >
                  Button 1 label (max 20)
                </label>
                <input
                  id="builder-btn1-title"
                  maxLength={20}
                  value={form.buttonTitle}
                  onChange={(e) => update("buttonTitle", e.target.value)}
                  placeholder="Download Guide"
                  className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3 text-sm text-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="builder-btn1-url"
                  className="mb-1 block text-xs font-medium text-muted"
                >
                  Button 1 URL
                </label>
                <input
                  id="builder-btn1-url"
                  type="url"
                  value={form.buttonUrl}
                  onChange={(e) => update("buttonUrl", e.target.value)}
                  placeholder="https://cylrc.com/guide"
                  className="hairline-border font-mono-code h-11 w-full rounded-[10px] bg-surface px-3 text-xs text-ink"
                />
              </div>
            </div>

            {showButton2 ? (
              <div className="space-y-2 border-t border-black/[0.08] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    Button 2 (optional)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowButton2(false);
                      update("button2Title", "");
                      update("button2Url", "");
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-xs font-medium text-[#991B1B] hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Remove
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    aria-label="Button 2 label"
                    maxLength={20}
                    value={form.button2Title}
                    onChange={(e) => update("button2Title", e.target.value)}
                    placeholder="Watch Tutorial"
                    className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3 text-sm text-ink"
                  />
                  <input
                    aria-label="Button 2 URL"
                    type="url"
                    value={form.button2Url}
                    onChange={(e) => update("button2Url", e.target.value)}
                    placeholder="https://cylrc.com/video"
                    className="hairline-border font-mono-code h-11 w-full rounded-[10px] bg-surface px-3 text-xs text-ink"
                  />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowButton2(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add second button
              </button>
            )}
          </div>

          {/* Rotating Public Comment Replies */}
          {form.triggerType === "COMMENT" && (
            <div className="rounded-xl bg-sidebar p-4">
              <label className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.publicReplyEnabled}
                  onChange={(e) =>
                    update("publicReplyEnabled", e.target.checked)
                  }
                  className="h-4 w-4 rounded accent-[#111827]"
                />
                Rotate public comment replies
              </label>
              {form.publicReplyEnabled && (
                <div className="mt-3">
                  <label
                    htmlFor="builder-public-replies"
                    className="mb-1 block text-xs text-muted"
                  >
                    One reply per line ({replyLines.length} variation
                    {replyLines.length === 1 ? "" : "s"} — picked at random)
                  </label>
                  <textarea
                    id="builder-public-replies"
                    rows={3}
                    value={form.publicReplyText}
                    onChange={(e) => update("publicReplyText", e.target.value)}
                    placeholder={
                      "Just sent it to your DMs!\nCheck your message requests!"
                    }
                    className="hairline-border w-full rounded-[10px] bg-surface px-3 py-2 text-sm text-ink"
                  />
                </div>
              )}
            </div>
          )}

          {/* Optional Follow Gate */}
          <div className="rounded-xl bg-sidebar p-4">
            <label
              className={`flex min-h-[32px] items-start gap-2.5 text-sm font-medium text-ink ${
                isFacebook ? "cursor-not-allowed opacity-65" : "cursor-pointer"
              }`}
            >
              <input
                type="checkbox"
                disabled={isFacebook}
                checked={isFacebook ? false : form.requireFollow}
                onChange={(e) => update("requireFollow", e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#111827] disabled:cursor-not-allowed"
              />
              <span>
                <span className="inline-flex items-center gap-1.5">
                  <UserPlus
                    className="h-4 w-4 text-[#1D4ED8]"
                    aria-hidden="true"
                  />
                  Require follow before sending DM (Follow Gate)
                </span>
                <span className="mt-0.5 block text-xs font-normal text-muted">
                  {isFacebook
                    ? "Follow-Gate is only supported on Instagram"
                    : "Asks users to follow first and verifies via Meta API before unlocking your links."}
                </span>
              </span>
            </label>

            <div
              aria-hidden={isFacebook || !form.requireFollow}
              className={`grid transition-[grid-template-rows,opacity,margin] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                !isFacebook && form.requireFollow
                  ? "mt-4 grid-rows-[1fr] opacity-100"
                  : "pointer-events-none mt-0 grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="-m-1 overflow-hidden p-1">
                <div className="space-y-3 border-t border-black/[0.08] pt-3">
                  <div>
                    <label
                      htmlFor="builder-follow-prompt"
                      className="mb-1 block text-xs font-medium text-ink"
                    >
                      Ask-to-follow DM
                    </label>
                    <textarea
                      id="builder-follow-prompt"
                      rows={2}
                      maxLength={640}
                      tabIndex={form.requireFollow ? 0 : -1}
                      value={form.followPromptMessage}
                      onChange={(e) =>
                        update("followPromptMessage", e.target.value)
                      }
                      className="hairline-border w-full rounded-[10px] bg-surface px-3 py-2 text-sm text-ink"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="builder-follow-btn"
                      className="mb-1 block text-xs font-medium text-ink"
                    >
                      Verify button label (max 20)
                    </label>
                    <input
                      id="builder-follow-btn"
                      maxLength={20}
                      tabIndex={form.requireFollow ? 0 : -1}
                      value={form.followButtonLabel}
                      onChange={(e) =>
                        update("followButtonLabel", e.target.value)
                      }
                      className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3 text-sm text-ink"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="builder-not-following"
                      className="mb-1 block text-xs font-medium text-ink"
                    >
                      Reminder if not following yet
                    </label>
                    <textarea
                      id="builder-not-following"
                      rows={2}
                      maxLength={640}
                      tabIndex={form.requireFollow ? 0 : -1}
                      value={form.notFollowingMessage}
                      onChange={(e) =>
                        update("notFollowingMessage", e.target.value)
                      }
                      className="hairline-border w-full rounded-[10px] bg-surface px-3 py-2 text-sm text-ink"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Step Flow Builder */}
          <section
            aria-label="Multi-step flow builder"
            className="space-y-4 rounded-xl border border-black/[0.09] bg-canvas/70 p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <GitBranch className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                  Multi-step follow-up flow
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Chain messages, quick replies, delays, lead capture, nudges, or webhooks after the trigger.
                </p>
              </div>
              <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-muted hairline-border">
                {steps.length} step{steps.length === 1 ? "" : "s"}
              </span>
            </div>

            {stepsLoadError && (
              <p role="alert" className="text-xs font-medium text-[#991B1B]">
                {stepsLoadError}
              </p>
            )}

            {stepsLoading ? (
              <p className="py-3 text-xs text-muted">Loading existing flow steps...</p>
            ) : steps.length === 0 ? (
              <p className="rounded-lg border border-dashed border-black/[0.15] bg-surface px-3 py-4 text-center text-xs text-muted">
                No follow-up steps yet. Add a step below to build a multi-step sequence.
              </p>
            ) : (
              <ol className="space-y-3">
                {steps.map((step, index) => (
                  <li
                    key={step.id ?? `step-${index}-${step.stepType}`}
                    className="hairline-border rounded-xl bg-surface p-3.5"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.07] pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-sidebar font-mono text-xs font-semibold tabular-nums text-ink">
                          {index + 1}
                        </span>
                        <span className="text-xs font-semibold text-ink">
                          {STEP_LABELS[step.stepType] ?? step.stepType}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveStep(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move step ${index + 1} up`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition hover:bg-sidebar hover:text-ink disabled:opacity-40"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveStep(index, 1)}
                          disabled={index === steps.length - 1}
                          aria-label={`Move step ${index + 1} down`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition hover:bg-sidebar hover:text-ink disabled:opacity-40"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStep(index)}
                          aria-label={`Remove step ${index + 1}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition hover:bg-[#FEE2E2] hover:text-[#991B1B]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <StepConfigFields
                      step={step}
                      index={index}
                      onChange={(patch) => updateStepConfig(index, patch)}
                    />
                  </li>
                ))}
              </ol>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <select
                aria-label="Choose flow step type to add"
                value={newStepType}
                onChange={(e) => setNewStepType(e.target.value as BuilderStepType)}
                className="hairline-border h-11 min-w-0 flex-1 rounded-[10px] bg-surface px-3 text-sm text-ink"
              >
                {ADDABLE_STEP_TYPES.map((opt) => (
                  <option key={opt.type} value={opt.type}>
                    {opt.label} — {opt.hint}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => addStep(newStepType)}
                className="hairline-border inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] bg-surface px-4 text-xs font-semibold text-ink transition hover:bg-sidebar"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add step
              </button>
            </div>
          </section>

          {/* Outbound Webhook */}
          <section
            aria-label="Outbound webhook settings"
            className="space-y-3 rounded-xl bg-sidebar p-4"
          >
            <div className="flex items-center gap-2">
              <Webhook className="h-4 w-4 text-ink" aria-hidden="true" />
              <h3 className="text-sm font-medium text-ink">
                Outbound webhook (optional)
              </h3>
            </div>
            <p className="text-xs text-muted">
              POST trigger and lead metadata to your CRM, Zapier, or Make endpoint with an optional HMAC-SHA256 signature (<code className="font-mono-code">X-cylrcDM-Signature</code>).
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="builder-webhook-url"
                  className="mb-1 block text-xs font-medium text-muted"
                >
                  Webhook URL
                </label>
                <input
                  id="builder-webhook-url"
                  type="url"
                  value={form.outboundWebhookUrl}
                  onChange={(e) => update("outboundWebhookUrl", e.target.value)}
                  placeholder="https://hooks.example.com/autodm"
                  className="hairline-border font-mono-code h-11 w-full rounded-[10px] bg-surface px-3 text-xs text-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="builder-webhook-secret"
                  className="mb-1 block text-xs font-medium text-muted"
                >
                  HMAC signing secret (optional)
                </label>
                <div className="relative flex items-center">
                  <input
                    id="builder-webhook-secret"
                    type={showWebhookSecret ? "text" : "password"}
                    value={form.outboundWebhookSecret}
                    onChange={(e) =>
                      update("outboundWebhookSecret", e.target.value)
                    }
                    placeholder="whsec_..."
                    className="hairline-border font-mono-code h-11 w-full rounded-[10px] bg-surface pl-3 pr-11 text-xs text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setShowWebhookSecret((prev) => !prev)}
                    aria-label={
                      showWebhookSecret ? "Hide webhook secret" : "Show webhook secret"
                    }
                    className="absolute right-0 inline-flex h-11 w-11 items-center justify-center rounded-r-[10px] text-muted hover:text-ink"
                  >
                    {showWebhookSecret ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-black/[0.08] pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="hairline-border inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-[#111827] px-5 text-sm font-semibold text-white transition hover:bg-[#1F2937] active:scale-[0.97] disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingRuleId
                  ? "Update automation"
                  : "Save automation"}
            </button>
          </div>
        </form>

        {/* Right column: Sticky Instagram Phone DM Preview */}
        <div className="lg:sticky lg:top-[84px] lg:col-span-5">
          <section className="hairline-border card-elevation rounded-2xl bg-surface p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Live DM preview
              </h3>
              <span className="text-xs text-muted">as @maya.studio</span>
            </div>

            {dmVariants.length > 1 && (
              <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Message variant preview">
                {dmVariants.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPreviewVariantIdx(idx)}
                    className={`min-h-[32px] rounded-full px-2.5 text-[11px] font-semibold tabular-nums transition ${
                      safeVariantIdx === idx
                        ? "bg-[#111827] text-white"
                        : "bg-sidebar text-muted hover:text-ink"
                    }`}
                  >
                    Variant {idx + 1}
                  </button>
                ))}
              </div>
            )}

            <div className="mx-auto max-w-[340px] rounded-[24px] border border-black/[0.12] bg-canvas p-4">
              <div className="mb-3 flex items-center gap-2.5 border-b border-black/[0.08] pb-2.5">
                <div
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111827] text-xs font-semibold uppercase text-white"
                >
                  {(selectedAccount?.username || "a").slice(0, 1)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">
                    @{selectedAccount?.username || "your_account"}
                  </p>
                  <p className="text-[11px] text-muted">Instagram</p>
                </div>
              </div>

              <div className="space-y-3">
                {form.requireFollow && (
                  <>
                    <div className="hairline-border rounded-2xl rounded-tl-sm bg-surface p-3.5 text-sm leading-relaxed text-ink shadow-sm">
                      <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#1D4ED8]">
                        Follow Gate
                      </p>
                      <p className="whitespace-pre-wrap">
                        {previewText(
                          form.followPromptMessage ||
                            "Please follow us first, then tap below."
                        )}
                      </p>
                      <div className="mt-3 flex min-h-[38px] items-center justify-center rounded-lg bg-sidebar px-3 text-xs font-semibold text-ink">
                        {form.followButtonLabel || "Yes, I followed!"}
                      </div>
                    </div>
                    <p className="text-center text-[11px] text-muted">
                      Not following yet → sends reminder &amp; re-checks
                    </p>
                  </>
                )}

                <div className="hairline-border rounded-2xl rounded-tl-sm bg-surface p-3.5 text-sm leading-relaxed text-ink shadow-sm">
                  {form.requireFollow && (
                    <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#166534]">
                      Follow Verified
                    </p>
                  )}
                  <p className="whitespace-pre-wrap">
                    {previewText(
                      activePreviewMessage ||
                        "Write your automated reply message..."
                    )}
                  </p>

                  {(form.buttonTitle && form.buttonUrl) ||
                  (form.button2Title && form.button2Url) ? (
                    <div className="mt-3 space-y-2">
                      {form.buttonTitle && form.buttonUrl && (
                        <div className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-sidebar px-3 text-xs font-semibold text-[#1D4ED8]">
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="truncate">{form.buttonTitle}</span>
                        </div>
                      )}
                      {form.button2Title && form.button2Url && (
                        <div className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-sidebar px-3 text-xs font-semibold text-[#1D4ED8]">
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="truncate">{form.button2Title}</span>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>

                {steps.length > 0 && (
                  <div className="space-y-2 border-t border-dashed border-black/[0.12] pt-2.5">
                    <p className="text-center font-mono text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Then runs {steps.length} step{steps.length === 1 ? "" : "s"}
                    </p>
                    {steps.map((step, idx) => (
                      <div
                        key={step.id ?? `preview-step-${idx}`}
                        className="hairline-border flex items-start gap-2 rounded-xl bg-surface px-3 py-2 text-xs"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-sidebar font-mono text-[10px] font-semibold tabular-nums text-ink">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">
                            {STEP_LABELS[step.stepType] ?? step.stepType}
                          </p>
                          <p className="truncate text-[11px] text-muted">
                            {previewText(getStepSummary(step))}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StepConfigFields({
  step,
  index,
  onChange,
}: {
  step: AutomationStepItem;
  index: number;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const cfg = step.config || {};
  const idPrefix = `flow-step-${index}`;

  if (step.stepType === "MESSAGE") {
    return (
      <div className="space-y-3">
        <div>
          <label
            htmlFor={`${idPrefix}-text`}
            className="mb-1 block text-xs font-medium text-muted"
          >
            Message text
          </label>
          <textarea
            id={`${idPrefix}-text`}
            required
            rows={2}
            maxLength={1000}
            value={String(cfg.text ?? "")}
            onChange={(e) => onChange({ text: e.target.value })}
            className="hairline-border w-full rounded-[10px] bg-canvas/50 px-3 py-2 text-sm text-ink"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            aria-label={`Step ${index + 1} button label`}
            maxLength={20}
            value={String(cfg.buttonTitle ?? "")}
            onChange={(e) => onChange({ buttonTitle: e.target.value })}
            placeholder="Optional button label"
            className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
          />
          <input
            aria-label={`Step ${index + 1} button URL`}
            type="url"
            value={String(cfg.buttonUrl ?? "")}
            onChange={(e) => onChange({ buttonUrl: e.target.value })}
            placeholder="https://..."
            className="hairline-border font-mono-code h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-xs text-ink"
          />
        </div>
      </div>
    );
  }

  if (step.stepType === "QUICK_REPLY") {
    const replies: Array<{ title: string; payload: string }> = Array.isArray(
      cfg.quickReplies
    )
      ? cfg.quickReplies.map((r) => {
          const rec = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
          return {
            title: String(rec.title ?? ""),
            payload: String(rec.payload ?? ""),
          };
        })
      : [];

    const updateReply = (rIdx: number, field: "title" | "payload", val: string) => {
      const next = replies.map((item, i) =>
        i === rIdx ? { ...item, [field]: val } : item
      );
      onChange({ quickReplies: next });
    };

    const addReply = () => {
      if (replies.length >= 13) return;
      onChange({
        quickReplies: [
          ...replies,
          { title: `Option ${replies.length + 1}`, payload: `option_${replies.length + 1}` },
        ],
      });
    };

    const removeReply = (rIdx: number) => {
      if (replies.length <= 1) return;
      onChange({ quickReplies: replies.filter((_, i) => i !== rIdx) });
    };

    return (
      <div className="space-y-3">
        <div>
          <label
            htmlFor={`${idPrefix}-qr-text`}
            className="mb-1 block text-xs font-medium text-muted"
          >
            Prompt message
          </label>
          <textarea
            id={`${idPrefix}-qr-text`}
            required
            rows={2}
            maxLength={1000}
            value={String(cfg.text ?? "")}
            onChange={(e) => onChange({ text: e.target.value })}
            className="hairline-border w-full rounded-[10px] bg-canvas/50 px-3 py-2 text-sm text-ink"
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Quick reply buttons ({replies.length}/13)
            </span>
            <button
              type="button"
              onClick={addReply}
              disabled={replies.length >= 13}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add option
            </button>
          </div>
          {replies.map((reply, rIdx) => (
            <div key={rIdx} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <input
                aria-label={`Quick reply ${rIdx + 1} label`}
                required
                maxLength={20}
                value={reply.title}
                onChange={(e) => updateReply(rIdx, "title", e.target.value)}
                placeholder="Button label (max 20)"
                className="hairline-border h-11 min-w-0 flex-1 rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
              />
              <input
                aria-label={`Quick reply ${rIdx + 1} payload`}
                value={reply.payload}
                onChange={(e) => updateReply(rIdx, "payload", e.target.value)}
                placeholder="payload_key"
                className="hairline-border font-mono-code h-11 min-w-0 flex-1 rounded-[10px] bg-canvas/50 px-3 text-xs text-ink"
              />
              <button
                type="button"
                onClick={() => removeReply(rIdx)}
                disabled={replies.length <= 1}
                aria-label={`Remove quick reply ${rIdx + 1}`}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-[#FEE2E2] hover:text-[#991B1B] disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (step.stepType === "DELAY") {
    return (
      <div className="max-w-[220px]">
        <label
          htmlFor={`${idPrefix}-delay`}
          className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-muted"
        >
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Delay minutes (0–1440)
        </label>
        <input
          id={`${idPrefix}-delay`}
          type="number"
          min={0}
          max={1440}
          required
          value={Number(cfg.delayMinutes ?? 0)}
          onChange={(e) =>
            onChange({
              delayMinutes: Math.max(
                0,
                Math.min(1440, Math.round(Number(e.target.value) || 0))
              ),
            })
          }
          className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 font-mono text-sm tabular-nums text-ink"
        />
      </div>
    );
  }

  if (step.stepType === "WAIT_FOR_INPUT") {
    return (
      <div className="space-y-3">
        <div className="max-w-[220px]">
          <label
            htmlFor={`${idPrefix}-field`}
            className="mb-1 block text-xs font-medium text-muted"
          >
            Expected reply type
          </label>
          <select
            id={`${idPrefix}-field`}
            value={String(cfg.field ?? "email")}
            onChange={(e) => onChange({ field: e.target.value })}
            className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
          >
            <option value="email">Email address</option>
            <option value="phone">Phone number</option>
            <option value="text">Free text</option>
          </select>
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-prompt`}
            className="mb-1 block text-xs font-medium text-muted"
          >
            Question prompt
          </label>
          <textarea
            id={`${idPrefix}-prompt`}
            required
            rows={2}
            maxLength={1000}
            value={String(cfg.prompt ?? "")}
            onChange={(e) => onChange({ prompt: e.target.value })}
            className="hairline-border w-full rounded-[10px] bg-canvas/50 px-3 py-2 text-sm text-ink"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-invalid`}
            className="mb-1 block text-xs font-medium text-muted"
          >
            Retry prompt if invalid (optional)
          </label>
          <input
            id={`${idPrefix}-invalid`}
            maxLength={1000}
            value={String(cfg.invalidPrompt ?? "")}
            onChange={(e) => onChange({ invalidPrompt: e.target.value })}
            placeholder="Please enter a valid email address."
            className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
          />
        </div>
      </div>
    );
  }

  if (step.stepType === "FOLLOW_UP_NUDGE") {
    return (
      <div className="space-y-3">
        <div className="max-w-[220px]">
          <label
            htmlFor={`${idPrefix}-nudge-delay`}
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-muted"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Wait minutes before nudge
          </label>
          <input
            id={`${idPrefix}-nudge-delay`}
            type="number"
            min={0}
            max={1440}
            required
            value={Number(cfg.delayMinutes ?? 120)}
            onChange={(e) =>
              onChange({
                delayMinutes: Math.max(
                  0,
                  Math.min(1440, Math.round(Number(e.target.value) || 0))
                ),
              })
            }
            className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 font-mono text-sm tabular-nums text-ink"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-nudge-msg`}
            className="mb-1 block text-xs font-medium text-muted"
          >
            Nudge message (skipped automatically if link clicked)
          </label>
          <textarea
            id={`${idPrefix}-nudge-msg`}
            required
            rows={2}
            maxLength={1000}
            value={String(cfg.message ?? "")}
            onChange={(e) => onChange({ message: e.target.value })}
            className="hairline-border w-full rounded-[10px] bg-canvas/50 px-3 py-2 text-sm text-ink"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            aria-label={`Nudge ${index + 1} button label`}
            maxLength={20}
            value={String(cfg.buttonTitle ?? "")}
            onChange={(e) => onChange({ buttonTitle: e.target.value })}
            placeholder="Optional button label"
            className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
          />
          <input
            aria-label={`Nudge ${index + 1} button URL`}
            type="url"
            value={String(cfg.buttonUrl ?? "")}
            onChange={(e) => onChange({ buttonUrl: e.target.value })}
            placeholder="https://..."
            className="hairline-border font-mono-code h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-xs text-ink"
          />
        </div>
      </div>
    );
  }

  if (step.stepType === "WEBHOOK") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-wh-url`}
            className="mb-1 block text-xs font-medium text-muted"
          >
            Endpoint URL
          </label>
          <input
            id={`${idPrefix}-wh-url`}
            type="url"
            required
            value={String(cfg.url ?? "")}
            onChange={(e) => onChange({ url: e.target.value })}
            placeholder="https://hooks.example.com/step"
            className="hairline-border font-mono-code h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-xs text-ink"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-wh-secret`}
            className="mb-1 block text-xs font-medium text-muted"
          >
            HMAC secret (optional)
          </label>
          <input
            id={`${idPrefix}-wh-secret`}
            type="password"
            value={String(cfg.secret ?? "")}
            onChange={(e) => onChange({ secret: e.target.value })}
            placeholder="whsec_..."
            className="hairline-border font-mono-code h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-xs text-ink"
          />
        </div>
      </div>
    );
  }

  // Fallback read-only view for existing CONDITION steps
  return (
    <p className="rounded-lg bg-sidebar px-3 py-2 font-mono text-xs text-muted">
      {getStepSummary(step)}
    </p>
  );
}
