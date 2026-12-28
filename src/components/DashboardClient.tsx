"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Check,
  Copy,
  Instagram,
  Link2,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";

interface Account {
  id: string;
  igUserId: string;
  username: string;
  name: string | null;
  profilePictureUrl: string | null;
  tokenExpiresAt: string;
  isActive: boolean;
}

interface MediaItem {
  id: string;
  caption?: string;
  media_type: string;
  thumbnail_url?: string;
  media_url?: string;
}

interface Rule {
  id: string;
  accountId: string;
  name: string;
  triggerType: "COMMENT" | "DM" | "STORY_REPLY";
  mediaId: string;
  mediaCaption: string | null;
  keywords: string;
  matchMode: "CONTAINS" | "EXACT" | "ANY";
  dmMessage: string;
  buttonTitle: string | null;
  buttonUrl: string | null;
  publicReplyEnabled: boolean;
  publicReplyText: string | null;
  isActive: boolean;
  triggerCount: number;
  account?: { id: string; username: string };
}

interface DmJob {
  id: string;
  triggerType: string;
  recipientUsername: string | null;
  recipientId: string;
  triggerText: string | null;
  dmMessage: string;
  status: string;
  attempts: number;
  errorMessage: string | null;
  createdAt: string;
  rule?: { id: string; name: string } | null;
}

interface WebhookLog {
  id: string;
  eventType: string;
  summary: string;
  payloadJson: string;
  createdAt: string;
}

interface Stats {
  sentCount: number;
  pendingCount: number;
  failedCount: number;
  activeRules: number;
}

export default function DashboardClient({ appUrl }: { appUrl: string }) {
  const [tab, setTab] = useState<"automations" | "activity" | "setup">(
    "automations"
  );
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [jobs, setJobs] = useState<DmJob[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookLog[]>([]);
  const [stats, setStats] = useState<Stats>({
    sentCount: 0,
    pendingCount: 0,
    failedCount: 0,
    activeRules: 0,
  });
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Rule form state
  const [name, setName] = useState("Reel Link Drop");
  const [triggerType, setTriggerType] = useState<
    "COMMENT" | "DM" | "STORY_REPLY"
  >("COMMENT");
  const [mediaId, setMediaId] = useState("ALL");
  const [matchMode, setMatchMode] = useState<"CONTAINS" | "EXACT" | "ANY">(
    "CONTAINS"
  );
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

  // Simulator state
  const [simType, setSimType] = useState<"COMMENT" | "DM" | "STORY_REPLY">(
    "COMMENT"
  );
  const [simUser, setSimUser] = useState("alex_creator");
  const [simText, setSimText] = useState("Please send me the link!");
  const [simRunning, setSimRunning] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, rulesRes, logsRes] = await Promise.all([
        fetch("/api/accounts"),
        fetch("/api/rules"),
        fetch("/api/logs"),
      ]);

      if (accRes.ok) {
        const accData = await accRes.json();
        const list: Account[] = accData.accounts || [];
        setAccounts(list);
        setSelectedAccountId((prev) => prev || list[0]?.id || "");
      }
      if (rulesRes.ok) {
        const rData = await rulesRes.json();
        setRules(rData.rules || []);
      }
      if (logsRes.ok) {
        const lData = await logsRes.json();
        setStats(
          lData.stats || {
            sentCount: 0,
            pendingCount: 0,
            failedCount: 0,
            activeRules: 0,
          }
        );
        setJobs(lData.jobs || []);
        setWebhooks(lData.webhooks || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("connected");
    const err = params.get("error");
    if (connected) {
      setBanner({
        type: "success",
        text: `Connected Instagram account @${connected}!`,
      });
    } else if (err) {
      setBanner({ type: "error", text: err });
    }
  }, [loadAll]);

  useEffect(() => {
    if (!selectedAccountId) return;
    fetch(`/api/media?accountId=${encodeURIComponent(selectedAccountId)}`)
      .then((r) => (r.ok ? r.json() : { media: [] }))
      .then((d) => setMedia(d.media || []))
      .catch(() => setMedia([]));
  }, [selectedAccountId]);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCreateDemoAccount = async () => {
    const res = await fetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "my_creator_account" }),
    });
    if (res.ok) {
      setBanner({
        type: "success",
        text: "Demo account created! You can now create rules and test them in the Simulator.",
      });
      await loadAll();
    } else {
      setBanner({
        type: "error",
        text: "Could not create demo account. Check your MySQL DATABASE_URL in .env.",
      });
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId) {
      setBanner({
        type: "error",
        text: "Connect an Instagram account (or create a Demo Account) first.",
      });
      return;
    }
    setSavingRule(true);
    setBanner(null);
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
        const err = await res.json();
        throw new Error(JSON.stringify(err.error || "Failed to save rule"));
      }
      setBanner({ type: "success", text: `Automation "${name}" saved!` });
      await loadAll();
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save rule",
      });
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (rule: Rule) => {
    await fetch(`/api/rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    await loadAll();
  };

  const handleDeleteRule = async (id: string) => {
    await fetch(`/api/rules/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId) return;
    setSimRunning(true);
    try {
      const res = await fetch("/api/webhook/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          triggerType: simType,
          username: simUser,
          text: simText,
        }),
      });
      const data = await res.json();
      if (data.matched) {
        setBanner({
          type: "success",
          text: `Matched a rule! Simulated DM status: ${data.status}`,
        });
      } else {
        setBanner({
          type: "error",
          text: "No active rule matched that message/keyword.",
        });
      }
      await loadAll();
    } finally {
      setSimRunning(false);
    }
  };

  const cleanAppUrl = appUrl.replace(/\/$/, "");
  const webhookUrl = `${cleanAppUrl}/api/webhook`;
  const oauthCallbackUrl = `${cleanAppUrl}/api/auth/instagram/callback`;
  const cronCommand = `curl -s "${cleanAppUrl}/api/cron/process?secret=YOUR_CRON_SECRET"`;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-600 via-fuchsia-500 to-amber-400 shadow-lg">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">AutoDM Studio</h1>
              <p className="text-xs text-zinc-400">
                Instagram Official API Automation
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {accounts.length > 0 && (
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-pink-500 focus:outline-none"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    @{acc.username}
                    {acc.igUserId.startsWith("demo_") ? " (Demo)" : ""}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={handleCreateDemoAccount}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              Demo Account
            </button>

            <a
              href="/api/auth/instagram"
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-pink-600 to-fuchsia-600 px-4 py-2 text-sm font-semibold text-white shadow transition hover:opacity-90"
            >
              <Instagram className="h-4 w-4" />
              Connect Instagram
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {banner && (
          <div
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
              banner.type === "success"
                ? "border-emerald-800 bg-emerald-950/60 text-emerald-200"
                : "border-rose-800 bg-rose-950/60 text-rose-200"
            }`}
          >
            <span>{banner.text}</span>
            <button
              onClick={() => setBanner(null)}
              className="ml-4 text-xs opacity-75 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Stats Row */}
        <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard
            label="Active Rules"
            value={stats.activeRules}
            accent="text-pink-400"
          />
          <StatCard
            label="DMs Sent"
            value={stats.sentCount}
            accent="text-emerald-400"
          />
          <StatCard
            label="Queued (Pending)"
            value={stats.pendingCount}
            accent="text-amber-400"
          />
          <StatCard
            label="Failed"
            value={stats.failedCount}
            accent="text-rose-400"
          />
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6 flex items-center justify-between border-b border-zinc-800">
          <div className="flex gap-1">
            <TabButton
              active={tab === "automations"}
              onClick={() => setTab("automations")}
              icon={<MessageCircle className="h-4 w-4" />}
              label={`Automations (${rules.length})`}
            />
            <TabButton
              active={tab === "activity"}
              onClick={() => setTab("activity")}
              icon={<Activity className="h-4 w-4" />}
              label={`Activity & Simulator (${jobs.length})`}
            />
            <TabButton
              active={tab === "setup"}
              onClick={() => setTab("setup")}
              icon={<Settings className="h-4 w-4" />}
              label="Meta & Hostinger Setup"
            />
          </div>

          <button
            onClick={loadAll}
            className="mb-2 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* TAB 1: AUTOMATIONS */}
        {tab === "automations" && (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Builder Form */}
            <form
              onSubmit={handleCreateRule}
              className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 lg:col-span-7"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Create Automation Rule</h2>
                <span className="rounded-full bg-pink-500/10 px-2.5 py-0.5 text-xs font-medium text-pink-400">
                  Official API
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Rule Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Reel Freebie Link"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-pink-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Trigger Type
                  </label>
                  <select
                    value={triggerType}
                    onChange={(e) =>
                      setTriggerType(
                        e.target.value as "COMMENT" | "DM" | "STORY_REPLY"
                      )
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-pink-500 focus:outline-none"
                  >
                    <option value="COMMENT">Comment on Post / Reel</option>
                    <option value="DM">Incoming Direct Message</option>
                    <option value="STORY_REPLY">Instagram Story Reply</option>
                  </select>
                </div>
              </div>

              {triggerType === "COMMENT" && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Target Post / Reel
                  </label>
                  <select
                    value={mediaId}
                    onChange={(e) => setMediaId(e.target.value)}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-pink-500 focus:outline-none"
                  >
                    <option value="ALL">All Posts & Reels</option>
                    {media.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.media_type}]{" "}
                        {(m.caption || m.id).slice(0, 65)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Match Mode
                  </label>
                  <select
                    value={matchMode}
                    onChange={(e) =>
                      setMatchMode(
                        e.target.value as "CONTAINS" | "EXACT" | "ANY"
                      )
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-pink-500 focus:outline-none"
                  >
                    <option value="CONTAINS">Contains keyword</option>
                    <option value="EXACT">Exact match</option>
                    <option value="ANY">Any comment / text</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Keywords (comma-separated)
                  </label>
                  <input
                    disabled={matchMode === "ANY"}
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="link, guide, pdf"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm disabled:opacity-40 focus:border-pink-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Auto-DM Message
                </label>
                <textarea
                  required
                  rows={3}
                  value={dmMessage}
                  onChange={(e) => setDmMessage(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-pink-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    CTA Button Label (optional, max 20 chars)
                  </label>
                  <input
                    maxLength={20}
                    value={buttonTitle}
                    onChange={(e) => setButtonTitle(e.target.value)}
                    placeholder="Get the Link"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-pink-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    CTA Button URL (optional)
                  </label>
                  <input
                    type="url"
                    value={buttonUrl}
                    onChange={(e) => setButtonUrl(e.target.value)}
                    placeholder="https://yourdomain.com/freebie"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-pink-500 focus:outline-none"
                  />
                </div>
              </div>

              {triggerType === "COMMENT" && (
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={publicReplyEnabled}
                      onChange={(e) => setPublicReplyEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-zinc-700 accent-pink-600"
                    />
                    Also reply publicly to the comment
                  </label>
                  {publicReplyEnabled && (
                    <input
                      value={publicReplyText}
                      onChange={(e) => setPublicReplyText(e.target.value)}
                      placeholder="Just sent it to your DMs!"
                      className="mt-3 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm focus:border-pink-500 focus:outline-none"
                    />
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={savingRule}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 to-fuchsia-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {savingRule ? "Saving..." : "Save Automation Rule"}
              </button>
            </form>

            {/* Right column: Live Phone Preview + Saved Rules */}
            <div className="space-y-6 lg:col-span-5">
              {/* Live DM Preview */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Live Instagram DM Preview
                </p>
                <div className="rounded-2xl border border-zinc-800 bg-black p-4">
                  <div className="mb-3 flex items-center gap-2 border-b border-zinc-800 pb-2.5">
                    <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-pink-500 to-amber-400" />
                    <span className="text-xs font-semibold">
                      @
                      {accounts.find((a) => a.id === selectedAccountId)
                        ?.username || "your_account"}
                    </span>
                  </div>
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-zinc-800 p-3 text-sm text-zinc-100">
                    <p className="whitespace-pre-wrap">
                      {dmMessage || "Your DM message..."}
                    </p>
                    {buttonTitle && buttonUrl && (
                      <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-zinc-700/80 py-2 text-center text-xs font-semibold text-blue-400">
                        <Link2 className="h-3.5 w-3.5" />
                        {buttonTitle}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Saved Rules List */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
                <h3 className="mb-3 text-sm font-semibold">
                  Saved Rules ({rules.length})
                </h3>
                {rules.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    No rules yet. Create a Demo Account or connect Instagram,
                    then save your first rule!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {rules.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold">
                                {r.name}
                              </span>
                              <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                                {r.triggerType}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-zinc-400">
                              Keywords:{" "}
                              <span className="text-zinc-200">
                                {r.matchMode === "ANY"
                                  ? "Any text"
                                  : r.keywords}
                              </span>{" "}
                              • Triggers:{" "}
                              <span className="text-pink-400">
                                {r.triggerCount}
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleRule(r)}
                              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                r.isActive
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : "bg-zinc-800 text-zinc-400"
                              }`}
                            >
                              {r.isActive ? "Active" : "Paused"}
                            </button>
                            <button
                              onClick={() => handleDeleteRule(r.id)}
                              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                              title="Delete rule"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ACTIVITY & SIMULATOR */}
        {tab === "activity" && (
          <div className="space-y-6">
            {/* Simulator Card */}
            <form
              onSubmit={handleSimulate}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6"
            >
              <div className="mb-4 flex items-center gap-2">
                <Play className="h-4 w-4 text-pink-400" />
                <h2 className="text-base font-semibold">
                  Test Simulator (No Meta App Needed)
                </h2>
              </div>
              <div className="grid gap-3 md:grid-cols-12">
                <select
                  value={simType}
                  onChange={(e) =>
                    setSimType(
                      e.target.value as "COMMENT" | "DM" | "STORY_REPLY"
                    )
                  }
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm md:col-span-3"
                >
                  <option value="COMMENT">Comment</option>
                  <option value="DM">Direct Message</option>
                  <option value="STORY_REPLY">Story Reply</option>
                </select>
                <input
                  value={simUser}
                  onChange={(e) => setSimUser(e.target.value)}
                  placeholder="follower_username"
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm md:col-span-3"
                />
                <input
                  value={simText}
                  onChange={(e) => setSimText(e.target.value)}
                  placeholder="Comment or DM text..."
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm md:col-span-4"
                />
                <button
                  type="submit"
                  disabled={simRunning || !selectedAccountId}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-500 disabled:opacity-50 md:col-span-2"
                >
                  <Send className="h-4 w-4" />
                  Test
                </button>
              </div>
            </form>

            {/* DM Queue / Sent Table */}
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60">
              <div className="border-b border-zinc-800 px-6 py-4">
                <h3 className="text-sm font-semibold">Recent Auto-DM Jobs</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-zinc-800 bg-zinc-950/60 text-xs text-zinc-400">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Trigger</th>
                      <th className="px-4 py-3">Rule</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {jobs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-6 text-center text-zinc-500"
                        >
                          No DM jobs recorded yet. Try the Simulator above!
                        </td>
                      </tr>
                    ) : (
                      jobs.map((j) => (
                        <tr key={j.id} className="hover:bg-zinc-900/80">
                          <td className="px-4 py-3 font-medium">
                            @{j.recipientUsername || j.recipientId}
                          </td>
                          <td className="px-4 py-3 text-zinc-300">
                            <span className="mr-1.5 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px]">
                              {j.triggerType}
                            </span>
                            {j.triggerText}
                          </td>
                          <td className="px-4 py-3 text-zinc-400">
                            {j.rule?.name || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                j.status === "SENT"
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : j.status === "PENDING"
                                    ? "bg-amber-500/15 text-amber-400"
                                    : "bg-rose-500/15 text-rose-400"
                              }`}
                            >
                              {j.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-500">
                            {new Date(j.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Raw Webhook Logs */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
              <h3 className="mb-3 text-sm font-semibold">
                Incoming Webhook Logs ({webhooks.length})
              </h3>
              <div className="space-y-2">
                {webhooks.length === 0 ? (
                  <p className="text-sm text-zinc-500">No webhook logs yet.</p>
                ) : (
                  webhooks.map((w) => (
                    <div
                      key={w.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="mr-2 font-mono font-semibold text-pink-400">
                          {w.eventType}
                        </span>
                        <span className="text-zinc-300">{w.summary}</span>
                      </div>
                      <span className="text-zinc-500">
                        {new Date(w.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SETUP GUIDE */}
        {tab === "setup" && (
          <div className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-base font-semibold">
              Meta Developer App & Hostinger Deployment Checklist
            </h2>

            <div className="space-y-4">
              <CopyRow
                label="1. Meta OAuth Redirect URI"
                value={oauthCallbackUrl}
                copied={copiedKey === "oauth"}
                onCopy={() => handleCopy("oauth", oauthCallbackUrl)}
              />
              <CopyRow
                label="2. Meta Webhook Callback URL"
                value={webhookUrl}
                copied={copiedKey === "webhook"}
                onCopy={() => handleCopy("webhook", webhookUrl)}
              />
              <CopyRow
                label="3. Hostinger Cron Job (Run every 1 minute for queue retries & token refresh)"
                value={cronCommand}
                copied={copiedKey === "cron"}
                onCopy={() => handleCopy("cron", cronCommand)}
              />
            </div>

            <ol className="list-inside list-decimal space-y-2 pt-2 text-sm text-zinc-300">
              <li>
                Go to <strong>developers.facebook.com</strong> → Create App →
                Select <strong>Other / Business</strong> → Add{" "}
                <strong>Instagram API with Instagram Login</strong>.
              </li>
              <li>
                Add the OAuth Redirect URI above under{" "}
                <strong>Business Login for Instagram → Settings</strong> and copy
                your <code>INSTAGRAM_APP_ID</code> &{" "}
                <code>INSTAGRAM_APP_SECRET</code> into <code>.env</code>.
              </li>
              <li>
                Under <strong>Webhooks</strong>, paste the Webhook Callback URL
                and your <code>META_WEBHOOK_VERIFY_TOKEN</code>, then subscribe
                to <code>comments</code>, <code>live_comments</code>, and{" "}
                <code>messages</code>.
              </li>
              <li>
                On <strong>Hostinger hPanel</strong>: create a MySQL database,
                deploy this Git repo as a Node.js/Next.js app on a subdomain
                (e.g. <code>dm.yourdomain.com</code>), exclude{" "}
                <code>/api/*</code> from page caching, and add the Cron Job
                above.
              </li>
            </ol>
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <p className="text-xs font-medium text-zinc-400">{label}</p>
      <p className={`mt-2 text-3xl font-bold tracking-tight ${accent}`}>
        {value}
      </p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
        active
          ? "border-pink-500 text-white"
          : "border-transparent text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {icon}
      {label}
    </button>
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
      <p className="mb-1.5 text-xs font-medium text-zinc-400">{label}</p>
      <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2">
        <code className="flex-1 overflow-x-auto text-xs text-pink-300">
          {value}
        </code>
        <button
          onClick={onCopy}
          className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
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
