"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ChevronLeft,
  Clock,
  Instagram,
  Plus,
  Search,
  UserPlus,
  Workflow,
  X,
  Zap,
} from "lucide-react";
import {
  AUTOMATION_TEMPLATES,
  TEMPLATE_GOALS,
  TEMPLATE_TRIGGERS,
  type AutomationTemplate,
  type TemplateGoal,
  type TemplateTriggerBucket,
} from "@/lib/templates";

type FilterSelection =
  | { kind: "ALL" }
  | { kind: "GOAL"; value: TemplateGoal }
  | { kind: "TRIGGER"; value: TemplateTriggerBucket };

export default function TemplateGalleryModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterSelection>({ kind: "ALL" });
  const [previewTpl, setPreviewTpl] = useState<AutomationTemplate | null>(null);

  useEffect(() => {
    if (!open) {
      setPreviewTpl(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (previewTpl) setPreviewTpl(null);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, previewTpl]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AUTOMATION_TEMPLATES.filter((tpl) => {
      if (filter.kind === "GOAL" && !tpl.goals.includes(filter.value)) {
        return false;
      }
      if (filter.kind === "TRIGGER" && tpl.triggerBucket !== filter.value) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.title.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.keywords.toLowerCase().includes(q)
      );
    });
  }, [search, filter]);

  const showSections = filter.kind === "ALL" && !search.trim();
  const recommended = showSections
    ? filtered.filter((t) => t.recommended)
    : [];
  const rest = showSections ? filtered.filter((t) => !t.recommended) : filtered;

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Templates"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
    >
      {/* Liquid Glass frosted modal sheet (Track A, <= 16px blur) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="lg-glass-sheet flex h-[min(756px,92svh)] w-full max-w-[1200px] flex-col overflow-hidden rounded-2xl text-[var(--lg-text-primary)]"
      >
        {previewTpl ? (
          /* STEP 2: READ-ONLY TEMPLATE PREVIEW (dual-mode glossy sheet) */
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            {/* Left Info Column */}
            <div className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto p-5 sm:p-7 md:p-9">
              <div className="space-y-5 pr-1">
                <div className="flex items-center gap-2 text-xs text-[var(--lg-text-muted)]">
                  <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Instagram</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {previewTpl.mode === "flow"
                      ? "Flow Builder"
                      : "Quick Automation"}
                  </span>
                </div>

                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[var(--lg-text-primary)]">
                    {previewTpl.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                    {previewTpl.description}
                  </p>
                </div>

                {previewTpl.businessValue && (
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
                      Business value
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                      {previewTpl.businessValue}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
                    How does it work?
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                    {previewTpl.howItWorks ||
                      `Triggered by ${previewTpl.triggerType.replace("_", " ")} matching ${
                        previewTpl.matchMode === "ANY"
                          ? "any incoming message"
                          : `"${previewTpl.keywords}"`
                      }, sending your configured Instagram DM flow automatically.`}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lg-glass-border)] pt-5">
                <button
                  type="button"
                  onClick={() => setPreviewTpl(null)}
                  className="lg-jelly-btn inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Back To List
                </button>
                <Link
                  href={`/dashboard/studio?template=${encodeURIComponent(previewTpl.id)}&mode=${previewTpl.mode}`}
                  onClick={onClose}
                  className="lg-prominent inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-8 text-xs font-semibold"
                >
                  Set Up Template
                </Link>
              </div>
            </div>

            {/* Right Visual Flow Preview */}
            <div className="relative flex w-full shrink-0 flex-col justify-center overflow-y-auto border-t border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/70 p-6 md:w-[48%] md:border-l md:border-t-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close templates"
                className="lg-jelly-btn absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface)] hover:text-[var(--lg-text-primary)] sm:h-10 sm:w-10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="mx-auto w-full max-w-[320px] space-y-2.5">
                {/* Trigger Step */}
                <PreviewStep
                  label={
                    previewTpl.triggerType === "COMMENT"
                      ? "Post or Reel Comment"
                      : previewTpl.triggerType === "STORY_REPLY"
                        ? "Story Reply"
                        : "Direct Message"
                  }
                  text={
                    previewTpl.matchMode === "ANY"
                      ? "Matches any incoming message"
                      : `Contains: ${previewTpl.keywords}`
                  }
                  tone="trigger"
                />

                {/* Opening DM / Follow Gate if present */}
                {(previewTpl.requireFollow || previewTpl.followPromptMessage) && (
                  <>
                    <ArrowDown className="mx-auto h-4 w-4 text-[var(--lg-text-muted)]" />
                    <PreviewStep
                      label={
                        previewTpl.requireFollow
                          ? "Follow Gate (Private Reply)"
                          : "Opening DM (Private Reply)"
                      }
                      icon={
                        previewTpl.requireFollow ? (
                          <UserPlus className="h-3.5 w-3.5 text-[var(--lg-accent-text)]" />
                        ) : undefined
                      }
                      text={previewTpl.followPromptMessage || ""}
                      button={previewTpl.followButtonLabel}
                    />
                  </>
                )}

                <ArrowDown className="mx-auto h-4 w-4 text-[var(--lg-text-muted)]" />

                {/* Main DM Step */}
                <PreviewStep
                  label={
                    previewTpl.messageFormat === "CAROUSEL"
                      ? "Carousel DM (3 cards)"
                      : "Send Message"
                  }
                  text={previewTpl.dmMessage}
                  button={previewTpl.buttonTitle}
                  button2={previewTpl.button2Title}
                />

                {/* Optional Delay & Follow-up */}
                {previewTpl.followUpEnabled && (
                  <>
                    <ArrowDown className="mx-auto h-4 w-4 text-[var(--lg-text-muted)]" />
                    <div className="flex items-center justify-center gap-1.5 rounded-lg bg-[#ede9fe] py-2 text-xs font-semibold text-[#5b21b6]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Waiting {previewTpl.followUpDelayHours || 23} hr...
                    </div>
                    <PreviewStep
                      label="Follow-up Reminder"
                      text={previewTpl.followUpMessage || ""}
                    />
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* STEP 1: TEMPLATES GRID */
          <>
            <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-4 sm:px-6 sm:pt-5">
              <h2 className="font-display text-lg font-bold tracking-tight">
                Templates
              </h2>

              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  href="/dashboard/studio"
                  onClick={onClose}
                  className="lg-jelly-btn inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 sm:h-10 sm:min-h-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Start From Scratch</span>
                  <span className="sm:hidden">Scratch</span>
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close templates"
                  className="lg-jelly-btn flex h-11 w-11 items-center justify-center rounded-full text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] sm:h-10 sm:w-10"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div className="px-4 pb-3 sm:px-6 sm:pb-4">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lg-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Instagram templates..."
                  aria-label="Search Instagram templates"
                  className="h-10 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] pl-10 pr-4 text-base text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-fill)] focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
              {/* Mobile horizontal scrollable filter bar; Desktop sidebar */}
              <aside className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto px-4 pb-3 md:block md:w-[210px] md:space-y-5 md:overflow-y-auto md:pb-6">
                <button
                  type="button"
                  onClick={() => setFilter({ kind: "ALL" })}
                  className={`lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-left text-[13px] font-medium transition md:flex md:min-h-[38px] md:w-full md:rounded-xl md:py-2 ${
                    filter.kind === "ALL"
                      ? "lg-liquid-pill font-semibold"
                      : "text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
                  }`}
                >
                  All templates
                </button>

                <div className="flex shrink-0 gap-1.5 md:block md:space-y-1">
                  <h3 className="hidden px-3 pb-1 text-[13px] font-bold text-[var(--lg-text-primary)] md:block">
                    By goal
                  </h3>
                  {TEMPLATE_GOALS.map((g) => {
                    const active =
                      filter.kind === "GOAL" && filter.value === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setFilter({ kind: "GOAL", value: g.id })}
                        className={`lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-left text-[13px] transition md:flex md:min-h-[38px] md:w-full md:rounded-xl ${
                          active
                            ? "lg-liquid-pill font-semibold"
                            : "text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
                        }`}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex shrink-0 gap-1.5 md:block md:space-y-1">
                  <h3 className="hidden px-3 pb-1 text-[13px] font-bold text-[var(--lg-text-primary)] md:block">
                    By trigger
                  </h3>
                  {TEMPLATE_TRIGGERS.map((t) => {
                    const active =
                      filter.kind === "TRIGGER" && filter.value === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setFilter({ kind: "TRIGGER", value: t.id })
                        }
                        className={`lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-left text-[13px] transition md:flex md:min-h-[38px] md:w-full md:rounded-xl ${
                          active
                            ? "lg-liquid-pill font-semibold"
                            : "text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </aside>

              <div className="flex-1 space-y-7 overflow-y-auto px-4 pb-6 sm:px-5">
                {recommended.length > 0 && (
                  <section className="space-y-3">
                    <h3 className="text-base font-bold">Recommended</h3>
                    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {recommended.map((tpl) => (
                        <TemplateCard
                          key={tpl.id}
                          tpl={tpl}
                          onPreview={() => setPreviewTpl(tpl)}
                        />
                      ))}
                    </div>
                  </section>
                )}

                <section className="space-y-3">
                  <h3 className="text-base font-bold">
                    {showSections
                      ? "Discover more Templates"
                      : `${rest.length} template${rest.length === 1 ? "" : "s"}`}
                  </h3>
                  {rest.length === 0 ? (
                    <div className="lg-squircle-inner border border-dashed border-[var(--lg-glass-border)] p-10 text-center text-sm text-[var(--lg-text-muted)]">
                      No templates match your search.{" "}
                      <Link
                        href="/dashboard/studio"
                        onClick={onClose}
                        className="font-semibold text-[var(--lg-accent-text)] hover:underline"
                      >
                        Start from scratch
                      </Link>
                    </div>
                  ) : (
                    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {rest.map((tpl) => (
                        <TemplateCard
                          key={tpl.id}
                          tpl={tpl}
                          onPreview={() => setPreviewTpl(tpl)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PreviewStep({
  label,
  text,
  button,
  button2,
  icon,
  tone = "message",
}: {
  label: string;
  text: string;
  button?: string;
  button2?: string;
  icon?: React.ReactNode;
  tone?: "trigger" | "message";
}) {
  return (
    <div
      className={`rounded-2xl p-3.5 text-left shadow-lg ${
        tone === "trigger"
          ? "border border-[#79ff72]/50 bg-[#0f0f0f] text-white"
          : "border border-[#0f0f0f]/10 bg-white text-[#0f0f0f]"
      }`}
    >
      <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wide opacity-80">
        {icon}
        <span>{label}</span>
      </div>
      <p
        className={`mt-1.5 rounded-xl px-2.5 py-2 text-xs leading-snug ${
          tone === "trigger" ? "bg-white/10 text-white/95" : "bg-[#f5f5f5]"
        }`}
      >
        {text}
      </p>
      {button && (
        <div className="mt-2 rounded-full bg-[#fa0cf7] px-2.5 py-1.5 text-center font-mono text-[10px] font-bold uppercase text-[#0f0f0f]">
          {button}
        </div>
      )}
      {button2 && (
        <div className="mt-1.5 rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] px-2.5 py-1.5 text-center font-mono text-[10px] font-bold uppercase text-[#0f0f0f]">
          {button2}
        </div>
      )}
    </div>
  );
}

function TemplateCard({
  tpl,
  onPreview,
}: {
  tpl: AutomationTemplate;
  onPreview: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPreview}
      className="lg-jelly-btn lg-squircle-inner lg-surface-card flex min-h-[196px] flex-col justify-between p-5 text-left transition hover:-translate-y-0.5 hover:border-[#0f0f0f] hover:shadow-md"
    >
      <div>
        <h4 className="line-clamp-2 font-display text-[17px] font-bold leading-snug text-[var(--lg-text-primary)]">
          {tpl.title}
        </h4>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[var(--lg-text-secondary)]">
          {tpl.description}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-6">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[var(--lg-text-muted)]">
          {tpl.mode === "quick" ? (
            <>
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              Quick Automation
            </>
          ) : (
            <>
              <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
              Flow Builder
            </>
          )}
        </span>

        {tpl.badges && tpl.badges.length > 0 && (
          <div className="flex items-center gap-1.5">
            {tpl.badges.map((badge) =>
              badge === "POPULAR" ? (
                <span
                  key={badge}
                  className="rounded-full bg-[#fff100] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-[#0f0f0f]"
                >
                  POPULAR
                </span>
              ) : (
                <span
                  key={badge}
                  className="rounded-full bg-[#fa0cf7] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-[#0f0f0f]"
                >
                  AI
                </span>
              )
            )}
          </div>
        )}
      </div>
    </button>
  );
}
