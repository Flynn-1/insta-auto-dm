"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Film,
  Globe,
  Image as ImageIcon,
  Instagram,
  Loader2,
  MessageCircle,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import PhoneSimulator from "./PhoneSimulator";
import JellySelect from "@/components/ui/JellySelect";
import JellyTabs from "@/components/ui/JellyTabs";
import type {
  AutomationRuleItem,
  DashboardStats,
  IgAccount,
  IgMedia,
  MatchMode,
  TriggerType,
} from "./types";

type MediaFilter = "ALL" | "REELS" | "FEED" | "STORY" | "LIVE" | "DM";

function getMediaKind(item: IgMedia): "REELS" | "FEED" | "STORY" | "LIVE" {
  const product = (item.media_product_type || "").toUpperCase();
  if (product === "STORY") return "STORY";
  if (product === "LIVE") return "LIVE";
  if (product === "REELS" || (item.media_type === "VIDEO" && product !== "FEED")) {
    return "REELS";
  }
  return "FEED";
}

function MediaIcon({ kind }: { kind: "REELS" | "FEED" | "STORY" | "LIVE" }) {
  if (kind === "REELS") return <Film className="h-4 w-4" aria-hidden="true" />;
  if (kind === "STORY")
    return <Sparkles className="h-4 w-4" aria-hidden="true" />;
  if (kind === "LIVE") return <Radio className="h-4 w-4" aria-hidden="true" />;
  return <ImageIcon className="h-4 w-4" aria-hidden="true" />;
}

export default function ReelStudio() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [media, setMedia] = useState<IgMedia[]>([]);
  const [rules, setRules] = useState<AutomationRuleItem[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    activeRules: 0,
    sentCount: 0,
    pendingCount: 0,
    failedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Picker state
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Connected flow builder state
  const [name, setName] = useState("Reel Link Drop");
  const [triggerType, setTriggerType] = useState<TriggerType>("COMMENT");
  const [mediaId, setMediaId] = useState("ALL");
  const [matchMode, setMatchMode] = useState<MatchMode>("CONTAINS");
  const [keywords, setKeywords] = useState("link, guide, send");
  const [dmMessage, setDmMessage] = useState(
    "Hey! Thanks for commenting. Here is the link you asked for:"
  );
  const [buttonTitle, setButtonTitle] = useState("Open Link");
  const [buttonUrl, setButtonUrl] = useState("https://example.com/resource");
  const [publicReplyEnabled, setPublicReplyEnabled] = useState(true);
  const [publicReplyText, setPublicReplyText] = useState(
    "Just sent it to your DMs!"
  );
  const [savingRule, setSavingRule] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, rulesRes, logsRes] = await Promise.all([
        fetch("/api/accounts"),
        fetch("/api/rules"),
        fetch("/api/logs"),
      ]);

      if (accRes.status === 401 || rulesRes.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }

      if (accRes.ok) {
        const data = await accRes.json();
        const list: IgAccount[] = data.accounts || [];
        setAccounts(list);
        setSelectedAccountId((prev) => prev || list[0]?.id || "");
      }
      if (rulesRes.ok) {
        const data = await rulesRes.json();
        setRules(data.rules || []);
      }
      if (logsRes.ok) {
        const data = await logsRes.json();
        if (data.stats) setStats(data.stats);
      }
    } catch {
      setErrorBanner("Could not load studio data. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadWorkspace();
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("connected");
    const err = params.get("error");
    if (connected) showToast(`Connected @${connected}.`);
    if (err) setErrorBanner(err);
  }, [loadWorkspace, showToast]);

  useEffect(() => {
    if (!selectedAccountId) return;
    fetch(`/api/media?accountId=${encodeURIComponent(selectedAccountId)}`)
      .then((r) => (r.ok ? r.json() : { media: [] }))
      .then((d) => setMedia(d.media || []))
      .catch(() => setMedia([]));
  }, [selectedAccountId]);

  const handleCreateDemoAccount = async () => {
    setErrorBanner(null);
    const res = await fetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "my_creator_account" }),
    });
    if (res.ok) {
      showToast("Demo account ready.");
      await loadWorkspace();
    } else {
      setErrorBanner("Could not create demo account. Verify DATABASE_URL.");
    }
  };

  const selectMediaItem = (item: IgMedia) => {
    const kind = getMediaKind(item);
    setMediaId(item.id);
    if (kind === "STORY") {
      setTriggerType("STORY_REPLY");
      setPublicReplyEnabled(false);
    } else {
      setTriggerType("COMMENT");
      if (kind === "LIVE") {
        // Meta disables public replies on Live broadcasts
        setPublicReplyEnabled(false);
      }
    }
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    if (!selectedAccountId) {
      setErrorBanner("Connect Instagram or add a Demo Account first.");
      return;
    }

    setSavingRule(true);
    try {
      const selectedMedia = media.find((m) => m.id === mediaId);
      const isLive = selectedMedia && getMediaKind(selectedMedia) === "LIVE";
      const res = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          name,
          triggerType,
          mediaId,
          mediaCaption: selectedMedia?.caption || null,
          mediaThumbnail: selectedMedia?.thumbnail_url || null,
          keywords,
          matchMode,
          dmMessage,
          buttonTitle: buttonTitle.trim() || null,
          buttonUrl: buttonUrl.trim() || null,
          publicReplyEnabled:
            triggerType === "COMMENT" && !isLive && publicReplyEnabled,
          publicReplyText: publicReplyText.trim() || null,
          isActive: true,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
          typeof err.error === "string"
            ? err.error
            : JSON.stringify(err.error || "Failed to save rule")
        );
      }
      showToast(`Activated "${name}".`);
      await loadWorkspace();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to save automation."
      );
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (rule: AutomationRuleItem) => {
    const res = await fetch(`/api/rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    if (res.ok) {
      showToast(`${rule.name} ${!rule.isActive ? "activated" : "paused"}.`);
      await loadWorkspace();
    }
  };

  const handleDeleteRule = async (id: string) => {
    const res = await fetch(`/api/rules/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Automation deleted.");
      await loadWorkspace();
    }
  };

  const handleSimulateComment = async (text: string) => {
    const res = await fetch("/api/webhook/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId: selectedAccountId,
        triggerType,
        mediaId,
        username: "test_follower",
        text,
      }),
    });
    const data = await res.json();
    await loadWorkspace();
    if (data.matched) showToast(`Test DM matched (${data.status}).`);
    return { matched: Boolean(data.matched), status: data.status };
  };

  const filteredMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return media.filter((item) => {
      const kind = getMediaKind(item);
      if (mediaFilter !== "ALL" && mediaFilter !== "DM" && kind !== mediaFilter) {
        return false;
      }
      if (mediaFilter === "DM") return false;
      if (!q) return true;
      return (
        (item.caption || "").toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [media, mediaFilter, searchQuery]);

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const selectedMedia = media.find((m) => m.id === mediaId);
  const selectedKind = selectedMedia ? getMediaKind(selectedMedia) : null;
  const isLiveSelected = selectedKind === "LIVE";

  const countRulesFor = (mId: string, tType?: TriggerType) =>
    rules.filter(
      (r) =>
        r.isActive &&
        r.mediaId === mId &&
        (!tType || r.triggerType === tType)
    ).length;

  return (
    <div className="space-y-5 text-[var(--lg-text-primary)]">
      {/* Slim studio toolbar + inline telemetry line (no bulky KPI cards) */}
      <div className="flex flex-col gap-3 border-b border-[var(--lg-glass-border)] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em]">
              Studio
            </h1>
            <p className="font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
              <strong className="text-[var(--lg-text-primary)]">
                {stats.activeRules}
              </strong>{" "}
              active ·{" "}
              <strong style={{ color: "var(--lg-positive-text)" }}>
                {stats.sentCount}
              </strong>{" "}
              sent ·{" "}
              <strong className="text-[var(--lg-text-primary)]">
                {stats.pendingCount}
              </strong>{" "}
              queued ·{" "}
              <strong style={{ color: "var(--lg-negative-text)" }}>
                {stats.failedCount}
              </strong>{" "}
              failed
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {accounts.length > 0 && (
            <JellySelect
              ariaLabel="Active Instagram account"
              value={selectedAccountId}
              onChange={setSelectedAccountId}
              className="min-w-[180px]"
              options={accounts.map((acc) => ({
                value: acc.id,
                label: `@${acc.username}${acc.igUserId.startsWith("demo_") ? " (Demo)" : ""}`,
              }))}
            />
          )}
          <button
            type="button"
            onClick={handleCreateDemoAccount}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition-opacity hover:opacity-80"
          >
            <Sparkles
              className="h-3.5 w-3.5 text-[var(--lg-accent-text)]"
              aria-hidden="true"
            />
            Demo
          </button>
          <a
            href="/api/auth/instagram"
            className="lg-prominent inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-semibold"
          >
            <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
            Connect
          </a>
          <button
            type="button"
            onClick={loadWorkspace}
            aria-label="Refresh studio"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)] transition-opacity hover:opacity-80"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-[#FECACA] bg-[var(--lg-negative-bg)] px-4 py-3 text-sm text-[var(--lg-negative-text)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="shrink-0 text-xs font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3-Pane Split Studio Workbench */}
      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT PANE: Searchable Reel / Post / Story / Live / DM Picker */}
        <section
          aria-label="Select Instagram content"
          className="lg-squircle-inner lg-surface-card flex flex-col overflow-hidden lg:col-span-4 xl:col-span-3"
        >
          <div className="space-y-2.5 border-b border-[var(--lg-glass-border)] p-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
              1. Pick Content
            </h2>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lg-text-muted)]"
                aria-hidden="true"
              />
              <label htmlFor="media-picker-search" className="sr-only">
                Search Reels, posts, stories, or live videos
              </label>
              <input
                id="media-picker-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Reels, stories..."
                className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] pl-9 pr-3 text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)]"
              />
            </div>

            <div className="overflow-x-auto pb-0.5">
              <JellyTabs<MediaFilter>
                ariaLabel="Filter content type"
                value={mediaFilter}
                onChange={setMediaFilter}
                size="sm"
                variant="light"
                items={[
                  { value: "ALL", label: "All" },
                  { value: "REELS", label: "Reels" },
                  { value: "FEED", label: "Posts" },
                  { value: "STORY", label: "Stories" },
                  { value: "LIVE", label: "Live" },
                  { value: "DM", label: "DMs" },
                ]}
              />
            </div>
          </div>

          <div className="max-h-[420px] space-y-1 overflow-y-auto p-2 lg:max-h-[600px]">
            {/* Universal targets */}
            {(mediaFilter === "ALL" || mediaFilter === "REELS" || mediaFilter === "FEED") && (
              <PickerRow
                selected={triggerType === "COMMENT" && mediaId === "ALL"}
                icon={<Globe className="h-4 w-4" aria-hidden="true" />}
                badge="ALL MEDIA"
                title="All Posts & Reels"
                meta="Comments across profile"
                activeCount={countRulesFor("ALL", "COMMENT")}
                onClick={() => {
                  setTriggerType("COMMENT");
                  setMediaId("ALL");
                }}
              />
            )}
            {(mediaFilter === "ALL" || mediaFilter === "DM") && (
              <PickerRow
                selected={triggerType === "DM" && mediaId === "ALL"}
                icon={<MessageCircle className="h-4 w-4" aria-hidden="true" />}
                badge="DIRECT DM"
                title="Incoming Direct Messages"
                meta="Any DM matching keywords"
                activeCount={countRulesFor("ALL", "DM")}
                onClick={() => {
                  setTriggerType("DM");
                  setMediaId("ALL");
                  setPublicReplyEnabled(false);
                }}
              />
            )}

            {/* Specific Reels, Posts, Stories, and Live streams */}
            {filteredMedia.map((item) => {
              const kind = getMediaKind(item);
              const thumb = item.thumbnail_url || item.media_url;
              return (
                <PickerRow
                  key={item.id}
                  selected={mediaId === item.id}
                  icon={<MediaIcon kind={kind} />}
                  thumbnailUrl={thumb}
                  badge={kind === "FEED" ? "POST" : kind === "REELS" ? "REEL" : kind}
                  title={item.caption || `Untitled ${kind.toLowerCase()}`}
                  meta={item.id}
                  activeCount={countRulesFor(item.id)}
                  onClick={() => selectMediaItem(item)}
                />
              );
            })}

            {mediaFilter !== "DM" && filteredMedia.length === 0 && (
              <p className="px-3 py-6 text-center text-xs text-[var(--lg-text-muted)]">
                No {mediaFilter === "ALL" ? "media" : mediaFilter.toLowerCase()} matched your search.
              </p>
            )}
          </div>
        </section>

        {/* CENTER PANE: Connected Vertical Flow Pipeline (all editable at once) */}
        <form
          onSubmit={handleSaveRule}
          className="space-y-4 lg:col-span-8 xl:col-span-5"
        >
          {/* Active Target Banner */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 py-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lg-accent-text)]">
                Target:{" "}
                {selectedMedia
                  ? `${selectedKind === "FEED" ? "Post" : selectedKind} · ${selectedMedia.id}`
                  : triggerType === "DM"
                    ? "Incoming Direct Messages"
                    : "All Posts & Reels"}
              </p>
              <p className="truncate text-sm font-medium text-[var(--lg-text-primary)]">
                {selectedMedia?.caption ||
                  (triggerType === "DM"
                    ? "Matches any incoming DM with your keywords"
                    : "Matches comments across all posts & Reels")}
              </p>
            </div>
          </div>

          {/* Connected Vertical Stack */}
          <div className="relative space-y-3 pl-5">
            <span
              aria-hidden="true"
              className="absolute bottom-8 left-[9px] top-4 w-px bg-[var(--lg-glass-border)]"
            />

            {/* Node 1: Trigger */}
            <section className="lg-squircle-inner lg-surface-card relative p-4 sm:p-5">
              <span
                aria-hidden="true"
                className="absolute -left-[15px] top-6 h-2.5 w-2.5 rounded-full bg-[var(--lg-accent-fill)]"
              />
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                2. Trigger &amp; Keywords
              </h2>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="wb-rule-name"
                    className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
                  >
                    Automation name
                  </label>
                  <input
                    id="wb-rule-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="wb-match"
                      className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Match
                    </label>
                    <JellySelect
                      id="wb-match"
                      value={matchMode}
                      onChange={(v) => setMatchMode(v as MatchMode)}
                      triggerClassName="bg-[var(--lg-surface-2)] font-normal"
                      options={[
                        { value: "CONTAINS", label: "Contains" },
                        { value: "EXACT", label: "Exact" },
                        { value: "ANY", label: "Any text" },
                      ]}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="wb-keywords"
                      className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Keywords (comma-separated)
                    </label>
                    <input
                      id="wb-keywords"
                      disabled={matchMode === "ANY"}
                      value={keywords}
                      onChange={(e) => setKeywords(e.target.value)}
                      placeholder="link, guide, vip"
                      className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)] disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Node 2: Private Reply */}
            <section className="lg-squircle-inner lg-surface-card relative p-4 sm:p-5">
              <span
                aria-hidden="true"
                className="absolute -left-[15px] top-6 h-2.5 w-2.5 rounded-full bg-[var(--lg-accent-fill)]"
              />
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                3. Private Reply &amp; CTA
              </h2>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="wb-dm"
                    className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
                  >
                    DM message
                  </label>
                  <textarea
                    id="wb-dm"
                    required
                    rows={3}
                    value={dmMessage}
                    onChange={(e) => setDmMessage(e.target.value)}
                    className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="wb-btn-label"
                      className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Button label
                    </label>
                    <input
                      id="wb-btn-label"
                      maxLength={20}
                      value={buttonTitle}
                      onChange={(e) => setButtonTitle(e.target.value)}
                      placeholder="Open Link"
                      className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wb-btn-url"
                      className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Destination URL
                    </label>
                    <input
                      id="wb-btn-url"
                      type="url"
                      value={buttonUrl}
                      onChange={(e) => setButtonUrl(e.target.value)}
                      placeholder="https://yourdomain.com"
                      className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Node 3: Public Reply (disabled automatically for Live / Stories / DMs) */}
            {triggerType === "COMMENT" && !isLiveSelected ? (
              <section className="lg-squircle-inner lg-surface-card relative p-4 sm:p-5">
                <span
                  aria-hidden="true"
                  className="absolute -left-[15px] top-6 h-2.5 w-2.5 rounded-full bg-[var(--lg-text-muted)]"
                />
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-[var(--lg-text-primary)]">
                  <input
                    type="checkbox"
                    checked={publicReplyEnabled}
                    onChange={(e) => setPublicReplyEnabled(e.target.checked)}
                    style={{ accentColor: "var(--lg-accent-fill)" }}
                    className="h-4 w-4 rounded"
                  />
                  Reply publicly under the comment
                </label>
                {publicReplyEnabled && (
                  <input
                    aria-label="Public comment reply text"
                    value={publicReplyText}
                    onChange={(e) => setPublicReplyText(e.target.value)}
                    placeholder="Just sent it to your DMs!"
                    className="mt-3 h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
                  />
                )}
              </section>
            ) : isLiveSelected ? (
              <p className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 py-3 text-xs text-[var(--lg-text-secondary)]">
                Meta disables public comment replies on Instagram Live — only
                private DMs are sent while the broadcast is live.
              </p>
            ) : null}

            <button
              type="submit"
              disabled={savingRule}
              className="lg-prominent inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-60"
            >
              {savingRule ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Activating...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Save &amp; activate automation
                </>
              )}
            </button>
          </div>
        </form>

        {/* RIGHT PANE: Sticky Always-Visible Phone Simulator */}
        <div className="lg:col-span-12 xl:sticky xl:top-6 xl:col-span-4">
          <PhoneSimulator
            username={selectedAccount?.username || "your_account"}
            triggerType={triggerType}
            mediaCaption={
              selectedMedia?.caption ||
              (triggerType === "DM"
                ? "Incoming direct messages"
                : triggerType === "STORY_REPLY"
                  ? "Replies to active Instagram Stories"
                  : "All Posts & Reels")
            }
            matchMode={matchMode}
            keywords={keywords}
            dmMessage={dmMessage}
            buttonTitle={buttonTitle}
            buttonUrl={buttonUrl}
            publicReplyEnabled={publicReplyEnabled && !isLiveSelected}
            publicReplyText={publicReplyText}
            canSimulateLive={Boolean(selectedAccountId && rules.length > 0)}
            onSimulateComment={handleSimulateComment}
          />
        </div>
      </div>

      {/* Saved Automations List */}
      <section className="lg-squircle-inner lg-surface-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">
            Saved automations
          </h2>
          <span className="font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
            {rules.length} total
          </span>
        </div>

        {rules.length === 0 ? (
          <p className="rounded-xl bg-[var(--lg-surface-2)] p-4 text-sm text-[var(--lg-text-muted)]">
            No saved rules yet. Pick a Reel, Post, Story, or Live stream above
            to create your first automation.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--lg-glass-border)]">
            {rules.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{r.name}</span>
                    <span className="rounded bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--lg-text-muted)]">
                      {r.triggerType}
                    </span>
                    <span className="rounded bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--lg-text-secondary)]">
                      {r.mediaId === "ALL" ? "ALL" : r.mediaId}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
                    {r.matchMode === "ANY"
                      ? "Any text"
                      : `${r.matchMode.toLowerCase()}: ${r.keywords || "—"}`}
                    {" · "}
                    <span className="font-medium tabular-nums text-[var(--lg-text-primary)]">
                      {r.triggerCount}
                    </span>{" "}
                    triggers
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleRule(r)}
                    className="min-h-[36px] whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-opacity hover:opacity-85"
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
                    {r.isActive ? "Active" : "Paused"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRule(r.id)}
                    aria-label={`Delete ${r.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--lg-text-muted)] transition-colors hover:bg-[var(--lg-negative-bg)] hover:text-[var(--lg-negative-text)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--lg-text-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--lg-surface)] shadow-lg md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function PickerRow({
  selected,
  icon,
  thumbnailUrl,
  badge,
  title,
  meta,
  activeCount,
  onClick,
}: {
  selected: boolean;
  icon: React.ReactNode;
  thumbnailUrl?: string;
  badge: string;
  title: string;
  meta: string;
  activeCount: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors ${
        selected
          ? "bg-[var(--lg-surface-2)] ring-2 ring-[var(--lg-accent-fill)]"
          : "hover:bg-[var(--lg-surface-2)]/70"
      }`}
    >
      {thumbnailUrl ? (
        <img
          src={thumbnailUrl}
          alt=""
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
            selected
              ? "bg-[var(--lg-accent-fill)] text-white"
              : "bg-[var(--lg-surface-2)] text-[var(--lg-text-muted)]"
          }`}
        >
          {icon}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold text-[var(--lg-accent-text)]">
            {badge}
          </span>
          {activeCount > 0 && (
            <span
              className="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
              style={{
                backgroundColor: "var(--lg-positive-bg)",
                color: "var(--lg-positive-text)",
              }}
            >
              {activeCount}
            </span>
          )}
        </div>
        <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
          {title}
        </p>
        <p className="truncate font-mono text-[10px] text-[var(--lg-text-muted)]">
          {meta}
        </p>
      </div>
    </button>
  );
}
