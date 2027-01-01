"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Folder,
  History,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellyTabs from "@/components/ui/JellyTabs";
import {
  fetchCachedJson,
  invalidateCachedJson,
  peekCachedJson,
} from "@/lib/clientCache";
import type { AutomationRuleItem } from "./types";

const TemplateGalleryModal = dynamic(() => import("./TemplateGalleryModal"), {
  ssr: false,
});

export default function AutomationsView() {
  const router = useRouter();
  const [rules, setRules] = useState<AutomationRuleItem[]>(
    () => peekCachedJson<{ rules?: AutomationRuleItem[] }>("/api/rules")?.rules || []
  );
  const [search, setSearch] = useState("");
  const [triggerFilter, setTriggerFilter] = useState("ALL");
  const [stateFilter, setStateFilter] = useState<"ALL" | "LIVE" | "PAUSED">(
    "ALL"
  );
  const [folderFilter, setFolderFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [backfillRule, setBackfillRule] = useState<AutomationRuleItem | null>(
    null
  );
  const [backfillLoading, setBackfillLoading] = useState(false);
  const [backfillSubmitting, setBackfillSubmitting] = useState(false);
  const [backfillError, setBackfillError] = useState<string | null>(null);
  const [backfillPreview, setBackfillPreview] = useState<{
    totalScanned: number;
    eligibleCount: number;
    skippedCount: number;
    demo?: boolean;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadRules = useCallback(async (bust = false) => {
    if (bust) invalidateCachedJson("/api/");
    const data = await fetchCachedJson<{ rules?: AutomationRuleItem[] }>(
      "/api/rules"
    );
    if (data?.rules) {
      setRules(data.rules);
    }
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2500);
  };

  const closeBackfillModal = useCallback(() => {
    setBackfillRule(null);
    setBackfillLoading(false);
    setBackfillSubmitting(false);
    setBackfillError(null);
    setBackfillPreview(null);
  }, []);

  useEffect(() => {
    if (!backfillRule) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !backfillSubmitting) {
        closeBackfillModal();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [backfillRule, backfillSubmitting, closeBackfillModal]);

  const openBackfillModal = async (rule: AutomationRuleItem) => {
    setBackfillRule(rule);
    setBackfillLoading(true);
    setBackfillError(null);
    setBackfillPreview(null);
    try {
      const res = await fetch(
        `/api/rules/${encodeURIComponent(rule.id)}/backfill`,
        { method: "GET" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBackfillError(
          typeof data.error === "string"
            ? data.error
            : "Could not scan past comments."
        );
        return;
      }
      setBackfillPreview({
        totalScanned: Number(data.totalScanned || 0),
        eligibleCount: Number(data.eligibleCount || 0),
        skippedCount: Number(data.skippedCount || 0),
        demo: Boolean(data.demo),
      });
    } catch {
      setBackfillError("Network error while scanning past comments.");
    } finally {
      setBackfillLoading(false);
    }
  };

  const confirmBackfill = async () => {
    if (!backfillRule) return;
    setBackfillSubmitting(true);
    setBackfillError(null);
    try {
      const res = await fetch(
        `/api/rules/${encodeURIComponent(backfillRule.id)}/backfill`,
        { method: "POST" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBackfillError(
          typeof data.error === "string"
            ? data.error
            : "Could not queue backfill DMs."
        );
        return;
      }
      const queued = Number(data.queuedCount || 0);
      const pacing = Number(data.pacingPerMinute || 10);
      showToast(
        queued > 0
          ? `Queued ${queued} backfill DM${queued === 1 ? "" : "s"} (${pacing}/min safe pacing).`
          : "No new eligible comments to queue."
      );
      closeBackfillModal();
      await loadRules(true);
    } catch {
      setBackfillError("Network error while queueing backfill DMs.");
    } finally {
      setBackfillSubmitting(false);
    }
  };

  const handleToggle = async (r: AutomationRuleItem) => {
    const res = await fetch(`/api/rules/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !r.isActive }),
    });
    if (res.ok) {
      showToast(`${r.name} is now ${!r.isActive ? "LIVE" : "PAUSED"}.`);
      await loadRules(true);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/rules/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Automation deleted.");
      await loadRules(true);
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
      await loadRules(true);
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
      <div className="flex flex-wrap items-center justify-between gap-3 md:flex-nowrap">
        <div className="min-w-0 flex-1">
          <h1 className="heading-balance font-display text-2xl font-semibold tracking-[-0.025em]">
            My Automations
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              let showModal = true;
              try {
                if (localStorage.getItem("u_4c7b") === "false") {
                  showModal = false;
                }
              } catch {
                // ignore storage errors
              }
              if (showModal) setTemplatesOpen(true);
              else router.push("/dashboard/studio");
            }}
            className="lg-prominent inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 font-mono text-xs font-bold uppercase tracking-[0.04em] md:min-h-[40px] xl:px-5"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Automation
          </button>
        </div>
      </div>

      {/* Folder Cards Row (ManyChat /cms style) */}
      <div className="no-scrollbar overflow-x-auto pb-1">
        <JellyTabs<string>
          ariaLabel="Automation folders"
          value={folderFilter}
          onChange={setFolderFilter}
          size="sm"
          variant="light"
          className="flex-nowrap"
          items={["ALL", ...folders, "UNFILED"].map((f) => {
            const count =
              f === "ALL"
                ? rules.length
                : f === "UNFILED"
                  ? rules.filter((r) => !r.folder?.trim()).length
                  : rules.filter((r) => (r.folder || "").trim() === f).length;
            return {
              value: f,
              label: (
                <>
                  <Folder className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {f === "ALL"
                      ? "All Automations"
                      : f === "UNFILED"
                        ? "Unfiled"
                        : f}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums opacity-75">
                    {count}
                  </span>
                </>
              ),
            };
          })}
        />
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
              className="h-10 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] pl-9 pr-3 text-base sm:text-xs"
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

        <JellyTabs<"list" | "grid">
          ariaLabel="View mode"
          value={viewMode}
          onChange={setViewMode}
          size="sm"
          variant="light"
          items={[
            {
              value: "list",
              label: (
                <>
                  <List className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">List view</span>
                </>
              ),
            },
            {
              value: "grid",
              label: (
                <>
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">Grid view</span>
                </>
              ),
            },
          ]}
        />
      </div>

      {/* Rules List or Grid */}
      {filtered.length === 0 ? (
        <div className="lg-squircle-inner lg-surface-card p-10 text-center">
          <p className="text-sm font-medium text-[var(--lg-text-primary)]">
            No automations match your filters.
          </p>
          <Link
            href="/dashboard/studio"
            className="lg-prominent mt-4 inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full px-5 font-mono text-xs font-bold uppercase tracking-[0.04em]"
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
                      className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide"
                      style={
                        r.isActive
                          ? {
                              backgroundColor: "var(--mc-live-bg)",
                              color: "var(--mc-live-text)",
                            }
                          : {
                              backgroundColor: "var(--mc-stopped-bg)",
                              color: "var(--mc-stopped-text)",
                            }
                      }
                    >
                      {r.isActive ? "LIVE" : "STOPPED"}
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
                      {r.triggerType === "COMMENT" && (
                        <button
                          type="button"
                          onClick={() => openBackfillModal(r)}
                          aria-label={`Backfill past comments for ${r.name}`}
                          title="Backfill past comments"
                          className="p-1.5 text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                        >
                          <History className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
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
          <div className="grid grid-cols-12 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/60 px-4 py-2 text-[11px] font-semibold text-[var(--lg-text-muted)]">
            <span className="col-span-7 sm:col-span-6">Name</span>
            <span className="col-span-2 hidden text-right sm:block">Runs</span>
            <span className="col-span-2 hidden text-right sm:block">CTR</span>
            <span className="col-span-5 text-right sm:col-span-2">Actions</span>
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
              const triggerPhrase =
                r.triggerType === "COMMENT"
                  ? `User comments on ${r.mediaId === "ALL" ? "any Post or Reel" : "specific Post or Reel"}`
                  : r.triggerType === "STORY_REPLY"
                    ? "User replies to a Story"
                    : r.triggerType === "STORY_MENTION"
                      ? "User mentions you in a Story"
                      : r.triggerType === "DEFAULT_FALLBACK"
                        ? "Default fallback reply"
                        : "User sends a Direct Message";

              return (
                <li
                  key={r.id}
                  className="px-4 py-3 transition-colors hover:bg-[var(--lg-surface-2)]/40"
                >
                  <div className="grid grid-cols-12 items-center gap-2">
                    <div className="col-span-7 flex min-w-0 items-center gap-2.5 sm:col-span-6">
                      <span
                        className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide"
                        style={
                          r.isActive
                            ? {
                                backgroundColor: "var(--mc-live-bg)",
                                color: "var(--mc-live-text)",
                              }
                            : {
                                backgroundColor: "var(--mc-stopped-bg)",
                                color: "var(--mc-stopped-text)",
                              }
                        }
                      >
                        {r.isActive ? "LIVE" : "STOPPED"}
                      </span>
                      <Link
                        href={`/dashboard/studio?edit=${encodeURIComponent(r.id)}`}
                        className="truncate text-sm font-semibold text-[var(--lg-text-primary)] hover:text-[var(--lg-accent-text)]"
                      >
                        {r.name}
                      </Link>
                      {r.requireFollow && (
                        <span className="hidden shrink-0 items-center justify-center rounded-full bg-[#98e891] px-2.5 py-1 font-mono text-[10px] font-bold uppercase leading-none text-[#0f0f0f] sm:inline-flex">
                          Follow Gate
                        </span>
                      )}
                      {r.carouselJson && (
                        <span className="hidden shrink-0 items-center justify-center rounded-full bg-[#d2b6de] px-2.5 py-1 font-mono text-[10px] font-bold uppercase leading-none text-[#0f0f0f] sm:inline-flex">
                          Carousel
                        </span>
                      )}
                    </div>

                    <span className="col-span-2 hidden text-right font-mono text-xs tabular-nums text-[var(--lg-text-primary)] sm:block">
                      {r.triggerCount}
                    </span>
                    <span className="col-span-2 hidden text-right font-mono text-xs tabular-nums text-[var(--lg-text-muted)] sm:block">
                      {r.triggerCount > 0 ? `${ctr}%` : "n/a"}
                    </span>

                    <div className="col-span-5 flex items-center justify-end gap-1 sm:col-span-2">
                      {r.triggerType === "COMMENT" && (
                        <button
                          type="button"
                          onClick={() => openBackfillModal(r)}
                          aria-label={`Backfill past comments for ${r.name}`}
                          title="Backfill past comments"
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 font-mono text-[10px] font-bold uppercase text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
                        >
                          <History className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden lg:inline">Backfill</span>
                        </button>
                      )}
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

                  {/* Nested trigger sub-row (always visible, ManyChat style) */}
                  <div className="mt-2 grid grid-cols-12 items-center gap-2 pl-1">
                    <div className="col-span-9 flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-[var(--lg-text-muted)] sm:col-span-6">
                      <span
                        className="inline-block h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: r.isActive
                            ? "#007257"
                            : "var(--lg-text-muted)",
                        }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{triggerPhrase}</span>
                      {r.matchMode !== "ANY" && kwList.length > 0 && (
                        <>
                          <span>and contains</span>
                          {kwList.slice(0, 3).map((kw) => (
                            <span
                              key={kw}
                              className="rounded-md bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--lg-text-primary)]"
                            >
                              {kw}
                            </span>
                          ))}
                          {kwList.length > 3 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpanded((p) => ({
                                  ...p,
                                  [r.id]: !p[r.id],
                                }))
                              }
                              className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[var(--lg-accent-text)] hover:underline"
                            >
                              +{kwList.length - 3} more
                              {isOpen ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                            </button>
                          )}
                        </>
                      )}
                    </div>

                    <div className="col-span-3 flex items-center justify-end gap-2 sm:col-span-6">
                      <button
                        type="button"
                        onClick={() => handleToggle(r)}
                        aria-label={`Toggle ${r.name} ${r.isActive ? "off" : "on"}`}
                        className={`lg-jelly-btn inline-flex h-8 items-center rounded-full px-3.5 font-mono text-[10px] font-bold uppercase transition ${
                          r.isActive
                            ? "bg-[#79ff72] text-[#0f0f0f]"
                            : "bg-[var(--lg-surface-2)] text-[var(--lg-text-muted)] hover:text-[#0f0f0f]"
                        }`}
                      >
                        {r.isActive ? "On" : "Off"}
                      </button>
                    </div>
                  </div>

                  {isOpen && kwList.length > 3 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 pl-4">
                      {kwList.slice(3).map((kw) => (
                        <span
                          key={kw}
                          className="rounded-md bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--lg-text-primary)]"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {templatesOpen && (
        <TemplateGalleryModal
          open={templatesOpen}
          onClose={() => setTemplatesOpen(false)}
        />
      )}

      {backfillRule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="backfill-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !backfillSubmitting) {
              closeBackfillModal();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-6 text-[var(--lg-text-primary)] shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--lg-text-muted)]">
                  Comment Backfill
                </p>
                <h2
                  id="backfill-modal-title"
                  className="mt-1 font-display text-lg font-semibold"
                >
                  {backfillRule.name}
                </h2>
              </div>
              <button
                type="button"
                disabled={backfillSubmitting}
                onClick={closeBackfillModal}
                aria-label="Close backfill modal"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5">
              {backfillLoading ? (
                <div className="flex items-center justify-center gap-2.5 rounded-2xl bg-[var(--lg-surface-2)] py-8 text-sm text-[var(--lg-text-muted)]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Scanning past comments...
                </div>
              ) : backfillError ? (
                <div className="rounded-2xl border border-[var(--lg-negative-text)]/25 bg-[var(--lg-negative-bg)] px-4 py-3 text-xs font-medium text-[var(--lg-negative-text)]">
                  {backfillError}
                </div>
              ) : backfillPreview ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-2xl bg-[var(--lg-surface-2)] p-3">
                      <p className="font-mono text-xl font-bold tabular-nums">
                        {backfillPreview.totalScanned}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--lg-text-muted)]">
                        Scanned
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[var(--lg-positive-bg)] p-3 text-[var(--lg-positive-text)]">
                      <p className="font-mono text-xl font-bold tabular-nums">
                        {backfillPreview.eligibleCount}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium">
                        Eligible
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[var(--lg-surface-2)] p-3">
                      <p className="font-mono text-xl font-bold tabular-nums text-[var(--lg-text-muted)]">
                        {backfillPreview.skippedCount}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--lg-text-muted)]">
                        Skipped
                      </p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--lg-text-muted)]">
                    Matching comments not already queued will be staggered as safe
                    pending DM jobs (capped at 100 per run) so they are sent
                    safely without spam flags.
                    {backfillPreview.demo ? " (Demo preview data.)" : ""}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={backfillSubmitting}
                onClick={closeBackfillModal}
                className="inline-flex min-h-[42px] items-center rounded-full border border-[var(--lg-glass-border)] px-4 text-xs font-semibold text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-2)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  backfillLoading ||
                  backfillSubmitting ||
                  !backfillPreview ||
                  backfillPreview.eligibleCount <= 0
                }
                onClick={confirmBackfill}
                className="lg-prominent inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 font-mono text-xs font-bold uppercase tracking-[0.04em] disabled:opacity-50"
              >
                {backfillSubmitting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                {backfillSubmitting ? "Queueing..." : "Queue Backfill DMs"}
              </button>
            </div>
          </div>
        </div>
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
