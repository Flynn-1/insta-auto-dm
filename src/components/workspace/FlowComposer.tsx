"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import JellyTabs from "@/components/ui/JellyTabs";
import JellySelect from "@/components/ui/JellySelect";
import type { MatchMode, TriggerType } from "./types";

interface FlowComposerProps {
  name: string;
  setName: (v: string) => void;
  triggerType: TriggerType;
  setTriggerType: (v: TriggerType) => void;
  matchMode: MatchMode;
  setMatchMode: (v: MatchMode) => void;
  keywords: string;
  setKeywords: (v: string) => void;
  dmMessage: string;
  setDmMessage: (v: string) => void;
  buttonTitle: string;
  setButtonTitle: (v: string) => void;
  buttonUrl: string;
  setButtonUrl: (v: string) => void;
  publicReplyEnabled: boolean;
  setPublicReplyEnabled: (v: boolean) => void;
  publicReplyText: string;
  setPublicReplyText: (v: string) => void;
  targetLabel: string;
  platform?: "INSTAGRAM" | "FACEBOOK";
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

const STEPS = [
  { id: 1, title: "Trigger" },
  { id: 2, title: "Message & CTA" },
  { id: 3, title: "Activate" },
] as const;

export default function FlowComposer({
  name,
  setName,
  triggerType,
  setTriggerType,
  matchMode,
  setMatchMode,
  keywords,
  setKeywords,
  dmMessage,
  setDmMessage,
  buttonTitle,
  setButtonTitle,
  buttonUrl,
  setButtonUrl,
  publicReplyEnabled,
  setPublicReplyEnabled,
  publicReplyText,
  setPublicReplyText,
  targetLabel,
  platform,
  saving,
  onSubmit,
}: FlowComposerProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  return (
    <form
      onSubmit={onSubmit}
      className="lg-squircle-inner lg-surface-card p-5 sm:p-6"
    >
      {/* Unified jelly stepper */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] pb-4">
        <JellyTabs<"1" | "2" | "3">
          ariaLabel="Flow composer steps"
          value={String(step) as "1" | "2" | "3"}
          onChange={(v) => setStep(Number(v) as 1 | 2 | 3)}
          size="sm"
          variant="cobalt"
          items={STEPS.map((s) => ({
            value: String(s.id) as "1" | "2" | "3",
            label: (
              <>
                <span className="font-mono tabular-nums">
                  {step > s.id ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    s.id
                  )}
                </span>
                {s.title}
              </>
            ),
          }))}
        />
        <span className="inline-flex items-center gap-1.5 truncate text-xs font-medium text-[var(--lg-text-muted)]">
          {platform && (
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                platform === "FACEBOOK"
                  ? "bg-[#EFF6FF] text-[#1D4ED8]"
                  : "bg-[#FCE7F3] text-[#9D174D]"
              }`}
            >
              {platform === "FACEBOOK" ? "FB" : "IG"}
            </span>
          )}
          Target:{" "}
          <strong className="text-[var(--lg-text-primary)]">{targetLabel}</strong>
        </span>
      </div>

      {/* Step 1: Trigger */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="flow-name"
                className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Automation name
              </label>
              <input
                id="flow-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Reel Freebie Link"
                className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)]"
              />
            </div>

            <div>
              <label
                htmlFor="flow-trigger"
                className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Trigger event
              </label>
              <JellySelect
                id="flow-trigger"
                value={triggerType}
                onChange={(v) => setTriggerType(v as TriggerType)}
                triggerClassName="bg-[var(--lg-surface-2)] font-normal"
                options={[
                  { value: "COMMENT", label: "Comment on Post / Reel" },
                  { value: "DM", label: "Incoming Direct Message" },
                  { value: "STORY_REPLY", label: "Instagram Story Reply" },
                ]}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="flow-match"
                className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Match mode
              </label>
              <JellySelect
                id="flow-match"
                value={matchMode}
                onChange={(v) => setMatchMode(v as MatchMode)}
                triggerClassName="bg-[var(--lg-surface-2)] font-normal"
                options={[
                  { value: "CONTAINS", label: "Contains" },
                  { value: "EXACT", label: "Exact match" },
                  { value: "ANY", label: "Any text" },
                ]}
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="flow-keywords"
                className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Keywords (comma-separated)
              </label>
              <input
                id="flow-keywords"
                disabled={matchMode === "ANY"}
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="link, guide, pdf"
                className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)] disabled:opacity-50"
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Message & CTA */}
      {step === 2 && (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="flow-dm-message"
              className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-secondary)]"
            >
              Auto-DM reply message
            </label>
            <textarea
              id="flow-dm-message"
              required
              rows={4}
              value={dmMessage}
              onChange={(e) => setDmMessage(e.target.value)}
              className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="flow-btn-title"
                className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Button label (max 20 chars)
              </label>
              <input
                id="flow-btn-title"
                maxLength={20}
                value={buttonTitle}
                onChange={(e) => setButtonTitle(e.target.value)}
                placeholder="Open Link"
                className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
              />
            </div>
            <div>
              <label
                htmlFor="flow-btn-url"
                className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Button destination URL
              </label>
              <input
                id="flow-btn-url"
                type="url"
                value={buttonUrl}
                onChange={(e) => setButtonUrl(e.target.value)}
                placeholder="https://yourdomain.com/guide"
                className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
              />
            </div>
          </div>

          {triggerType === "COMMENT" && (
            <div className="rounded-xl bg-[var(--lg-surface-2)] p-4">
              <label className="flex min-h-[28px] cursor-pointer items-center gap-2.5 text-sm font-medium text-[var(--lg-text-primary)]">
                <input
                  type="checkbox"
                  checked={publicReplyEnabled}
                  onChange={(e) => setPublicReplyEnabled(e.target.checked)}
                  style={{ accentColor: "var(--lg-accent-fill)" }}
                  className="h-4 w-4 rounded"
                />
                Also reply publicly under the comment
              </label>
              {publicReplyEnabled && (
                <div className="mt-3">
                  <label htmlFor="flow-public-reply" className="sr-only">
                    Public comment reply
                  </label>
                  <input
                    id="flow-public-reply"
                    value={publicReplyText}
                    onChange={(e) => setPublicReplyText(e.target.value)}
                    placeholder="Just sent it to your DMs!"
                    className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 3: Review & Activate */}
      {step === 3 && (
        <div className="space-y-4">
          <dl className="divide-y divide-[var(--lg-glass-border)] rounded-xl bg-[var(--lg-surface-2)] px-4 text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-[var(--lg-text-muted)]">Automation</dt>
              <dd className="font-semibold text-[var(--lg-text-primary)]">
                {name || "Untitled"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-[var(--lg-text-muted)]">Target</dt>
              <dd className="font-semibold text-[var(--lg-text-primary)]">
                {targetLabel}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-[var(--lg-text-muted)]">Trigger</dt>
              <dd className="font-medium text-[var(--lg-text-primary)]">
                {triggerType} ·{" "}
                {matchMode === "ANY" ? "Any text" : keywords || "No keywords"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-[var(--lg-text-muted)]">CTA Button</dt>
              <dd className="truncate font-semibold text-[var(--lg-accent-text)]">
                {buttonTitle && buttonUrl ? buttonTitle : "None"}
              </dd>
            </div>
          </dl>
          <p className="text-xs leading-relaxed text-[var(--lg-text-muted)]">
            Once activated, matching Meta webhooks immediately queue and send
            your Private Reply. Test it right now in the simulator beside this
            card.
          </p>
        </div>
      )}

      {/* Step navigation actions */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lg-glass-border)] pt-4">
        <button
          type="button"
          onClick={() =>
            setStep((prev) => (prev === 1 ? 1 : ((prev - 1) as 1 | 2 | 3)))
          }
          disabled={step === 1}
          className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-sm font-semibold text-[var(--lg-text-primary)] transition-opacity hover:opacity-80 disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((prev) => ((prev + 1) as 1 | 2 | 3))}
            className="lg-prominent inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl px-5 text-sm font-semibold"
          >
            Next step
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={saving}
            className="lg-prominent inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-semibold disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Activating...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Activate automation
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
