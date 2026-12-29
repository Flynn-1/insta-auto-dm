"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Film,
  Globe,
  Image as ImageIcon,
  Instagram,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import FlowComposer from "./FlowComposer";
import PhoneSimulator from "./PhoneSimulator";
import JellySelect from "@/components/ui/JellySelect";
import type {
  AutomationRuleItem,
  DashboardStats,
  IgAccount,
  IgMedia,
  MatchMode,
  TriggerType,
} from "./types";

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
      showToast("Demo account created and ready.");
      await loadWorkspace();
    } else {
      setErrorBanner("Could not create demo account. Verify DATABASE_URL.");
    }
  };

  const handleSelectReelCard = (nextTrigger: TriggerType, nextMediaId: string) => {
    setTriggerType(nextTrigger);
    setMediaId(nextMediaId);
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
      const res = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          name,
          triggerType,
          mediaId,
          mediaCaption: selectedMedia?.caption || null,
          keywords,
          matchMode,
          dmMessage,
          buttonTitle: buttonTitle.trim() || null,
          buttonUrl: buttonUrl.trim() || null,
          publicReplyEnabled: triggerType === "COMMENT" && publicReplyEnabled,
          publicReplyText: publicReplyText.trim() || null,
          isActive: true,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
          typeof err.error === "string"
            ? err.error
            : JSON.stringify(err.error || "Failed to activate automation")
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
    if (data.matched) {
      showToast(`Test DM matched (${data.status}).`);
    }
    return { matched: Boolean(data.matched), status: data.status };
  };

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const selectedMedia = media.find((m) => m.id === mediaId);
  const targetLabel =
    triggerType === "DM"
      ? "Direct Messages"
      : triggerType === "STORY_REPLY"
        ? "Story Replies"
        : mediaId === "ALL"
          ? "All Posts & Reels"
          : (selectedMedia?.caption || mediaId).slice(0, 28);

  const countRulesFor = (mId: string, tType: TriggerType) =>
    rules.filter(
      (r) =>
        r.isActive &&
        r.triggerType === tType &&
        (tType !== "COMMENT" || r.mediaId === mId)
    ).length;

  return (
    <div className="space-y-8 text-[var(--lg-text-primary)]">
      {/* Studio header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="heading-balance font-display text-3xl font-semibold tracking-[-0.025em]">
            Reel Studio
          </h1>
          <p className="mt-1 text-sm text-[var(--lg-text-secondary)]">
            Select a Reel or channel, compose your 3-step flow, and test it live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {accounts.length > 0 && (
            <JellySelect
              ariaLabel="Active Instagram account"
              value={selectedAccountId}
              onChange={setSelectedAccountId}
              className="min-w-[190px]"
              options={accounts.map((acc) => ({
                value: acc.id,
                label: `@${acc.username}${acc.igUserId.startsWith("demo_") ? " (Demo)" : ""}`,
              }))}
            />
          )}
          <button
            type="button"
            onClick={handleCreateDemoAccount}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-sm font-medium text-[var(--lg-text-primary)] transition-opacity hover:opacity-80"
          >
            <Sparkles className="h-4 w-4 text-[var(--lg-accent-text)]" aria-hidden="true" />
            Demo account
          </button>
          <a
            href="/api/auth/instagram"
            className="lg-prominent inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold"
          >
            <Instagram className="h-4 w-4" aria-hidden="true" />
            Connect Instagram
          </a>
          <button
            type="button"
            onClick={loadWorkspace}
            aria-label="Refresh workspace"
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

      {/* Compact single-line telemetry summary (no heavy floating KPI boxes) */}
      <section
        aria-label="Automation metrics"
        className="lg-squircle-inner lg-surface-card grid grid-cols-2 divide-y divide-[var(--lg-glass-border)] overflow-hidden sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        <KpiCell label="Active rules" value={stats.activeRules} />
        <KpiCell label="DMs sent" value={stats.sentCount} tone="mint" />
        <KpiCell label="Queued" value={stats.pendingCount} tone="amber" />
        <KpiCell label="Failed" value={stats.failedCount} tone="red" />
      </section>

      {/* Single-row horizontal Reel Filmstrip (eliminates orphan cards) */}
      <section aria-label="Target Reel and channel selector" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            1. Choose where this automation listens
          </h2>
          <span className="font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
            {media.length + 2} targets
          </span>
        </div>

        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
          <TargetCard
            selected={triggerType === "COMMENT" && mediaId === "ALL"}
            icon={Globe}
            tag="ALL MEDIA"
            title="All Posts & Reels"
            subtitle="Fires on comments across your profile."
            activeCount={countRulesFor("ALL", "COMMENT")}
            onClick={() => handleSelectReelCard("COMMENT", "ALL")}
          />
          <TargetCard
            selected={triggerType === "DM" || triggerType === "STORY_REPLY"}
            icon={MessageSquare}
            tag="INBOX & STORY"
            title="DMs & Story Replies"
            subtitle="Matches direct messages or Story replies."
            activeCount={
              countRulesFor("ALL", "DM") + countRulesFor("ALL", "STORY_REPLY")
            }
            onClick={() => handleSelectReelCard("DM", "ALL")}
          />
          {media.map((item) => {
            const Icon = item.media_type === "VIDEO" ? Film : ImageIcon;
            return (
              <TargetCard
                key={item.id}
                selected={triggerType === "COMMENT" && mediaId === item.id}
                icon={Icon}
                tag={item.media_type}
                title={(item.caption || "Untitled post").slice(0, 56)}
                subtitle={`ID: ${item.id}`}
                activeCount={countRulesFor(item.id, "COMMENT")}
                onClick={() => handleSelectReelCard("COMMENT", item.id)}
              />
            );
          })}
        </div>
      </section>

      {/* 2-Column Flow Composer + Interactive Phone Simulator */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <h2 className="mb-3 font-display text-lg font-semibold tracking-tight">
            2. Compose your 3-step flow
          </h2>
          <FlowComposer
            name={name}
            setName={setName}
            triggerType={triggerType}
            setTriggerType={setTriggerType}
            matchMode={matchMode}
            setMatchMode={setMatchMode}
            keywords={keywords}
            setKeywords={setKeywords}
            dmMessage={dmMessage}
            setDmMessage={setDmMessage}
            buttonTitle={buttonTitle}
            setButtonTitle={setButtonTitle}
            buttonUrl={buttonUrl}
            setButtonUrl={setButtonUrl}
            publicReplyEnabled={publicReplyEnabled}
            setPublicReplyEnabled={setPublicReplyEnabled}
            publicReplyText={publicReplyText}
            setPublicReplyText={setPublicReplyText}
            targetLabel={targetLabel}
            saving={savingRule}
            onSubmit={handleSaveRule}
          />
        </div>

        <div className="lg:col-span-5">
          <h2 className="mb-3 font-display text-lg font-semibold tracking-tight">
            3. Live Reel &amp; DM test
          </h2>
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
            publicReplyEnabled={publicReplyEnabled}
            publicReplyText={publicReplyText}
            canSimulateLive={Boolean(selectedAccountId && rules.length > 0)}
            onSimulateComment={handleSimulateComment}
          />
        </div>
      </section>

      {/* Saved Automations */}
      <section className="lg-squircle-inner lg-surface-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            Saved automations
          </h2>
          <span className="font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
            {rules.length} total
          </span>
        </div>

        {rules.length === 0 ? (
          <p className="rounded-xl bg-[var(--lg-surface-2)] p-5 text-sm text-[var(--lg-text-muted)]">
            No saved rules yet. Add a Demo Account (or connect Instagram) and
            activate your first flow above.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--lg-glass-border)]">
            {rules.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{r.name}</span>
                    <span className="rounded bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--lg-text-muted)]">
                      {r.triggerType}
                    </span>
                    {r.mediaId !== "ALL" && (
                      <span className="rounded bg-[var(--lg-positive-bg)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--lg-positive-text)]">
                        Specific post
                      </span>
                    )}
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
                    className="min-h-[38px] whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-opacity hover:opacity-85"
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

function TargetCard({
  selected,
  icon: Icon,
  tag,
  title,
  subtitle,
  activeCount,
  onClick,
}: {
  selected: boolean;
  icon: typeof Film;
  tag: string;
  title: string;
  subtitle: string;
  activeCount: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex min-h-[126px] w-[228px] shrink-0 snap-start flex-col justify-between rounded-2xl p-4 text-left transition-transform active:scale-[0.985] ${
        selected
          ? "border-2 border-[var(--lg-accent-fill)] bg-[var(--lg-surface)] shadow-sm"
          : "border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] hover:bg-[var(--lg-surface-2)]"
      }`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
            selected
              ? "bg-[var(--lg-accent-fill)] text-white"
              : "bg-[var(--lg-surface-2)] text-[var(--lg-text-muted)]"
          }`}
        >
          <Icon className="h-3 w-3" aria-hidden="true" />
          {tag}
        </span>
        {activeCount > 0 && (
          <span
            className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
            style={{
              backgroundColor: "var(--lg-positive-bg)",
              color: "var(--lg-positive-text)",
            }}
          >
            {activeCount} active
          </span>
        )}
      </div>

      <div className="mt-4 w-full">
        <p className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--lg-text-primary)]">
          {title}
        </p>
        <p className="mt-1 truncate text-xs text-[var(--lg-text-muted)]">
          {subtitle}
        </p>
      </div>
    </button>
  );
}

function KpiCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "mint" | "amber" | "red";
}) {
  const colorStyle =
    tone === "mint"
      ? { color: "var(--lg-positive-text)" }
      : tone === "red"
        ? { color: "var(--lg-negative-text)" }
        : tone === "amber"
          ? { color: "var(--lg-accent-text)" }
          : undefined;

  return (
    <div className="px-5 py-4">
      <p className="text-xs font-medium text-[var(--lg-text-muted)]">{label}</p>
      <p
        style={colorStyle}
        className="mt-1.5 font-display text-3xl font-semibold leading-none tabular-nums text-[var(--lg-text-primary)]"
      >
        {value}
      </p>
    </div>
  );
}
