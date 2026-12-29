"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  FileCode2,
  Instagram,
  LayoutGrid,
  Power,
  RefreshCw,
  ScrollText,
  Sliders,
  Tag,
  Trash2,
  Webhook,
} from "lucide-react";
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
  | "tags"
  | "api"
  | "templates";

const SETTINGS_GROUPS: Array<{
  heading: string;
  items: Array<{ id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    heading: "Main",
    items: [
      { id: "general", label: "General", icon: Sliders },
      { id: "logs", label: "Logs", icon: ScrollText },
      { id: "display", label: "Display", icon: LayoutGrid },
    ],
  },
  {
    heading: "Channels",
    items: [{ id: "instagram", label: "Instagram", icon: Instagram }],
  },
  {
    heading: "Automation",
    items: [
      { id: "tags", label: "Tags", icon: Tag },
      { id: "api", label: "API & Webhooks", icon: Webhook },
      { id: "templates", label: "Installed Templates", icon: FileCode2 },
    ],
  },
];

export default function SetupView({ appUrl }: { appUrl: string }) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("instagram");
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [rules, setRules] = useState<AutomationRuleItem[]>([]);
  const [logs, setLogs] = useState<WebhookLogItem[]>([]);
  const [tagCounts, setTagCounts] = useState<Array<{ tag: string; count: number }>>([]);
  const [logFilter, setLogFilter] = useState<"ALL" | "MODERATION">("ALL");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Local display preferences
  const [showTemplateHints, setShowTemplateHints] = useState(true);
  const [defaultMode, setDefaultMode] = useState<"quick" | "flow">("quick");
  const [timeZone, setTimeZone] = useState("UTC");

  const cleanUrl = appUrl.replace(/\/$/, "");
  const oauthCallbackUrl = `${cleanUrl}/api/auth/instagram/callback`;
  const webhookUrl = `${cleanUrl}/api/webhook`;
  const cronCommand = `curl -s "${cleanUrl}/api/cron/process?secret=YOUR_CRON_SECRET"`;

  const loadAll = useCallback(async () => {
    try {
      const [accRes, rulesRes, logsRes, contactsRes] = await Promise.all([
        fetch("/api/accounts"),
        fetch("/api/rules"),
        fetch("/api/logs"),
        fetch("/api/contacts"),
      ]);
      if (accRes.ok) {
        const d = await accRes.json();
        setAccounts(d.accounts || []);
      }
      if (rulesRes.ok) {
        const d = await rulesRes.json();
        setRules(d.rules || []);
      }
      if (logsRes.ok) {
        const d = await logsRes.json();
        setLogs(d.logs || []);
      }
      if (contactsRes.ok) {
        const d = await contactsRes.json();
        const counts = new Map<string, number>();
        for (const c of d.contacts || []) {
          for (const t of c.tags || []) {
            counts.set(t, (counts.get(t) || 0) + 1);
          }
        }
        setTagCounts(
          Array.from(counts.entries())
            .map(([tag, count]) => ({ tag, count }))
            .sort((a, b) => b.count - a.count)
        );
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    loadAll();
    try {
      setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
      const savedHints = localStorage.getItem("autodm:showHints");
      const savedMode = localStorage.getItem("autodm:defaultMode");
      if (savedHints !== null) setShowTemplateHints(savedHints === "true");
      if (savedMode === "flow" || savedMode === "quick") {
        setDefaultMode(savedMode);
      }
    } catch {
      // ignore storage errors
    }
  }, [loadAll]);

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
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
        await loadAll();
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
        await loadAll();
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
        await loadAll();
      }
    } finally {
      setBusyId(null);
    }
  };

  const visibleLogs = useMemo(() => {
    if (logFilter === "MODERATION") {
      return logs.filter((l) => l.eventType === "COMMENT_HIDDEN");
    }
    return logs;
  }, [logs, logFilter]);

  return (
    <div className="flex min-h-screen flex-1 flex-col text-[var(--lg-text-primary)] lg:flex-row">
      {/* ManyChat-accurate grouped Settings left sidebar */}
      <aside
        aria-label="Settings sections"
        className="w-full shrink-0 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-4 lg:w-[228px] lg:border-b-0 lg:border-r"
      >
        <h1 className="px-2.5 pb-3 font-display text-lg font-semibold">
          Settings
        </h1>

        <div className="flex gap-4 overflow-x-auto lg:block lg:space-y-5">
          {SETTINGS_GROUPS.map((group) => (
            <div key={group.heading} className="shrink-0 space-y-1">
              <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                {group.heading}
              </p>
              <nav className="flex gap-1 lg:block lg:space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-9 items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 text-left text-[13px] font-medium transition lg:w-full ${
                        active
                          ? "bg-[var(--lg-surface-2)] font-semibold text-[var(--lg-text-primary)]"
                          : "text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)]/60 hover:text-[var(--lg-text-primary)]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-[var(--lg-accent-text)]" : ""
                        }`}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Settings Content */}
      <div className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-5 py-6 md:px-8 md:py-8">
        {message && (
          <div
            role={message.type === "err" ? "alert" : "status"}
            className="rounded-xl px-4 py-3 text-sm font-medium"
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

        {/* CHANNELS -> INSTAGRAM */}
        {activeTab === "instagram" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  Instagram
                </h2>
                <p className="mt-1 text-sm text-[var(--lg-text-muted)]">
                  Manage connected channels, token health, permissions, and
                  global Instagram replies.
                </p>
              </div>
              <a
                href="/api/auth/instagram"
                className="lg-prominent inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold"
              >
                <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                Connect Instagram
              </a>
            </div>

            <section className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5">
              <h3 className="text-sm font-semibold">Connected Channels</h3>
              {accounts.length === 0 ? (
                <p className="mt-3 rounded-lg bg-[var(--lg-surface-2)] p-4 text-xs text-[var(--lg-text-muted)]">
                  No Instagram accounts connected yet. Click Connect Instagram
                  above or enable Demo Mode.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[var(--lg-glass-border)]">
                  {accounts.map((acc) => {
                    const daysLeft = Math.max(
                      0,
                      Math.round(
                        (new Date(acc.tokenExpiresAt).getTime() - Date.now()) /
                          86400000
                      )
                    );
                    const isBusy = busyId === acc.id;
                    return (
                      <li
                        key={acc.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold">
                              @{acc.username}
                              {acc.igUserId.startsWith("demo_") ? " (Demo)" : ""}
                            </p>
                            <span
                              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
                              style={
                                acc.isActive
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
                              {acc.isActive ? "ACTIVE" : "DISABLED"}
                            </span>
                            <span className="rounded bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[var(--lg-text-secondary)]">
                              Token: {daysLeft}d left
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                            {acc._count?.rules ?? 0} automations ·{" "}
                            {acc._count?.dmJobs ?? 0} DM logs
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRefreshPermissions(acc)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold hover:opacity-85 disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${isBusy ? "animate-spin" : ""}`}
                            />
                            Refresh Permissions
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleAccount(acc)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold hover:bg-[var(--lg-surface-2)] disabled:opacity-50"
                          >
                            <Power className="h-3.5 w-3.5" />
                            {acc.isActive ? "Disable" : "Enable"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRemoveAccount(acc)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-negative-text)] hover:bg-[var(--lg-negative-bg)] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* ManyChat Settings -> Instagram shortcuts */}
            <section className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">
                    Default Reply, Story Mentions &amp; Conversation Starters
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                    Configure always-on Instagram replies, opt-out keywords, and
                    spam comment moderation.
                  </p>
                </div>
                <Link
                  href="/dashboard/basic"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold hover:opacity-85"
                >
                  Open Basic Automations
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>

            {/* Migration warning in dark-safe amber */}
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  Migrating from ManyChat or another DM tool?
                </p>
                <p className="mt-1 leading-relaxed text-amber-200/85">
                  Disconnect the previous tool and give this app conversation
                  control in Meta Business Suite. Otherwise Follow Gate button
                  taps can fail with &ldquo;not the thread owner&rdquo;.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* MAIN -> GENERAL */}
        {activeTab === "general" && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                General
              </h2>
              <p className="mt-1 text-sm text-[var(--lg-text-muted)]">
                Workspace link shortening, timezone, and core settings.
              </p>
            </div>

            <div className="divide-y divide-[var(--lg-glass-border)] rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)]">
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <h3 className="text-sm font-semibold">Card URL Shortener</h3>
                  <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                    Tracked redirects run via <code className="font-mono">/r/[code]</code> to measure real Click-Through Rate (CTR).
                  </p>
                </div>
                <span className="rounded-lg bg-[var(--lg-surface-2)] px-3 py-1.5 font-mono text-xs text-[var(--lg-text-primary)]">
                  {cleanUrl}/r/...
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <h3 className="text-sm font-semibold">Account Time Zone</h3>
                  <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                    Used for Analytics, Follow-Up delays, and DM activity timestamps.
                  </p>
                </div>
                <span className="rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-1.5 font-mono text-xs">
                  {timeZone}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* MAIN -> LOGS */}
        {activeTab === "logs" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  Logs
                </h2>
                <p className="mt-1 text-sm text-[var(--lg-text-muted)]">
                  Recent webhook events and automated comment moderation actions.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setLogFilter("ALL")}
                  className={`rounded-md px-3 py-1 ${
                    logFilter === "ALL"
                      ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                      : "text-[var(--lg-text-muted)]"
                  }`}
                >
                  General
                </button>
                <button
                  type="button"
                  onClick={() => setLogFilter("MODERATION")}
                  className={`rounded-md px-3 py-1 ${
                    logFilter === "MODERATION"
                      ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                      : "text-[var(--lg-text-muted)]"
                  }`}
                >
                  Moderation
                </button>
              </div>
            </div>

            <section className="overflow-hidden rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)]">
              {visibleLogs.length === 0 ? (
                <p className="p-8 text-center text-sm text-[var(--lg-text-muted)]">
                  No error or webhook logs yet.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--lg-glass-border)]">
                  {visibleLogs.slice(0, 30).map((log) => (
                    <li
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="mr-2 rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                          {log.eventType}
                        </span>
                        <span className="text-[var(--lg-text-secondary)]">
                          {log.summary}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--lg-text-muted)]">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {/* MAIN -> DISPLAY */}
        {activeTab === "display" && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                Display
              </h2>
              <p className="mt-1 text-sm text-[var(--lg-text-muted)]">
                Customize how your workspace opens automations and helper notes.
              </p>
            </div>

            <div className="divide-y divide-[var(--lg-glass-border)] rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)]">
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <h3 className="text-sm font-semibold">
                    Default Builder Mode
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                    Choose which editor opens when starting from scratch.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-0.5 text-xs font-semibold">
                  {(["quick", "flow"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setDefaultMode(m);
                        localStorage.setItem("autodm:defaultMode", m);
                        setMessage({
                          type: "ok",
                          text: "Display preference saved.",
                        });
                      }}
                      className={`rounded-md px-3 py-1 ${
                        defaultMode === m
                          ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                          : "text-[var(--lg-text-muted)]"
                      }`}
                    >
                      {m === "quick" ? "Quick Automation" : "Flow Builder"}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3 p-5">
                <div>
                  <h3 className="text-sm font-semibold">
                    Show Flow Builder sticky notes
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                    Display warm helper notes explaining Meta rules on the canvas.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={showTemplateHints}
                  onChange={(e) => {
                    setShowTemplateHints(e.target.checked);
                    localStorage.setItem(
                      "autodm:showHints",
                      String(e.target.checked)
                    );
                  }}
                  style={{ accentColor: "var(--lg-accent-fill)" }}
                  className="h-4 w-4 rounded"
                />
              </label>
            </div>
          </div>
        )}

        {/* AUTOMATION -> TAGS */}
        {activeTab === "tags" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  Tags
                </h2>
                <p className="mt-1 text-sm text-[var(--lg-text-muted)]">
                  Active tags assigned across your Instagram contacts.
                </p>
              </div>
              <Link
                href="/dashboard/contacts"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold hover:bg-[var(--lg-surface-2)]"
              >
                Manage in Contacts
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <section className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5">
              {tagCounts.length === 0 ? (
                <p className="text-sm text-[var(--lg-text-muted)]">
                  No tags created yet. Add tags on any contact inside Contacts.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--lg-glass-border)]">
                  {tagCounts.map(({ tag, count }) => (
                    <li
                      key={tag}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <span className="font-mono text-xs font-semibold">
                        {tag}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
                        {count} contact{count === 1 ? "" : "s"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {/* AUTOMATION -> API & WEBHOOKS */}
        {activeTab === "api" && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                API &amp; Webhooks
              </h2>
              <p className="mt-1 text-sm text-[var(--lg-text-muted)]">
                Meta OAuth callbacks, webhook endpoint, and Hostinger cron setup.
              </p>
            </div>

            <section className="space-y-5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5">
              <CopyRow
                label="1. Meta OAuth Redirect URI"
                value={oauthCallbackUrl}
                copied={copiedKey === "oauth"}
                onCopy={() => copyText("oauth", oauthCallbackUrl)}
              />
              <CopyRow
                label="2. Meta Webhook Callback URL"
                value={webhookUrl}
                copied={copiedKey === "webhook"}
                onCopy={() => copyText("webhook", webhookUrl)}
              />
              <CopyRow
                label="3. Hostinger Cron Job (run every 1 minute)"
                value={cronCommand}
                copied={copiedKey === "cron"}
                onCopy={() => copyText("cron", cronCommand)}
              />
            </section>

            <section className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5">
              <h3 className="text-sm font-semibold">Deployment checklist</h3>
              <ol className="mt-3 list-inside list-decimal space-y-2.5 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                <li>
                  Open <strong>developers.facebook.com</strong> → add{" "}
                  <strong>Instagram API with Instagram Login</strong>.
                </li>
                <li>
                  Paste the OAuth Redirect URI under{" "}
                  <strong>Business Login for Instagram → Settings</strong> and
                  set <code className="font-mono">INSTAGRAM_APP_ID</code> /{" "}
                  <code className="font-mono">INSTAGRAM_APP_SECRET</code>.
                </li>
                <li>
                  Subscribe webhooks to{" "}
                  <code className="font-mono">comments</code>,{" "}
                  <code className="font-mono">live_comments</code>,{" "}
                  <code className="font-mono">messages</code>, and{" "}
                  <code className="font-mono">messaging_postbacks</code>.
                </li>
                <li>
                  In <strong>Hostinger hPanel</strong>: exclude{" "}
                  <code className="font-mono">/api/*</code> from caching, run{" "}
                  <code className="font-mono">npx prisma db push</code> over SSH,
                  and add the 1-minute Cron Job above.
                </li>
              </ol>
            </section>
          </div>
        )}

        {/* AUTOMATION -> INSTALLED TEMPLATES */}
        {activeTab === "templates" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  Installed Templates
                </h2>
                <p className="mt-1 text-sm text-[var(--lg-text-muted)]">
                  Active and paused automations in your workspace.
                </p>
              </div>
              <Link
                href="/dashboard/automations"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold hover:bg-[var(--lg-surface-2)]"
              >
                Open My Automations
              </Link>
            </div>

            <section className="overflow-hidden rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)]">
              {rules.length === 0 ? (
                <p className="p-8 text-center text-sm text-[var(--lg-text-muted)]">
                  No automations installed yet.
                </p>
              ) : (
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/60 text-[11px] font-semibold text-[var(--lg-text-muted)]">
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-4 py-2.5">Trigger</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Runs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--lg-glass-border)]">
                    {rules.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-semibold">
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
                            className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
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
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {r.triggerCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

function CopyRow({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-[var(--lg-text-primary)]">
        {label}
      </p>
      <div className="flex items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-2">
        <code className="font-mono-code min-w-0 flex-1 overflow-x-auto text-xs text-[var(--lg-text-primary)]">
          {value}
        </code>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
        >
          {copied ? (
            <>
              <Check
                className="h-3.5 w-3.5"
                style={{ color: "var(--lg-positive-text)" }}
              />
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
    </div>
  );
}
