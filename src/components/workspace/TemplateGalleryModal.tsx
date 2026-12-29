"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, Workflow, X, Zap } from "lucide-react";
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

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
      {/* Exact ManyChat modal anatomy: 1200x756 rounded-lg matte charcoal */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[min(756px,90vh)] w-full max-w-[1200px] flex-col overflow-hidden rounded-lg border border-white/10 bg-[#1a1a1a] text-[#f3f3f3] shadow-2xl"
      >
        {/* Header: Templates | + Start From Scratch | × */}
        <header className="flex items-center justify-between gap-3 px-6 pb-3 pt-5">
          <h2 className="text-lg font-bold tracking-tight">Templates</h2>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/studio"
              onClick={onClose}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/15 bg-[#222222] px-3.5 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-[#2a2a2a]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Start From Scratch
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close templates"
              className="flex h-8 w-8 items-center justify-center rounded-md text-white/65 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Full-width Search Bar below header (exact ManyChat placement) */}
        <div className="px-6 pb-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Instagram templates..."
              aria-label="Search Instagram templates"
              className="h-10 w-full rounded-md border border-white/10 bg-[#141414] pl-10 pr-4 text-sm text-white placeholder:text-white/40 focus:border-[#0084ff] focus:outline-none"
            />
          </div>
        </div>

        {/* Body: Clean Left Text Filter Rail + 3-Col Clean Card Grid */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <aside className="shrink-0 space-y-5 overflow-y-auto px-4 pb-6 md:w-[210px]">
            <button
              type="button"
              onClick={() => setFilter({ kind: "ALL" })}
              className={`block w-full rounded-md px-3 py-2 text-left text-[13px] font-medium transition ${
                filter.kind === "ALL"
                  ? "bg-[#383838] font-semibold text-white"
                  : "text-white/75 hover:bg-white/5 hover:text-white"
              }`}
            >
              All templates
            </button>

            <div className="space-y-1">
              <h3 className="px-3 pb-1 text-[13px] font-bold text-white">
                By goal
              </h3>
              {TEMPLATE_GOALS.map((g) => {
                const active = filter.kind === "GOAL" && filter.value === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setFilter({ kind: "GOAL", value: g.id })}
                    className={`block w-full rounded-md px-3 py-1.5 text-left text-[13px] transition ${
                      active
                        ? "bg-[#383838] font-semibold text-white"
                        : "text-white/75 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              <h3 className="px-3 pb-1 text-[13px] font-bold text-white">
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
                    className={`block w-full rounded-md px-3 py-1.5 text-left text-[13px] transition ${
                      active
                        ? "bg-[#383838] font-semibold text-white"
                        : "text-white/75 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right 3-Column Scrollable Grid */}
          <div className="flex-1 space-y-7 overflow-y-auto px-5 pb-6">
            {recommended.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-base font-bold">Recommended</h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {recommended.map((tpl) => (
                    <TemplateCard key={tpl.id} tpl={tpl} onSelect={onClose} />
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
                <div className="rounded-md border border-dashed border-white/15 p-10 text-center text-sm text-white/55">
                  No templates match your search.{" "}
                  <Link
                    href="/dashboard/studio"
                    onClick={onClose}
                    className="font-semibold text-[#4da6ff] hover:underline"
                  >
                    Start from scratch
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      className="flex min-h-[212px] flex-col justify-between rounded-md border border-white/10 bg-[#141414] p-5 transition hover:border-white/30 hover:bg-[#1e1e1e]"
    >
      <div>
        <h4 className="line-clamp-2 text-[17px] font-bold leading-snug text-white">
          {tpl.title}
        </h4>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-white/60">
          {tpl.description}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/55">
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
                  className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"
                  style={{ backgroundColor: "#bb4f00" }}
                >
                  POPULAR
                </span>
              ) : (
                <span
                  key={badge}
                  className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#141414]"
                >
                  AI
                </span>
              )
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
