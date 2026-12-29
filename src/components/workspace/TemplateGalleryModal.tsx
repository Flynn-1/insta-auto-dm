"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Flame,
  Layers,
  MessageCircle,
  Plus,
  Radio,
  Search,
  Sparkles,
  UserPlus,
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

function TemplateIcon({ tpl }: { tpl: AutomationTemplate }) {
  if (tpl.badge === "GROWTH" || tpl.requireFollow) {
    return <UserPlus className="h-4 w-4" aria-hidden="true" />;
  }
  if (tpl.badge === "CAROUSEL") {
    return <Layers className="h-4 w-4" aria-hidden="true" />;
  }
  if (tpl.triggerBucket === "LIVE_COMMENT") {
    return <Radio className="h-4 w-4" aria-hidden="true" />;
  }
  if (tpl.triggerBucket === "STORY_REPLY") {
    return <Sparkles className="h-4 w-4" aria-hidden="true" />;
  }
  if (tpl.triggerBucket === "DM") {
    return <Zap className="h-4 w-4" aria-hidden="true" />;
  }
  return <MessageCircle className="h-4 w-4" aria-hidden="true" />;
}

export default function TemplateGalleryModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterSelection>({ kind: "ALL" });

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
      aria-label="Automation Templates"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)] shadow-2xl"
      >
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] px-5 py-3.5">
          <h2 className="font-display text-lg font-semibold">Templates</h2>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard/studio"
              onClick={onClose}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:border-[var(--lg-accent-fill)]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Start From Scratch
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close templates gallery"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Body: Left Filter Rail + Right Scrollable Grid */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Left Filter Sidebar */}
          <aside className="shrink-0 space-y-4 overflow-y-auto border-b border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-4 md:w-[240px] md:border-b-0 md:border-r">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Templates"
                aria-label="Search Templates"
                className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] pl-8 pr-3 text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-fill)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setFilter({ kind: "ALL" })}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition ${
                filter.kind === "ALL"
                  ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                  : "text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)]/60 hover:text-[var(--lg-text-primary)]"
              }`}
            >
              <span>All templates</span>
              <span className="font-mono text-[10px] opacity-75">
                {AUTOMATION_TEMPLATES.length}
              </span>
            </button>

            <div className="space-y-1">
              <h3 className="px-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                By goal
              </h3>
              {TEMPLATE_GOALS.map((g) => {
                const active = filter.kind === "GOAL" && filter.value === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setFilter({ kind: "GOAL", value: g.id })}
                    className={`flex w-full items-center rounded-lg px-3 py-1.5 text-left text-xs font-medium transition ${
                      active
                        ? "bg-[var(--lg-surface-2)] font-semibold text-[var(--lg-text-primary)]"
                        : "text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)]/60 hover:text-[var(--lg-text-primary)]"
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              <h3 className="px-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                By trigger
              </h3>
              {TEMPLATE_TRIGGERS.map((t) => {
                const active =
                  filter.kind === "TRIGGER" && filter.value === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilter({ kind: "TRIGGER", value: t.id })}
                    className={`flex w-full items-center rounded-lg px-3 py-1.5 text-left text-xs font-medium transition ${
                      active
                        ? "bg-[var(--lg-surface-2)] font-semibold text-[var(--lg-text-primary)]"
                        : "text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)]/60 hover:text-[var(--lg-text-primary)]"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Template Grid */}
          <div className="flex-1 space-y-6 overflow-y-auto p-5">
            {recommended.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Recommended</h3>
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {recommended.map((tpl) => (
                    <TemplateCard key={tpl.id} tpl={tpl} onSelect={onClose} />
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-3">
              <h3 className="text-sm font-semibold">
                {showSections
                  ? "Discover more Templates"
                  : `${rest.length} template${rest.length === 1 ? "" : "s"}`}
              </h3>
              {rest.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--lg-glass-border)] p-8 text-center text-xs text-[var(--lg-text-muted)]">
                  No templates match your filter. Try another search or{" "}
                  <Link
                    href="/dashboard/studio"
                    onClick={onClose}
                    className="font-semibold text-[var(--lg-accent-text)] hover:underline"
                  >
                    start from scratch
                  </Link>
                  .
                </div>
              ) : (
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((tpl) => (
                    <TemplateCard key={tpl.id} tpl={tpl} onSelect={onClose} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function TemplateCard({
  tpl,
  onSelect,
}: {
  tpl: AutomationTemplate;
  onSelect: () => void;
}) {
  const href = `/dashboard/studio?template=${encodeURIComponent(tpl.id)}&mode=${tpl.mode}`;

  return (
    <Link
      href={href}
      onClick={onSelect}
      className="group flex flex-col justify-between rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-4 transition hover:border-[var(--lg-accent-fill)] hover:bg-[var(--lg-surface-2)]/60"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--lg-surface-2)] text-[var(--lg-accent-text)]">
            <TemplateIcon tpl={tpl} />
          </span>
          {tpl.badge === "POPULAR" && (
            <span className="inline-flex items-center gap-1 rounded bg-[#f04438]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#f87171]">
              <Flame className="h-2.5 w-2.5" aria-hidden="true" />
              Popular
            </span>
          )}
          {tpl.badge === "GROWTH" && (
            <span className="rounded bg-[#22c55e]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#4ade80]">
              Growth
            </span>
          )}
          {tpl.badge === "CAROUSEL" && (
            <span className="rounded bg-[#0084ff]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#4da6ff]">
              Carousel
            </span>
          )}
          {tpl.badge === "LIVE" && (
            <span className="rounded bg-[#f04438]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#f87171]">
              Live
            </span>
          )}
        </div>

        <h4 className="mt-3 text-sm font-semibold leading-snug text-[var(--lg-text-primary)]">
          {tpl.title}
        </h4>
        <p className="mt-1 text-xs leading-relaxed text-[var(--lg-text-muted)]">
          {tpl.description}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[var(--lg-glass-border)] pt-2.5 text-[11px]">
        <span className="font-medium text-[var(--lg-text-secondary)]">
          {tpl.mode === "flow" ? "Flow Builder" : "Quick Automation"}
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-[var(--lg-accent-text)] group-hover:translate-x-0.5 transition-transform">
          Install
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
