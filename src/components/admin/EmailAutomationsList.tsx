"use client";

import React, { useMemo, useState } from "react";
import {
  Folder,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  Workflow,
} from "lucide-react";
import type { SystemEmailTemplateDto } from "@/lib/systemEmails";
import { isBuiltInEmailSlug } from "@/lib/systemEmails";

type FolderKey = "all" | "system" | "growth" | "marketing" | "custom";

function getEmailMeta(slug: string): {
  folder: Exclude<FolderKey, "all">;
  badge: string;
  summary: string;
  vars: string[];
} {
  switch (slug) {
    case "verify-email":
      return {
        folder: "system",
        badge: "SECURITY",
        summary: "Sent on signup & 2FA login with one-time code",
        vars: ["{{name}}", "{{code}}"],
      };
    case "reset-password":
      return {
        folder: "system",
        badge: "SECURITY",
        summary: "Sent when user requests a password reset link",
        vars: ["{{name}}", "{{url}}"],
      };
    case "welcome":
      return {
        folder: "growth",
        badge: "ONBOARDING",
        summary: "Auto-sent once email is verified & user is onboarded",
        vars: ["{{name}}", "{{url}}"],
      };
    case "newsletter-welcome":
      return {
        folder: "growth",
        badge: "NEWSLETTER",
        summary: "Auto-sent when a visitor subscribes from the footer",
        vars: ["{{name}}", "{{email}}"],
      };
    case "marketing":
      return {
        folder: "marketing",
        badge: "CAMPAIGN",
        summary: "Used for admin newsletter broadcasts to subscribers",
        vars: ["{{name}}", "{{email}}"],
      };
    default:
      return {
        folder: "custom",
        badge: "CUSTOM",
        summary: "Custom saved template available in Broadcast composer",
        vars: ["{{name}}", "{{url}}"],
      };
  }
}

export default function EmailAutomationsList({
  templates,
  smtpConfigured,
  onOpenFlow,
  onEditTemplate,
  onNewTemplate,
  onDeleteCustom,
}: {
  templates: SystemEmailTemplateDto[];
  smtpConfigured: boolean;
  onOpenFlow: (slug: string) => void;
  onEditTemplate: (slug: string) => void;
  onNewTemplate: () => void;
  onDeleteCustom: (slug: string) => void;
}) {
  const [folder, setFolder] = useState<FolderKey>("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const counts = useMemo(() => {
    const c = { all: templates.length, system: 0, growth: 0, marketing: 0, custom: 0 };
    for (const t of templates) {
      c[getEmailMeta(t.slug).folder] += 1;
    }
    return c;
  }, [templates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      const meta = getEmailMeta(t.slug);
      if (folder !== "all" && meta.folder !== folder) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        meta.badge.toLowerCase().includes(q) ||
        meta.summary.toLowerCase().includes(q)
      );
    });
  }, [templates, folder, search]);

  const folders: Array<{ key: FolderKey; label: string; count: number }> = [
    { key: "all", label: "All Emails", count: counts.all },
    { key: "system", label: "System", count: counts.system },
    { key: "growth", label: "Onboarding & Growth", count: counts.growth },
    { key: "marketing", label: "Marketing", count: counts.marketing },
    { key: "custom", label: "Custom", count: counts.custom },
  ];

  return (
    <div className="space-y-4">
      {/* Header matching My Automations */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Email Studio
          </h1>
          <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
            Click any email automation to open its Flow Builder, or edit directly.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewTemplate}
          className="lg-prominent inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-5 font-mono text-[11px] font-bold uppercase tracking-wider"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New Template
        </button>
      </div>

      {/* Folder Tabs Bar */}
      <div className="no-scrollbar flex max-w-full items-center overflow-x-auto">
        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-1">
          {folders.map((f) => {
            const active = folder === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFolder(f.key)}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#0f0f0f] text-white"
                    : "text-[var(--lg-text-primary)] hover:bg-[var(--lg-surface-2)]"
                }`}
              >
                <Folder className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                <span>{f.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? "text-white/75" : "text-[var(--lg-text-muted)]"
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search + View Toggle Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lg-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all Email Templates"
            className="h-11 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] pl-11 pr-4 text-xs focus:border-[#0f0f0f] focus:outline-none"
          />
        </div>

        <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-1">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="List view"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition ${
              viewMode === "list"
                ? "bg-[#0f0f0f] text-white"
                : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition ${
              viewMode === "grid"
                ? "bg-[#0f0f0f] text-white"
                : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* List or Grid View */}
      {filtered.length === 0 ? (
        <div className="lg-squircle-inner lg-surface-card p-10 text-center text-xs text-[var(--lg-text-muted)]">
          No email templates match this filter.
        </div>
      ) : viewMode === "list" ? (
        <div className="lg-squircle-inner lg-surface-card overflow-hidden">
          <div className="hidden grid-cols-[1fr_110px_190px] items-center border-b border-[var(--lg-glass-border)] px-5 py-3 text-xs font-semibold text-[var(--lg-text-muted)] sm:grid">
            <span>Name</span>
            <span className="text-center">Storage</span>
            <span className="text-right">Actions</span>
          </div>

          <ul className="divide-y divide-[var(--lg-glass-border)]">
            {filtered.map((tpl) => {
              const meta = getEmailMeta(tpl.slug);
              const isCustom = !isBuiltInEmailSlug(tpl.slug);
              return (
                <li
                  key={tpl.slug}
                  onClick={() => onOpenFlow(tpl.slug)}
                  className="flex cursor-pointer flex-col gap-3 px-5 py-4 transition hover:bg-[var(--lg-surface-2)]/55 sm:grid sm:grid-cols-[1fr_110px_190px] sm:items-center"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                        style={
                          smtpConfigured
                            ? { backgroundColor: "#79ff72", color: "#0f0f0f" }
                            : {
                                backgroundColor: "var(--lg-negative-bg)",
                                color: "var(--lg-negative-text)",
                              }
                        }
                      >
                        {smtpConfigured ? "LIVE" : "SMTP OFF"}
                      </span>
                      <span className="truncate text-sm font-bold text-[var(--lg-text-primary)]">
                        {tpl.name}
                      </span>
                      <span className="rounded-full bg-[#dcfce7] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#15803d]">
                        {meta.badge}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--lg-text-muted)]">
                      <span className="h-2 w-2 rounded-full bg-[#15803d]" />
                      <span className="truncate">{meta.summary}</span>
                      {meta.vars.map((v) => (
                        <span
                          key={v}
                          className="rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--lg-text-primary)]"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center sm:justify-center">
                    <span className="rounded-full bg-[var(--lg-surface-2)] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--lg-text-muted)]">
                      {tpl.updatedAt ? "Saved" : "Default"}
                    </span>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-1.5 sm:justify-end"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenFlow(tpl.slug)}
                      className="lg-jelly-btn inline-flex h-8 items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 font-mono text-[10px] font-bold uppercase hover:bg-[#0f0f0f] hover:text-[#fff100]"
                    >
                      <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
                      Flow
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditTemplate(tpl.slug)}
                      aria-label={`Edit ${tpl.name}`}
                      title="Edit template"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)] hover:bg-[#fff100]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustom(tpl.slug)}
                        aria-label={`Delete ${tpl.name}`}
                        title="Delete custom template"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] text-[var(--lg-negative-text)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => {
            const meta = getEmailMeta(tpl.slug);
            const isCustom = !isBuiltInEmailSlug(tpl.slug);
            return (
              <div
                key={tpl.slug}
                onClick={() => onOpenFlow(tpl.slug)}
                className="lg-squircle-inner lg-surface-card flex cursor-pointer flex-col justify-between gap-4 p-5 transition hover:-translate-y-0.5 hover:border-[#0f0f0f]/30"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                      style={
                        smtpConfigured
                          ? { backgroundColor: "#79ff72", color: "#0f0f0f" }
                          : {
                              backgroundColor: "var(--lg-negative-bg)",
                              color: "var(--lg-negative-text)",
                            }
                      }
                    >
                      {smtpConfigured ? "LIVE" : "SMTP OFF"}
                    </span>
                    <span className="rounded-full bg-[#dcfce7] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#15803d]">
                      {meta.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold">{tpl.name}</h3>
                  <p className="text-xs leading-relaxed text-[var(--lg-text-muted)]">
                    {meta.summary}
                  </p>
                </div>

                <div
                  className="flex items-center justify-between border-t border-[var(--lg-glass-border)] pt-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onOpenFlow(tpl.slug)}
                    className="lg-jelly-btn inline-flex h-8 items-center gap-1 rounded-full bg-[#0f0f0f] px-3 font-mono text-[10px] font-bold uppercase text-[#fff100]"
                  >
                    <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
                    Open Flow
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditTemplate(tpl.slug)}
                      aria-label={`Edit ${tpl.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustom(tpl.slug)}
                        aria-label={`Delete ${tpl.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] text-[var(--lg-negative-text)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
