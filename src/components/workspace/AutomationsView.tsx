"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Folder,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import type { AutomationRuleItem } from "./types";

export default function AutomationsView() {
  const [rules, setRules] = useState<AutomationRuleItem[]>([]);
  const [search, setSearch] = useState("");
  const [triggerFilter, setTriggerFilter] = useState("ALL");
  const [stateFilter, setStateFilter] = useState<"ALL" | "LIVE" | "PAUSED">(
    "ALL"
  );
  const [folderFilter, setFolderFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadRules = useCallback(async () => {
    const res = await fetch("/api/rules");
    if (res.ok) {
      const data = await res.json();
      setRules(data.rules || []);
    }
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2500);
  };

  const handleToggle = async (r: AutomationRuleItem) => {
    const res = await fetch(`/api/rules/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !r.isActive }),
    });
    if (res.ok) {
      showToast(`${r.name} is now ${!r.isActive ? "LIVE" : "PAUSED"}.`);
      await loadRules();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/rules/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Automation deleted.");
      await loadRules();
    }
  };

  const handleDuplicate = async (r: AutomationRuleItem) => {
    const res = await fetch("/api/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId: r.accountId,
        name: `${r.name} (Copy)`,
        folder: r.folder || null,
        triggerType: r.triggerType,
        mediaId: r.mediaId || "ALL",
        mediaCaption: r.mediaCaption || null,
        keywords: r.keywords,
        matchMode: r.matchMode,
        dmMessage: r.dmMessage,
        buttonTitle: r.buttonTitle || null,
        buttonUrl: r.buttonUrl || null,
        button2Title: r.button2Title || null,
        button2Url: r.button2Url || null,
        carouselJson: r.carouselJson || null,
        trackLinks: r.trackLinks ?? true,
        publicReplyEnabled: r.publicReplyEnabled,
        publicReplyText: r.publicReplyText || null,
        requireFollow: Boolean(r.requireFollow),
        followPromptMessage: r.followPromptMessage || null,
        followButtonLabel: r.followButtonLabel || null,
        notFollowingMessage: r.notFollowingMessage || null,
        followUpEnabled: Boolean(r.followUpEnabled),
        followUpDelayHours: r.followUpDelayHours ?? 23,
        followUpMessage: r.followUpMessage || null,
        isActive: false,
      }),
    });
    if (res.ok) {
      showToast(`Duplicated "${r.name}".`);
      await loadRules();
    }
  };

  const folders = useMemo(() => {
    const set = new Set<string>();
    rules.forEach((r) => {
      if (r.folder?.trim()) set.add(r.folder.trim());
    });
    return Array.from(set);
  }, [rules]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (triggerFilter !== "ALL" && r.triggerType !== triggerFilter) {
        return false;
      }
      if (stateFilter === "LIVE" && !r.isActive) return false;
      if (stateFilter === "PAUSED" && r.isActive) return false;
      if (folderFilter === "UNFILED" && r.folder?.trim()) return false;
      if (
        folderFilter !== "ALL" &&
        folderFilter !== "UNFILED" &&
        (r.folder || "").trim() !== folderFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.keywords.toLowerCase().includes(q)
      );
    });
  }, [rules, search, triggerFilter, stateFilter, folderFilter]);

  return (
    <div className="space-y-5 text-[var(--lg-text-primary)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="heading-balance font-display text-3xl font-semibold tracking-[-0.025em]">
            My Automations
          </h1>
          <p className="mt-1 text-sm text-[var(--lg-text-muted)]">
            Organize triggers, folders, Follow Gates, and live CTR rollups.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/studio"
            className="lg-prominent inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Automation
          </Link>
        </div>
      </div>

      {/* ManyChat-style Automation Sub-Nav */}
      <div className="flex gap-1 border-b border-[var(--lg-glass-border)]">
        <Link
          href="/dashboard/automations"
          aria-current="page"
          className="border-b-2 border-[var(--lg-accent-fill)] px-3.5 py-2.5 text-sm font-semibold text-[var(--lg-text-primary)]"
        >
          My Automations
        </Link>
        <Link
          href="/dashboard/basic"
          className="border-b-2 border-transparent px-3.5 py-2.5 text-sm font-medium text-[var(--lg-text-muted)] transition hover:text-[var(--lg-text-primary)]"
        >
          Basic
        </Link>
      </div>

      {/* Folder Cards Row (ManyChat /cms style) */}
      <div className="flex flex-wrap items-center gap-2">
        {["ALL", ...folders, "UNFILED"].map((f) => {
          const count =
            f === "ALL"
              ? rules.length
              : f === "UNFILED"
                ? rules.filter((r) => !r.folder?.trim()).length
                : rules.filter((r) => (r.folder || "").trim() === f).length;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition ${
                folderFilter === f
                  ? "border-[var(--lg-accent-fill)] bg-[var(--lg-surface)] text-[var(--lg-accent-text)] shadow-sm"
                  : "border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]"
              }`}
            >
              <Folder className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {f === "ALL" ? "All Automations" : f === "UNFILED" ? "Unfiled" : f}
              </span>
              <span className="font-mono text-[10px] tabular-nums opacity-75">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lg-text-muted)]"
              aria-hidden="true"
            />
            <input
              aria-label="Search all automations"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search all Automations"
              className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] pl-9 pr-3 text-xs"
            />
          </div>

          <JellySelect
            ariaLabel="Filter by trigger type"
            value={triggerFilter}
            onChange={setTriggerFilter}
            className="min-w-[150px]"
            options={[
              { value: "ALL", label: "Any Trigger" },
              { value: "COMMENT", label: "Post / Reel Comment" },
              { value: "STORY_REPLY", label: "Story Reply" },
              { value: "STORY_MENTION", label: "Story Mention" },
              { value: "DM", label: "DM Keyword" },
              { value: "DEFAULT_FALLBACK", label: "Default Reply" },
            ]}
          />

          <JellySelect
            ariaLabel="Filter by status"
            value={stateFilter}
            onChange={(v) => setStateFilter(v as "ALL" | "LIVE" | "PAUSED")}
            className="min-w-[130px]"
            options={[
              { value: "ALL", label: "Any State" },
              { value: "LIVE", label: "LIVE" },
              { value: "PAUSED", label: "PAUSED" },
            ]}
          />
        </div>

        <div className="inline-flex rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-1">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="List view"
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              viewMode === "list"
                ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                : "text-[var(--lg-text-muted)]"
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              viewMode === "grid"
                ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                : "text-[var(--lg-text-muted)]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Rules List or Grid */}
      {filtered.length === 0 ? (
        <div className="lg-squircle-inner lg-surface-card p-10 text-center">
          <p className="text-sm font-medium text-[var(--lg-text-primary)]">
            No automations match your filters.
          </p>
          <Link
            href="/dashboard/studio"
            className="lg-prominent mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Create automation
          </Link>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => {
            const ctr =
              r.triggerCount > 0
                ? Math.round(((r.clicks || 0) / r.triggerCount) * 100)
                : 0;
            return (
              <div
                key={r.id}
                className="lg-squircle-inner lg-surface-card flex flex-col justify-between p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
                      style={
                        r.isActive
                          ? {
                              backgroundColor: "var(--lg-positive-bg)",
                              color: "var(--lg-positive-text)",
                            }
                          : {
                              backgroundColor: "var(--lg-surface-2)",
                              color: "var(--lg-text-muted)",
                            }
                      }
                    >
                      {r.isActive ? "LIVE" : "PAUSED"}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                      {r.triggerType}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold">{r.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--lg-text-muted)]">
                    {r.dmMessage}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--lg-glass-border)] pt-3 text-xs">
                  <span className="font-mono tabular-nums text-[var(--lg-text-secondary)]">
                    {r.triggerCount} runs · {ctr}% CTR
                  </span>
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/dashboard/studio?edit=${encodeURIComponent(r.id)}`}
                        aria-label={`Edit ${r.name}`}
                        className="p-1.5 text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleToggle(r)}
                        className="px-1.5 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
                      >
                        {r.isActive ? "Pause" : "Resume"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        aria-label={`Delete ${r.name}`}
                        className="p-1 text-[var(--lg-text-muted)] hover:text-[var(--lg-negative-text)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <section className="lg-squircle-inner lg-surface-card overflow-hidden">
          <div className="grid grid-cols-12 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
            <span className="col-span-6 sm:col-span-7">Name</span>
            <span className="col-span-2 hidden text-right sm:block">Runs</span>
            <span className="col-span-1 hidden text-right sm:block">CTR</span>
            <span className="col-span-6 text-right sm:col-span-2">Status</span>
          </div>
          <ul className="divide-y divide-[var(--lg-glass-border)]">
            {filtered.map((r) => {
              const isOpen = Boolean(expanded[r.id]);
              const ctr =
                r.triggerCount > 0
                  ? Math.round(((r.clicks || 0) / r.triggerCount) * 100)
                  : 0;
              const kwList = r.keywords
                .split(",")
                .map((k) => k.trim())
                .filter(Boolean);
              return (
                <li key={r.id} className="px-5 py-3.5">
                  <div className="grid grid-cols-12 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((p) => ({ ...p, [r.id]: !p[r.id] }))
                      }
                      aria-expanded={isOpen}
                      className="col-span-6 flex min-w-0 items-center gap-2 text-left sm:col-span-7"
                    >
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-[var(--lg-text-muted)]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--lg-text-muted)]" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {r.name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="font-mono text-[var(--lg-text-muted)]">
                            {r.triggerType}
                          </span>
                          {r.requireFollow && (
                            <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 font-semibold text-[#1D4ED8]">
                              Follow Gate
                            </span>
                          )}
                          {r.followUpEnabled && (
                            <span className="rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-semibold text-[var(--lg-text-secondary)]">
                              +{r.followUpDelayHours || 23}h
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <span className="col-span-2 hidden text-right font-mono text-xs tabular-nums sm:block">
                      {r.triggerCount}
                    </span>
                    <span className="col-span-1 hidden text-right font-mono text-xs tabular-nums sm:block">
                      {ctr}%
                    </span>

                    <div className="col-span-6 flex items-center justify-end gap-1 sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(r)}
                        className="rounded-full px-2.5 py-1 font-mono text-[10px] font-bold transition hover:opacity-80"
                        style={
                          r.isActive
                            ? {
                                backgroundColor: "var(--lg-positive-bg)",
                                color: "var(--lg-positive-text)",
                              }
                            : {
                                backgroundColor: "var(--lg-surface-2)",
                                color: "var(--lg-text-muted)",
                              }
                        }
                      >
                        {r.isActive ? "LIVE" : "PAUSED"}
                      </button>
                      <Link
                        href={`/dashboard/studio?edit=${encodeURIComponent(r.id)}`}
                        aria-label={`Edit ${r.name}`}
                        title="Edit automation"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(r)}
                        aria-label={`Duplicate ${r.name}`}
                        title="Duplicate automation"
                        className="hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] sm:flex"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        aria-label={`Delete ${r.name}`}
                        title="Delete automation"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--lg-text-muted)] hover:bg-[var(--lg-negative-bg)] hover:text-[var(--lg-negative-text)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="ml-6 mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-[var(--lg-surface-2)] p-3 text-xs">
                      <span className="font-mono text-[10px] uppercase text-[var(--lg-text-muted)]">
                        {r.mediaId === "ALL" ? "All Media" : r.mediaId}:
                      </span>
                      {kwList.length > 0 ? (
                        kwList.map((kw) => (
                          <span
                            key={kw}
                            className="rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 py-0.5 font-mono text-[11px]"
                          >
                            {kw}
                          </span>
                        ))
                      ) : (
                        <span className="text-[var(--lg-text-muted)]">
                          Any text
                        </span>
                      )}
                      <span className="ml-auto font-mono text-[11px] tabular-nums text-[var(--lg-text-secondary)]">
                        {r.clicks || 0} clicks
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--lg-text-primary)] px-4 py-2 text-xs font-semibold text-[var(--lg-surface)] shadow-lg md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
