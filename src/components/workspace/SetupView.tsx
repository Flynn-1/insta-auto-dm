"use client";

import React, { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Instagram,
  RefreshCw,
  Search,
} from "lucide-react";
import JellySwitch from "@/components/ui/JellySwitch";
import JellyTabs from "@/components/ui/JellyTabs";
import AiAgentSettingsPanel from "./AiAgentSettingsPanel";
import {
  fetchCachedJson,
  invalidateCachedJson,
  peekCachedJson,
} from "@/lib/clientCache";
import type {
  AutomationRuleItem,
  IgAccount,
  WebhookLogItem,
} from "./types";

type SettingsTab =
  | "general"
  | "logs"
  | "display"
  | "instagram"
  | "ai"
  | "tags"
  | "api"
  | "templates";

const SETTINGS_GROUPS: Array<{
  heading: string;
  items: Array<{ id: SettingsTab; label: string; isInstagram?: boolean }>;
}> = [
  {
    heading: "Main",
    items: [
      { id: "general", label: "General" },
      { id: "logs", label: "Logs" },
      { id: "display", label: "Display" },
    ],
  },
  {
    heading: "Channels",
    items: [{ id: "instagram", label: "Instagram", isInstagram: true }],
  },
  {
    heading: "Automation",
    items: [
      { id: "ai", label: "AI Agent (BYOK)" },
      { id: "tags", label: "Tags" },
      { id: "api", label: "API & Webhooks" },
      { id: "templates", label: "Installed Templates" },
    ],
  },
];

export default function SetupView({ appUrl }: { appUrl: string }) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [accounts, setAccounts] = useState<IgAccount[]>(
    () => peekCachedJson<{ accounts?: IgAccount[] }>("/api/accounts")?.accounts || []
  );
  const [rules, setRules] = useState<AutomationRuleItem[]>(
    () => peekCachedJson<{ rules?: AutomationRuleItem[] }>("/api/rules")?.rules || []
  );
  const [logs, setLogs] = useState<WebhookLogItem[]>(
    () => peekCachedJson<{ logs?: WebhookLogItem[] }>("/api/logs")?.logs || []
  );
  const [tagCounts, setTagCounts] = useState<
    Array<{ tag: string; count: number }>
  >([]);
  const [tagSearch, setTagSearch] = useState("");
  const [logFilter, setLogFilter] = useState<"ALL" | "MODERATION">("ALL");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Wired local display preferences
  const [showTemplateModal, setShowTemplateModal] = useState(true);
  const [showTemplateHints, setShowTemplateHints] = useState(true);
  const [defaultMode, setDefaultMode] = useState<"quick" | "flow">("quick");
  const [timeZone, setTimeZone] = useState("UTC");

  const cleanUrl = appUrl.replace(/\/$/, "");
  const oauthCallbackUrl = `${cleanUrl}/api/auth/instagram/callback`;
  const webhookUrl = `${cleanUrl}/api/webhook`;
  const cronCommand = `curl -s "${cleanUrl}/api/cron/process?secret=YOUR_CRON_SECRET"`;

  const loadAll = useCallback(async (bust = false) => {
    try {
      if (bust) invalidateCachedJson("/api/");
      const [accData, ruleData, logData, contactData] = await Promise.all([
        fetchCachedJson<{ accounts?: IgAccount[] }>("/api/accounts"),
        fetchCachedJson<{ rules?: AutomationRuleItem[] }>("/api/rules"),
        fetchCachedJson<{ logs?: WebhookLogItem[] }>("/api/logs"),
        fetchCachedJson<{ contacts?: Array<{ tags?: string[] }> }>("/api/contacts"),
      ]);
      if (accData?.accounts) setAccounts(accData.accounts);
      if (ruleData?.rules) setRules(ruleData.rules);
      if (logData?.logs) setLogs(logData.logs);
      if (contactData?.contacts) {
        const counts = new Map<string, number>();
        for (const c of contactData.contacts) {
          for (const t of c.tags || []) {
            counts.set(t, (counts.get(t) || 0) + 1);
          }
        }
        setTagCounts(
          Array.from(counts.entries())
            .map(([tag, count]) => ({ tag, count }))
            .sort((a, b) => a.tag.localeCompare(b.tag))
        );
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    loadAll();
    try {
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (
        tabParam === "ai" ||
        tabParam === "instagram" ||
        tabParam === "api" ||
        tabParam === "logs" ||
        tabParam === "tags" ||
        tabParam === "display" ||
        tabParam === "templates"
      ) {
        setActiveTab(tabParam);
      }
      setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
      const savedModal = localStorage.getItem("autodm:showTemplatesModal");
      const savedHints = localStorage.getItem("autodm:showHints");
      const savedMode = localStorage.getItem("autodm:defaultMode");
      if (savedModal !== null) setShowTemplateModal(savedModal === "true");
      if (savedHints !== null) setShowTemplateHints(savedHints === "true");
      if (savedMode === "flow" || savedMode === "quick") {
        setDefaultMode(savedMode);
      }
    } catch {
      // ignore storage errors
    }
  }, [loadAll]);

  const copyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleRefreshPermissions = async (acc: IgAccount) => {
    setBusyId(acc.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/accounts/${acc.id}`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMessage({
          type: "ok",
          text: data.message || `Refreshed @${acc.username}.`,
        });
        await loadAll(true);
      } else {
        setMessage({
          type: "err",
          text: data.error || "Permission refresh failed.",
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAccount = async (acc: IgAccount) => {
    setBusyId(acc.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/accounts/${acc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !acc.isActive }),
      });
      if (res.ok) {
        setMessage({
          type: "ok",
          text: `@${acc.username} ${acc.isActive ? "disabled" : "re-enabled"}.`,
        });
        await loadAll(true);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveAccount = async (acc: IgAccount) => {
    if (
      !window.confirm(
        `Remove @${acc.username}? This deletes its attached automations and DM logs.`
      )
    ) {
      return;
    }
    setBusyId(acc.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/accounts/${acc.id}`, { method: "DELETE" });
      if (res.ok) {
        setMessage({ type: "ok", text: `Removed @${acc.username}.` });
        await loadAll(true);
      }
    } finally {
      setBusyId(null);
    }
  };

  const primaryAccount = accounts[0] || null;
  const primaryDaysLeft = primaryAccount
    ? Math.max(
        0,
        Math.round(
          (new Date(primaryAccount.tokenExpiresAt).getTime() - Date.now()) /
            86400000
        )
      )
    : 0;

  const visibleLogs = useMemo(() => {
    if (logFilter === "MODERATION") {
      return logs.filter((l) => l.eventType === "COMMENT_HIDDEN");
    }
    return logs;
  }, [logs, logFilter]);

  const filteredTags = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    if (!q) return tagCounts;
    return tagCounts.filter((t) => t.tag.toLowerCase().includes(q));
  }, [tagCounts, tagSearch]);

  return (
    <div className="min-h-screen w-full flex-1 bg-transparent px-4 py-5 text-[var(--lg-text-primary)] sm:px-5 md:px-6 md:py-6 lg:px-7">
      {/* Top bold Settings heading spanning cleanly above sidebar + content */}
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight">
        Settings
      </h1>

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
        {/* Mobile/tablet scrollable jelly tab switcher */}
        <div className="no-scrollbar overflow-x-auto pb-1 lg:hidden">
          <JellyTabs<SettingsTab>
            ariaLabel="Settings sections"
            value={activeTab}
            onChange={setActiveTab}
            size="sm"
            variant="light"
            className="flex-nowrap"
            items={SETTINGS_GROUPS.flatMap((group) =>
              group.items.map((item) => ({
                value: item.id,
                label: (
                  <>
                    {item.isInstagram && (
                      <span
                        aria-hidden="true"
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white"
                      >
                        <Instagram className="h-2.5 w-2.5" />
                      </span>
                    )}
                    <span>{item.label}</span>
                  </>
                ),
              }))
            )}
          />
        </div>

        {/* Clean text-only left menu matching ManyChat rhythm with green active text */}
        <aside
          aria-label="Settings sections"
          className="hidden lg:block lg:w-[208px] lg:shrink-0 lg:space-y-6"
        >
          {SETTINGS_GROUPS.map((group) => (
            <div key={group.heading} className="shrink-0 space-y-1.5">
              <p className="px-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                {group.heading}
              </p>
              <nav className="flex gap-3 lg:block lg:space-y-1">
                {group.items.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => startTransition(() => setActiveTab(item.id))}
                      aria-current={active ? "page" : undefined}
                      className={`lg-jelly-btn flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-full px-3 text-left text-[13px] transition-colors lg:w-full ${
                        active
                          ? "bg-[#fff100] font-bold text-[#0f0f0f]"
                          : "bg-transparent text-[var(--lg-text-muted)] hover:bg-white hover:text-[var(--lg-text-primary)]"
                      }`}
                    >
                      {item.isInstagram && (
                        <span
                          aria-hidden="true"
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white"
                        >
                          <Instagram className="h-2.5 w-2.5" />
                        </span>
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </aside>

        {/* Right Content Area */}
        <div className="min-w-0 flex-1 space-y-5">
          {message && (
            <div
              role={message.type === "err" ? "alert" : "status"}
              className="rounded-xl border border-[var(--lg-glass-border)] px-4 py-2.5 text-xs font-medium"
              style={
                message.type === "ok"
                  ? {
                      backgroundColor: "var(--lg-positive-bg)",
                      color: "var(--lg-positive-text)",
                    }
                  : {
                      backgroundColor: "var(--lg-negative-bg)",
                      color: "var(--lg-negative-text)",
                    }
              }
            >
              {message.text}
            </div>
          )}

          {/* GENERAL (Dual-mode glossy 3-column horizontal rows card) */}
          {activeTab === "general" && (
            <SettingsCard>
              <SettingsRow
                label="Card URL Shortener"
                control={
                  <div className="flex h-10 w-full items-center justify-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs text-[var(--lg-text-primary)]">
                    {cleanUrl.replace(/^https?:\/\//, "")}/r/...
                  </div>
                }
                help="If link shortening is disabled, we won't be able to provide Click-Through Rate (CTR) data for your DM buttons."
              />

              <SettingsRow
                label="Account Time Zone"
                control={
                  <div className="flex h-10 w-full items-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)]">
                    {timeZone}
                  </div>
                }
                help="All data, analytics, and Follow-Up delay schedules are displayed according to this timezone."
              />

              <SettingsRow
                label="Default Builder Mode"
                control={
                  <JellyTabs<"quick" | "flow">
                    ariaLabel="Default builder mode"
                    value={defaultMode}
                    onChange={(m) => {
                      setDefaultMode(m);
                      localStorage.setItem("autodm:defaultMode", m);
                      setMessage({
                        type: "ok",
                        text: `Default builder set to ${m === "quick" ? "Quick Automation" : "Flow Builder"}.`,
                      });
                    }}
                    fullWidth
                    size="sm"
                    variant="cobalt"
                    items={[
                      { value: "quick", label: "Quick" },
                      { value: "flow", label: "Flow Builder" },
                    ]}
                  />
                }
                help="Choose which editor opens by default when creating a new automation from scratch."
              />

              <SettingsRow
                label="Instagram Channel"
                control={
                  <button
                    type="button"
                    onClick={() => setActiveTab("instagram")}
                    className="lg-prominent inline-flex h-10 w-full items-center justify-center rounded-full px-4 text-xs font-semibold sm:w-auto"
                  >
                    Manage Instagram
                  </button>
                }
                help="Connect your Instagram Business or Creator account, refresh permissions, or disable webhooks."
              />
            </SettingsCard>
          )}

          {/* INSTAGRAM (Dual-mode account header card + 3-column rows card) */}
          {activeTab === "instagram" && (
            <div className="space-y-5">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white"
                >
                  <Instagram className="h-4 w-4" />
                </span>
                <h2 className="text-xl font-bold">Instagram</h2>
              </div>

              {/* Connected Account Header Card */}
              <div className="lg-squircle-inner lg-surface-card flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
                {primaryAccount ? (
                  <>
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-sm font-bold uppercase text-[var(--lg-text-primary)]">
                        {primaryAccount.username.slice(0, 2)}
                      </span>
                      <div>
                        <p className="text-lg font-bold text-[var(--lg-text-primary)]">
                          @{primaryAccount.username}
                          {primaryAccount.igUserId.startsWith("demo_")
                            ? " (Demo)"
                            : ""}
                        </p>
                        <p className="text-xs text-[var(--lg-text-muted)]">
                          {primaryAccount.isActive ? "Active" : "Disabled"} ·{" "}
                          Token expires in {primaryDaysLeft}d ·{" "}
                          {primaryAccount._count?.rules ?? 0} automations
                        </p>
                      </div>
                    </div>
                    <a
                      href="/api/auth/instagram"
                      className="lg-jelly-btn inline-flex h-10 items-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                    >
                      Connect Another
                    </a>
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-sm font-semibold">
                        No Instagram account connected
                      </p>
                      <p className="text-xs text-[var(--lg-text-muted)]">
                        Connect your Instagram Business or Creator account via
                        official Meta OAuth.
                      </p>
                    </div>
                    <a
                      href="/api/auth/instagram"
                      className="lg-prominent inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
                    >
                      Connect Instagram
                    </a>
                  </>
                )}
              </div>

              {/* 3-Column Instagram Settings Card */}
              <SettingsCard>
                <SettingsRow
                  label="Default Reply"
                  control={
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href="/dashboard/basic"
                        className="lg-jelly-btn inline-flex h-9 flex-1 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                      >
                        Create New Reply
                      </Link>
                      <Link
                        href="/dashboard/automations"
                        className="lg-jelly-btn inline-flex h-9 flex-1 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                      >
                        Select Existing
                      </Link>
                    </div>
                  }
                  help="Triggered when your contact types something your automations cannot recognize, like if no keyword matched."
                />

                <SettingsRow
                  label="Conversation Starters"
                  control={
                    <Link
                      href="/dashboard/basic"
                      className="lg-jelly-btn inline-flex h-9 w-full items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                    >
                      Edit
                    </Link>
                  }
                  help="Up to 4 quick-tap FAQ buttons displayed inside Instagram Direct before a user types a message."
                />

                <SettingsRow
                  label="Story Mention Reply"
                  control={
                    <Link
                      href="/dashboard/basic"
                      className="lg-jelly-btn inline-flex h-9 w-full items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                    >
                      Edit
                    </Link>
                  }
                  help="Automatically send a thank-you DM whenever followers mention your account in their Instagram Story."
                />

                <SettingsRow
                  label="Opt-out & Moderation"
                  control={
                    <Link
                      href="/dashboard/basic"
                      className="lg-jelly-btn inline-flex h-9 w-full items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                    >
                      Edit
                    </Link>
                  }
                  help="Manage unsubscribe keywords and automatic hiding of spam links/phrases on Posts and Reels."
                />

                {primaryAccount && (
                  <>
                    <SettingsRow
                      label="Refresh Instagram Permissions"
                      control={
                        <button
                          type="button"
                          disabled={busyId === primaryAccount.id}
                          onClick={() => handleRefreshPermissions(primaryAccount)}
                          className="lg-prominent inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${
                              busyId === primaryAccount.id ? "animate-spin" : ""
                            }`}
                          />
                          Refresh Permissions
                        </button>
                      }
                      help="If content stops sending or permissions drift, refresh your Instagram connection token first."
                    />

                    <SettingsRow
                      label="Disable Instagram Channel"
                      control={
                        <button
                          type="button"
                          disabled={busyId === primaryAccount.id}
                          onClick={() => handleToggleAccount(primaryAccount)}
                          className="lg-jelly-btn h-9 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 disabled:opacity-50"
                        >
                          {primaryAccount.isActive ? "Disable" : "Enable"}
                        </button>
                      }
                      help="Temporarily pause webhooks and automations without deleting your rules or contacts."
                    />

                    <SettingsRow
                      label="Remove Instagram Account"
                      control={
                        <button
                          type="button"
                          disabled={busyId === primaryAccount.id}
                          onClick={() => handleRemoveAccount(primaryAccount)}
                          className="lg-jelly-btn h-9 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] px-3 text-xs font-semibold text-[var(--lg-negative-text)] transition hover:opacity-85 disabled:opacity-50"
                        >
                          Remove
                        </button>
                      }
                      help="Completely remove this Instagram account along with its automations and DM logs."
                    />
                  </>
                )}
              </SettingsCard>

              <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Migrating from ManyChat or another DM tool?
                  </p>
                  <p className="mt-1 leading-relaxed opacity-85">
                    Disconnect the previous tool and give this app conversation
                    control in Meta Business Suite so Follow Gate button taps
                    don&apos;t fail.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* DISPLAY (Jelly pill toggle switches!) */}
          {activeTab === "display" && (
            <SettingsCard>
              <SettingsRow
                label="Ready-to-Go Templates"
                control={
                  <ToggleSwitch
                    checked={showTemplateModal}
                    label="Show Templates modal"
                    onChange={(next) => {
                      setShowTemplateModal(next);
                      localStorage.setItem(
                        "autodm:showTemplatesModal",
                        String(next)
                      );
                    }}
                  />
                }
                help='Show the "Templates" modal when creating a new Automation.'
              />

              <SettingsRow
                label="Flow Builder notes"
                control={
                  <ToggleSwitch
                    checked={showTemplateHints}
                    label="Show canvas sticky notes"
                    onChange={(next) => {
                      setShowTemplateHints(next);
                      localStorage.setItem("autodm:showHints", String(next));
                    }}
                  />
                }
                help="Display warm helper notes explaining Meta rules directly on the Flow Builder canvas."
              />
            </SettingsCard>
          )}

          {/* LOGS (Jelly tabs + calm empty state) */}
          {activeTab === "logs" && (
            <div className="space-y-6">
              <div>
                <JellyTabs<"ALL" | "MODERATION">
                  ariaLabel="Log filter"
                  value={logFilter}
                  onChange={setLogFilter}
                  size="sm"
                  variant="light"
                  items={[
                    { value: "ALL", label: "General" },
                    { value: "MODERATION", label: "Comment Moderation" },
                  ]}
                />
              </div>

              {visibleLogs.length === 0 ? (
                <div className="lg-squircle-inner lg-surface-card flex flex-col items-center justify-center px-6 py-16 text-center">
                  <CheckCircle2
                    className="h-12 w-12"
                    style={{ color: "var(--lg-positive-text)" }}
                    aria-hidden="true"
                  />
                  <h2 className="mt-4 text-base font-bold text-[var(--lg-text-primary)]">
                    No error or warning logs!
                  </h2>
                  <p className="mt-1 max-w-sm text-xs text-[var(--lg-text-muted)]">
                    Incoming webhook events and automated moderation logs will
                    appear here once triggered.
                  </p>
                </div>
              ) : (
                <div className="lg-squircle-inner lg-surface-card divide-y divide-[var(--lg-glass-border)] px-5">
                  {visibleLogs.slice(0, 30).map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="mr-2 rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--lg-text-primary)]">
                          {log.eventType}
                        </span>
                        <span className="text-[var(--lg-text-secondary)]">
                          {log.summary}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAGS (Search ABOVE card + Tags header + table rows) */}
          {activeTab === "tags" && (
            <div className="space-y-4">
              <div className="relative max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]" />
                <input
                  type="search"
                  value={tagSearch}
                  onChange={(e) => setTagSearch(e.target.value)}
                  placeholder="Search by Tag name"
                  aria-label="Search by Tag name"
                  className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] pl-9 pr-3 text-base text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-fill)] focus:outline-none sm:text-xs"
                />
              </div>

              <div className="lg-squircle-inner lg-surface-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] px-5 py-4">
                  <h2 className="text-base font-bold">Tags</h2>
                  <Link
                    href="/dashboard/contacts"
                    className="lg-prominent inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold"
                  >
                    Manage in Contacts
                  </Link>
                </div>

                <div className="border-b border-[var(--lg-glass-border)] px-5 py-2.5 text-xs font-semibold text-[var(--lg-text-muted)]">
                  Name
                </div>

                {filteredTags.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-[var(--lg-text-muted)]">
                    No tags found. Add tags to contacts inside Contacts.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--lg-glass-border)]">
                    {filteredTags.map(({ tag, count }) => (
                      <li
                        key={tag}
                        className="flex items-center justify-between px-5 py-3 text-xs"
                      >
                        <span className="font-medium text-[var(--lg-text-primary)]">
                          {tag}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[var(--lg-text-muted)]">
                          {count} contact{count === 1 ? "" : "s"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* API & WEBHOOKS (3-column rows card) */}
          {activeTab === "api" && (
            <SettingsCard>
              <SettingsRow
                label="Meta OAuth Redirect URI"
                control={
                  <CopyControl
                    value={oauthCallbackUrl}
                    copied={copiedKey === "oauth"}
                    onCopy={() => copyText("oauth", oauthCallbackUrl)}
                  />
                }
                help="Paste under Business Login for Instagram → Settings in developers.facebook.com."
              />
              <SettingsRow
                label="Meta Webhook Callback URL"
                control={
                  <CopyControl
                    value={webhookUrl}
                    copied={copiedKey === "webhook"}
                    onCopy={() => copyText("webhook", webhookUrl)}
                  />
                }
                help="Subscribe to comments, live_comments, messages, and messaging_postbacks."
              />
              <SettingsRow
                label="Hostinger Cron Job"
                control={
                  <CopyControl
                    value={cronCommand}
                    copied={copiedKey === "cron"}
                    onCopy={() => copyText("cron", cronCommand)}
                  />
                }
                help="Run every 1 minute in Hostinger hPanel to process queued DMs and 23h follow-ups."
              />
            </SettingsCard>
          )}

          {/* BYOK AI AGENT */}
          {activeTab === "ai" && <AiAgentSettingsPanel accounts={accounts} />}

          {/* INSTALLED TEMPLATES */}
          {activeTab === "templates" && (
            <div className="lg-squircle-inner lg-surface-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] px-5 py-4">
                <h2 className="text-base font-bold">Installed Templates</h2>
                <Link
                  href="/dashboard/automations"
                  className="lg-jelly-btn inline-flex h-9 items-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:opacity-85"
                >
                  Open My Automations
                </Link>
              </div>
              {rules.length === 0 ? (
                <p className="px-5 py-10 text-center text-xs text-[var(--lg-text-muted)]">
                  No automations installed yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--lg-glass-border)] text-[11px] font-semibold text-[var(--lg-text-muted)]">
                        <th className="px-5 py-2.5">Name</th>
                        <th className="px-4 py-2.5">Trigger</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-5 py-2.5 text-right">Runs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--lg-glass-border)]">
                      {rules.map((r) => (
                        <tr key={r.id}>
                          <td className="px-5 py-3 font-semibold text-[var(--lg-text-primary)]">
                            <Link
                              href={`/dashboard/studio?edit=${encodeURIComponent(r.id)}`}
                              className="hover:text-[var(--lg-accent-text)]"
                            >
                              {r.name}
                            </Link>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-[var(--lg-text-muted)]">
                            {r.triggerType}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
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
                          </td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums text-[var(--lg-text-secondary)]">
                            {r.triggerCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SettingsCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg-squircle-inner lg-surface-card divide-y divide-[var(--lg-glass-border)] overflow-hidden">
      {children}
    </div>
  );
}

function SettingsRow({
  label,
  control,
  help,
}: {
  label: string;
  control: React.ReactNode;
  help: string;
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-3.5 px-5 py-5 sm:px-6 md:grid-cols-12 md:items-center md:gap-6">
      <div className="text-[13px] font-bold text-[var(--lg-text-primary)] md:col-span-3">
        {label}
      </div>
      <div className="min-w-0 md:col-span-4">{control}</div>
      <p className="text-xs leading-relaxed text-[var(--lg-text-muted)] md:col-span-5">
        {help}
      </p>
    </div>
  );
}

function ToggleSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return <JellySwitch checked={checked} label={label} onChange={onChange} />;
}

function CopyControl({
  value,
  copied,
  onCopy,
}: {
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-1.5">
      <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[11px] text-[var(--lg-text-primary)]">
        {value}
      </code>
      <button
        type="button"
        onClick={onCopy}
        aria-label="Copy value"
        className="lg-jelly-btn inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-[var(--lg-accent-text)] hover:bg-[var(--lg-surface)]"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" style={{ color: "var(--lg-positive-text)" }} />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            Copy
          </>
        )}
      </button>
    </div>
  );
}
