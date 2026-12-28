"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  Check,
  Copy,
  Instagram,
  Link2,
  LogOut,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  Trash2,
  UserPlus,
} from "lucide-react";

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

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
  requireFollow?: boolean;
  followPromptMessage?: string | null;
  followButtonLabel?: string | null;
  notFollowingMessage?: string | null;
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

type TabKey = "automations" | "activity" | "setup";

const NAV_ITEMS: Array<{
  key: TabKey;
  label: string;
  shortLabel: string;
  icon: typeof MessageCircle;
}> = [
  {
    key: "automations",
    label: "Automations",
    shortLabel: "Rules",
    icon: MessageCircle,
  },
  {
    key: "activity",
    label: "Activity & Test",
    shortLabel: "Activity",
    icon: Activity,
  },
  {
    key: "setup",
    label: "Meta & Hostinger",
    shortLabel: "Setup",
    icon: Settings,
  },
];

export default function DashboardClient({
  appUrl,
  user,
}: {
  appUrl: string;
  user: AuthUser;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("automations");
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
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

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
  const [requireFollow, setRequireFollow] = useState(false);
  const [followPromptMessage, setFollowPromptMessage] = useState(
    "Hey! Please follow our page first so I can send you the link, then tap the button below."
  );
  const [followButtonLabel, setFollowButtonLabel] = useState("Yes, I followed!");
  const [notFollowingMessage, setNotFollowingMessage] = useState(
    "It looks like you haven't followed yet! Tap Follow on our profile, then press the button below to verify."
  );
  const [savingRule, setSavingRule] = useState(false);

  // Simulator state
  const [simType, setSimType] = useState<"COMMENT" | "DM" | "STORY_REPLY">(
    "COMMENT"
  );
  const [simUser, setSimUser] = useState("alex_creator");
  const [simText, setSimText] = useState("Please send me the link!");
  const [simRunning, setSimRunning] = useState(false);
  const [simIsFollowing, setSimIsFollowing] = useState(false);
  const [simCheckingFollow, setSimCheckingFollow] = useState(false);
  const [simFollowThread, setSimFollowThread] = useState<{
    ruleId: string;
    buttonLabel: string;
    status: "AWAITING_FOLLOW" | "SENT";
    messages: Array<{
      role: "bot" | "user";
      text: string;
      buttonTitle?: string | null;
      buttonUrl?: string | null;
    }>;
  } | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3200);
  }, []);

  const loadAll = useCallback(async () => {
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
    } catch {
      setErrorBanner("Failed to refresh workspace data. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("connected");
    const err = params.get("error");
    if (connected) {
      showToast(`Connected Instagram account @${connected}.`);
    } else if (err) {
      setErrorBanner(err);
    }
  }, [loadAll, showToast]);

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
    showToast("Copied to clipboard.");
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const handleCreateDemoAccount = async () => {
    setErrorBanner(null);
    const res = await fetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "my_creator_account" }),
    });
    if (res.ok) {
      showToast("Demo account ready. Create a rule or run the simulator.");
      await loadAll();
    } else {
      setErrorBanner(
        "Could not create demo account. Verify DATABASE_URL in your .env file."
      );
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    if (!selectedAccountId) {
      setErrorBanner(
        "Connect an Instagram account or add a Demo Account before saving a rule."
      );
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
          requireFollow,
          followPromptMessage: requireFollow
            ? followPromptMessage.trim() || null
            : null,
          followButtonLabel: requireFollow
            ? followButtonLabel.trim() || null
            : null,
          notFollowingMessage: requireFollow
            ? notFollowingMessage.trim() || null
            : null,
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
      showToast(`Saved automation "${name}".`);
      await loadAll();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to save automation rule."
      );
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (rule: Rule) => {
    const res = await fetch(`/api/rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    if (res.ok) {
      showToast(
        `${rule.name} ${!rule.isActive ? "activated" : "paused"}.`
      );
      await loadAll();
    }
  };

  const handleDeleteRule = async (id: string) => {
    const res = await fetch(`/api/rules/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Automation deleted.");
      await loadAll();
    }
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    if (!selectedAccountId) {
      setErrorBanner("Add a Demo Account or connect Instagram first.");
      return;
    }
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
        if (data.status === "AWAITING_FOLLOW" && data.ruleId) {
          setSimFollowThread({
            ruleId: data.ruleId,
            buttonLabel: data.buttonLabel || "Yes, I followed!",
            status: "AWAITING_FOLLOW",
            messages: [
              { role: "user", text: simText },
              { role: "bot", text: data.promptMessage },
            ],
          });
          showToast(
            'Follow Gate triggered — tap "Yes, I followed!" below to test.'
          );
        } else {
          setSimFollowThread(null);
          showToast(`Rule matched — simulated DM status: ${data.status}.`);
        }
      } else {
        setSimFollowThread(null);
        setErrorBanner("No active rule matched that comment or message.");
      }
      await loadAll();
    } finally {
      setSimRunning(false);
    }
  };

  const handleSimFollowCheck = async () => {
    if (!simFollowThread || !selectedAccountId) return;
    setSimCheckingFollow(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/webhook/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "FOLLOW_CHECK",
          accountId: selectedAccountId,
          ruleId: simFollowThread.ruleId,
          username: simUser,
          isFollowing: simIsFollowing,
        }),
      });
      const data = await res.json();
      if (data.matched) {
        setSimFollowThread((prev) =>
          prev
            ? {
                ...prev,
                status: data.status === "SENT" ? "SENT" : "AWAITING_FOLLOW",
                buttonLabel: data.buttonLabel || prev.buttonLabel,
                messages: [
                  ...prev.messages,
                  { role: "user", text: prev.buttonLabel },
                  {
                    role: "bot",
                    text: data.message,
                    buttonTitle: data.buttonTitle,
                    buttonUrl: data.buttonUrl,
                  },
                ],
              }
            : null
        );
        if (data.status === "SENT") {
          showToast("Follow verified — final DM unlocked and sent!");
        } else {
          showToast("Not following yet — reminder sent again.");
        }
      }
      await loadAll();
    } finally {
      setSimCheckingFollow(false);
    }
  };

  const cleanAppUrl = appUrl.replace(/\/$/, "");
  const webhookUrl = `${cleanAppUrl}/api/webhook`;
  const oauthCallbackUrl = `${cleanAppUrl}/api/auth/instagram/callback`;
  const cronCommand = `curl -s "${cleanAppUrl}/api/cron/process?secret=YOUR_CRON_SECRET"`;
  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const currentTabMeta = NAV_ITEMS.find((item) => item.key === tab)!;

  return (
    <div className="min-h-screen bg-canvas text-ink md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:sticky md:top-0 md:z-10 md:flex md:h-screen md:w-[248px] md:shrink-0 md:flex-col md:justify-between md:border-r md:border-black/[0.09] md:bg-sidebar md:p-4">
        <div className="space-y-6">
          {/* Brand */}
          <div className="flex items-center gap-3 px-2 pt-1">
            <img
              src="/logo.png"
              alt="AutoDM Studio logo"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-ink">
                AutoDM Studio
              </p>
              <p className="truncate text-xs text-muted">
                Instagram API Console
              </p>
            </div>
          </div>

          {/* Connected account block */}
          <div className="hairline-border rounded-xl bg-surface p-3">
            <label
              htmlFor="sidebar-account"
              className="mb-1.5 block text-xs font-medium text-muted"
            >
              Active account
            </label>
            {accounts.length > 0 ? (
              <select
                id="sidebar-account"
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="hairline-border h-10 w-full rounded-lg bg-canvas px-2.5 text-sm font-medium text-ink focus:border-accent"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    @{acc.username}
                    {acc.igUserId.startsWith("demo_") ? " (Demo)" : ""}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-muted">No account connected yet.</p>
            )}
            <div className="mt-2.5 grid gap-2">
              <a
                href="/api/auth/instagram"
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-ink px-3 text-xs font-semibold text-canvas transition hover:bg-stone-800 active:scale-[0.98]"
              >
                <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                Connect Instagram
              </a>
              <button
                type="button"
                onClick={handleCreateDemoAccount}
                className="hairline-border inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-surface px-3 text-xs font-medium text-ink transition hover:bg-surface-hover active:scale-[0.98]"
              >
                <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                Add demo account
              </button>
            </div>
          </div>

          {/* Primary navigation */}
          <nav aria-label="Primary" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-sm font-medium transition ${
                    isActive
                      ? "bg-surface text-ink shadow-sm"
                      : "text-muted hover:bg-surface-hover hover:text-ink"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? "text-accent" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User profile & sign out */}
        <div className="hairline-border rounded-xl bg-surface p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-black/[0.09] bg-canvas px-3 text-xs font-semibold text-ink transition hover:bg-surface-hover active:scale-[0.98] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col pb-[76px] md:pb-0">
        {/* Sticky top header */}
        <header className="sticky top-0 z-10 flex h-[56px] items-center justify-between gap-3 border-b border-black/[0.09] bg-canvas/95 px-4 backdrop-blur md:h-[64px] md:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.png"
              alt="AutoDM Studio logo"
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 object-contain md:hidden"
            />
            <h1 className="heading-balance truncate text-xl font-semibold leading-none tracking-[-0.025em] text-ink md:text-2xl">
              {currentTabMeta.label}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              className="hairline-border inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-surface-hover active:scale-[0.98]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sign out"
              className="hairline-border inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-surface px-2.5 text-xs font-semibold text-ink transition hover:bg-surface-hover md:hidden"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          {/* Mobile account controls */}
          <div className="mb-5 flex flex-wrap items-center gap-2 md:hidden">
            {accounts.length > 0 && (
              <select
                aria-label="Active Instagram account"
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="hairline-border h-11 min-w-0 flex-1 rounded-[10px] bg-surface px-3 text-sm font-medium text-ink"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    @{acc.username}
                    {acc.igUserId.startsWith("demo_") ? " (Demo)" : ""}
                  </option>
                ))}
              </select>
            )}
            <a
              href="/api/auth/instagram"
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-ink px-3.5 text-xs font-semibold text-canvas"
            >
              <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
              Connect
            </a>
            <button
              type="button"
              onClick={handleCreateDemoAccount}
              className="hairline-border inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-surface px-3.5 text-xs font-semibold text-ink"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Demo
            </button>
          </div>

          {/* Persistent inline error alert */}
          {errorBanner && (
            <div
              role="alert"
              className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="shrink-0 whitespace-nowrap text-xs font-semibold underline-offset-2 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Swiss hairline-grid KPI bar */}
          <section
            aria-label="Automation metrics"
            className="hairline-border card-elevation mb-8 grid grid-cols-2 overflow-hidden rounded-2xl bg-surface lg:grid-cols-4"
          >
            <MetricCell
              label="Active rules"
              value={stats.activeRules}
              className="border-b border-r border-black/[0.08] lg:border-b-0"
            />
            <MetricCell
              label="DMs sent"
              value={stats.sentCount}
              tone="positive"
              className="border-b border-black/[0.08] lg:border-b-0 lg:border-r"
            />
            <MetricCell
              label="Queued"
              value={stats.pendingCount}
              tone="warning"
              className="border-r border-black/[0.08]"
            />
            <MetricCell
              label="Failed"
              value={stats.failedCount}
              tone="danger"
            />
          </section>

          {/* TAB 1: AUTOMATIONS */}
          {tab === "automations" && (
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <form
                onSubmit={handleCreateRule}
                className="hairline-border card-elevation space-y-5 rounded-2xl bg-surface p-5 sm:p-6 lg:col-span-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.08] pb-4">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-ink">
                      New automation rule
                    </h2>
                    <p className="mt-0.5 text-sm text-muted">
                      Match a comment, DM, or Story reply and send a Private
                      Reply.
                    </p>
                  </div>
                  <span className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#1D4ED8]">
                    Meta API
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rule-name"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Rule name
                    </label>
                    <input
                      id="rule-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Reel Freebie Link"
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3.5 text-sm text-ink placeholder:text-stone-400 focus:border-accent"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="rule-trigger"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Trigger type
                    </label>
                    <select
                      id="rule-trigger"
                      value={triggerType}
                      onChange={(e) =>
                        setTriggerType(
                          e.target.value as "COMMENT" | "DM" | "STORY_REPLY"
                        )
                      }
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink focus:border-accent"
                    >
                      <option value="COMMENT">Comment on Post / Reel</option>
                      <option value="DM">Incoming Direct Message</option>
                      <option value="STORY_REPLY">Instagram Story Reply</option>
                    </select>
                  </div>
                </div>

                {triggerType === "COMMENT" && (
                  <div>
                    <label
                      htmlFor="rule-media"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Target post or Reel
                    </label>
                    <select
                      id="rule-media"
                      value={mediaId}
                      onChange={(e) => setMediaId(e.target.value)}
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink focus:border-accent"
                    >
                      <option value="ALL">All posts and Reels</option>
                      {media.map((m) => (
                        <option key={m.id} value={m.id}>
                          [{m.media_type}] {(m.caption || m.id).slice(0, 64)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="rule-match-mode"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Match mode
                    </label>
                    <select
                      id="rule-match-mode"
                      value={matchMode}
                      onChange={(e) =>
                        setMatchMode(
                          e.target.value as "CONTAINS" | "EXACT" | "ANY"
                        )
                      }
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink focus:border-accent"
                    >
                      <option value="CONTAINS">Contains keyword</option>
                      <option value="EXACT">Exact match</option>
                      <option value="ANY">Any text</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="rule-keywords"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Keywords (comma-separated)
                    </label>
                    <input
                      id="rule-keywords"
                      disabled={matchMode === "ANY"}
                      value={keywords}
                      onChange={(e) => setKeywords(e.target.value)}
                      placeholder="link, guide, pdf"
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3.5 text-sm text-ink placeholder:text-stone-400 focus:border-accent disabled:opacity-50"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="rule-dm-message"
                    className="mb-1.5 block text-sm font-medium text-ink"
                  >
                    Auto-DM message
                  </label>
                  <textarea
                    id="rule-dm-message"
                    required
                    rows={3}
                    value={dmMessage}
                    onChange={(e) => setDmMessage(e.target.value)}
                    className="hairline-border w-full rounded-[10px] bg-canvas/50 px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-accent"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rule-btn-title"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Button label (max 20 chars)
                    </label>
                    <input
                      id="rule-btn-title"
                      maxLength={20}
                      value={buttonTitle}
                      onChange={(e) => setButtonTitle(e.target.value)}
                      placeholder="Get the Link"
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3.5 text-sm text-ink placeholder:text-stone-400 focus:border-accent"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rule-btn-url"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Button destination URL
                    </label>
                    <input
                      id="rule-btn-url"
                      type="url"
                      value={buttonUrl}
                      onChange={(e) => setButtonUrl(e.target.value)}
                      placeholder="https://yourdomain.com/guide"
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3.5 text-sm text-ink placeholder:text-stone-400 focus:border-accent"
                    />
                  </div>
                </div>

                {triggerType === "COMMENT" && (
                  <div className="rounded-xl bg-sidebar p-4">
                    <label className="flex min-h-[28px] cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={publicReplyEnabled}
                        onChange={(e) =>
                          setPublicReplyEnabled(e.target.checked)
                        }
                        className="h-4 w-4 rounded accent-accent"
                      />
                      Post a public reply under the comment
                    </label>
                    {publicReplyEnabled && (
                      <div className="mt-3">
                        <label
                          htmlFor="rule-public-reply"
                          className="sr-only"
                        >
                          Public comment reply text
                        </label>
                        <input
                          id="rule-public-reply"
                          value={publicReplyText}
                          onChange={(e) => setPublicReplyText(e.target.value)}
                          placeholder="Just sent it to your DMs!"
                          className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3.5 text-sm text-ink focus:border-accent"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Follow Gate section with smooth Accordion glide */}
                <div className="rounded-xl bg-sidebar p-4">
                  <label className="flex min-h-[28px] cursor-pointer items-start gap-2.5 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={requireFollow}
                      onChange={(e) => setRequireFollow(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-accent"
                    />
                    <span>
                      <span className="inline-flex items-center gap-1.5">
                        <UserPlus className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                        Require follow before sending DM (Follow Gate)
                      </span>
                      <span className="mt-0.5 block text-xs font-normal text-muted">
                        Checks if they follow you via Meta API. If not, reminds
                        them until they follow and tap confirm.
                      </span>
                    </span>
                  </label>

                  <div
                    aria-hidden={!requireFollow}
                    className={`grid transition-[grid-template-rows,opacity,margin] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      requireFollow
                        ? "mt-4 grid-rows-[1fr] opacity-100"
                        : "pointer-events-none mt-0 grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="-m-1 overflow-hidden p-1">
                      <div className="space-y-3 border-t border-black/[0.08] pt-3">
                        <div>
                          <label
                            htmlFor="rule-follow-prompt"
                            className="mb-1 block text-xs font-medium text-ink"
                          >
                            Ask-to-follow DM
                          </label>
                          <textarea
                            id="rule-follow-prompt"
                            rows={2}
                            maxLength={640}
                            tabIndex={requireFollow ? 0 : -1}
                            value={followPromptMessage}
                            onChange={(e) =>
                              setFollowPromptMessage(e.target.value)
                            }
                            className="hairline-border w-full rounded-[10px] bg-surface px-3 py-2 text-sm text-ink"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="rule-follow-btn"
                            className="mb-1 block text-xs font-medium text-ink"
                          >
                            Verify button label (max 20 chars)
                          </label>
                          <input
                            id="rule-follow-btn"
                            maxLength={20}
                            tabIndex={requireFollow ? 0 : -1}
                            value={followButtonLabel}
                            onChange={(e) =>
                              setFollowButtonLabel(e.target.value)
                            }
                            placeholder="Yes, I followed!"
                            className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3 text-sm text-ink"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="rule-not-following"
                            className="mb-1 block text-xs font-medium text-ink"
                          >
                            Reminder if not following yet
                          </label>
                          <textarea
                            id="rule-not-following"
                            rows={2}
                            maxLength={640}
                            tabIndex={requireFollow ? 0 : -1}
                            value={notFollowingMessage}
                            onChange={(e) =>
                              setNotFollowingMessage(e.target.value)
                            }
                            className="hairline-border w-full rounded-[10px] bg-surface px-3 py-2 text-sm text-ink"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingRule}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-accent px-5 text-sm font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {savingRule ? "Saving..." : "Save automation"}
                </button>
              </form>

              {/* Right column: Preview + Saved Rules */}
              <div className="space-y-6 lg:col-span-5">
                <section className="hairline-border card-elevation rounded-2xl bg-surface p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink">
                      DM preview
                    </h3>
                    <span className="text-xs text-muted">
                      {triggerType === "COMMENT"
                        ? "Private Reply"
                        : triggerType === "STORY_REPLY"
                          ? "Story DM"
                          : "Direct Reply"}
                    </span>
                  </div>
                  <div className="rounded-xl bg-canvas p-4">
                    <div className="mb-3 flex items-center gap-2.5 border-b border-black/[0.08] pb-2.5">
                      <div
                        aria-hidden="true"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[11px] font-semibold uppercase text-canvas"
                      >
                        {(selectedAccount?.username || "a").slice(0, 1)}
                      </div>
                      <span className="text-xs font-semibold text-ink">
                        @{selectedAccount?.username || "your_account"}
                      </span>
                    </div>
                    {requireFollow ? (
                      <div className="space-y-3">
                        <div className="hairline-border max-w-[92%] rounded-2xl rounded-tl-sm bg-surface p-3.5 text-sm leading-relaxed text-ink shadow-sm">
                          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#1D4ED8]">
                            Step 1 · Follow Check
                          </p>
                          <p className="whitespace-pre-wrap">
                            {followPromptMessage ||
                              "Please follow us first, then tap below."}
                          </p>
                          <div className="mt-3 flex min-h-[38px] items-center justify-center rounded-lg bg-sidebar px-3 text-xs font-semibold text-ink">
                            {followButtonLabel || "Yes, I followed!"}
                          </div>
                        </div>
                        <p className="pl-1 text-[11px] text-muted">
                          Not following yet → sends reminder &amp; re-checks on
                          tap
                        </p>
                        <div className="hairline-border max-w-[92%] rounded-2xl rounded-tl-sm bg-surface p-3.5 text-sm leading-relaxed text-ink shadow-sm">
                          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#166534]">
                            Step 2 · Follow Verified
                          </p>
                          <p className="whitespace-pre-wrap">
                            {dmMessage ||
                              "Write your automated reply message..."}
                          </p>
                          {buttonTitle && buttonUrl && (
                            <div className="mt-3 flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-sidebar px-3 text-xs font-semibold text-[#1D4ED8]">
                              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="truncate">{buttonTitle}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="hairline-border max-w-[90%] rounded-2xl rounded-tl-sm bg-surface p-3.5 text-sm leading-relaxed text-ink shadow-sm">
                        <p className="whitespace-pre-wrap">
                          {dmMessage || "Write your automated reply message..."}
                        </p>
                        {buttonTitle && buttonUrl && (
                          <div className="mt-3 flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-sidebar px-3 text-xs font-semibold text-[#1D4ED8]">
                            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="truncate">{buttonTitle}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>

                <section className="hairline-border card-elevation rounded-2xl bg-surface p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink">
                      Saved rules
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      {rules.length}
                    </span>
                  </div>
                  {rules.length === 0 ? (
                    <p className="rounded-xl bg-canvas p-4 text-sm text-muted">
                      No automations yet. Add a Demo Account or connect
                      Instagram, then save your first rule.
                    </p>
                  ) : (
                    <ul className="divide-y divide-black/[0.08]">
                      {rules.map((r) => (
                        <li key={r.id} className="py-3.5 first:pt-1 last:pb-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-sm font-semibold text-ink">
                                  {r.name}
                                </span>
                                <span className="rounded bg-sidebar px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted">
                                  {r.triggerType}
                                </span>
                                {r.requireFollow && (
                                  <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                                    Follow Gate
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-muted">
                                {r.matchMode === "ANY"
                                  ? "Any text"
                                  : r.keywords || "No keywords"}
                                {" · "}
                                <span className="tabular-nums font-medium text-ink">
                                  {r.triggerCount}
                                </span>{" "}
                                triggers
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleRule(r)}
                                className={`min-h-[34px] whitespace-nowrap rounded-full px-3 text-xs font-semibold transition ${
                                  r.isActive
                                    ? "bg-[#DCFCE7] text-[#166534] hover:opacity-90"
                                    : "bg-sidebar text-muted hover:text-ink"
                                }`}
                              >
                                {r.isActive ? "Active" : "Paused"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRule(r.id)}
                                aria-label={`Delete ${r.name}`}
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-[#FEE2E2] hover:text-[#991B1B]"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* TAB 2: ACTIVITY & SIMULATOR */}
          {tab === "activity" && (
            <div className="space-y-6">
              <form
                onSubmit={handleSimulate}
                className="hairline-border card-elevation rounded-2xl bg-surface p-5 sm:p-6"
              >
                <div className="mb-4 flex items-center gap-2">
                  <Play className="h-4 w-4 text-accent" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-ink">
                    Webhook simulator
                  </h2>
                </div>
                <div className="grid gap-3 md:grid-cols-12">
                  <div className="md:col-span-3">
                    <label
                      htmlFor="sim-type"
                      className="mb-1 block text-xs font-medium text-muted"
                    >
                      Event type
                    </label>
                    <select
                      id="sim-type"
                      value={simType}
                      onChange={(e) =>
                        setSimType(
                          e.target.value as "COMMENT" | "DM" | "STORY_REPLY"
                        )
                      }
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink focus:border-accent"
                    >
                      <option value="COMMENT">Comment</option>
                      <option value="DM">Direct Message</option>
                      <option value="STORY_REPLY">Story Reply</option>
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label
                      htmlFor="sim-user"
                      className="mb-1 block text-xs font-medium text-muted"
                    >
                      Follower handle
                    </label>
                    <input
                      id="sim-user"
                      value={simUser}
                      onChange={(e) => setSimUser(e.target.value)}
                      placeholder="follower_username"
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink focus:border-accent"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label
                      htmlFor="sim-text"
                      className="mb-1 block text-xs font-medium text-muted"
                    >
                      Incoming text
                    </label>
                    <input
                      id="sim-text"
                      value={simText}
                      onChange={(e) => setSimText(e.target.value)}
                      placeholder="Please send me the link!"
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink focus:border-accent"
                    />
                  </div>
                  <div className="flex items-end md:col-span-2">
                    <button
                      type="submit"
                      disabled={simRunning || !selectedAccountId}
                      className="inline-flex h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Run test
                    </button>
                  </div>
                </div>
              </form>

              {simFollowThread && (
                <section className="hairline-border card-elevation rounded-2xl bg-surface p-5 sm:p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] pb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">
                        Interactive Follow Gate test thread
                      </h3>
                      <p className="text-xs text-muted">
                        Toggle whether @{simUser} follows you, then tap the
                        verify button to test the loop.
                      </p>
                    </div>
                    <label className="hairline-border inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg bg-canvas px-3 text-xs font-semibold text-ink">
                      <input
                        type="checkbox"
                        checked={simIsFollowing}
                        onChange={(e) => setSimIsFollowing(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#166534]"
                      />
                      User follows @{selectedAccount?.username || "your_account"}:{" "}
                      <span
                        className={
                          simIsFollowing ? "text-[#166534]" : "text-[#991B1B]"
                        }
                      >
                        {simIsFollowing ? "Yes" : "No"}
                      </span>
                    </label>
                  </div>

                  <div className="space-y-2.5 rounded-xl bg-canvas p-4">
                    {simFollowThread.messages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${
                          msg.role === "user" ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                            msg.role === "user"
                              ? "rounded-tr-sm bg-[#111827] text-white"
                              : "hairline-border rounded-tl-sm bg-surface text-ink shadow-sm"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                          {msg.buttonTitle && msg.buttonUrl && (
                            <div className="mt-2.5 flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-sidebar px-3 text-xs font-semibold text-[#1D4ED8]">
                              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{msg.buttonTitle}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {simFollowThread.status === "AWAITING_FOLLOW" && (
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={simCheckingFollow}
                        onClick={handleSimFollowCheck}
                        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] bg-[#111827] px-4 text-sm font-semibold text-white transition hover:bg-[#1F2937] active:scale-[0.97] disabled:opacity-60"
                      >
                        {simCheckingFollow
                          ? "Checking follow status..."
                          : `Tap "${simFollowThread.buttonLabel}"`}
                      </button>
                      <span className="text-xs text-muted">
                        Current mock check:{" "}
                        {simIsFollowing
                          ? "Following → unlocks final DM"
                          : "Not following → sends reminder again"}
                      </span>
                    </div>
                  )}
                </section>
              )}

              <section className="hairline-border card-elevation overflow-hidden rounded-2xl bg-surface">
                <div className="flex items-center justify-between border-b border-black/[0.08] px-5 py-4">
                  <h3 className="text-sm font-semibold text-ink">
                    Recent DM jobs
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-muted">
                    {jobs.length} shown
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="border-b border-black/[0.08] bg-canvas text-xs font-medium text-muted">
                      <tr>
                        <th className="px-5 py-3">Follower</th>
                        <th className="px-4 py-3">Trigger</th>
                        <th className="px-4 py-3">Rule</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.06]">
                      {jobs.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-5 py-8 text-center text-sm text-muted"
                          >
                            No DM jobs recorded yet. Run the simulator above to
                            verify a rule.
                          </td>
                        </tr>
                      ) : (
                        jobs.map((j) => (
                          <tr key={j.id} className="hover:bg-canvas/50">
                            <td className="px-5 py-3 font-medium text-ink">
                              @{j.recipientUsername || j.recipientId}
                            </td>
                            <td className="px-4 py-3 text-muted">
                              <span className="mr-2 rounded bg-sidebar px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink">
                                {j.triggerType}
                              </span>
                              <span className="text-ink">{j.triggerText}</span>
                            </td>
                            <td className="px-4 py-3 text-muted">
                              {j.rule?.name || "—"}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  j.status === "SENT"
                                    ? "bg-[#DCFCE7] text-[#166534]"
                                    : j.status === "AWAITING_FOLLOW"
                                      ? "bg-[#EFF6FF] text-[#1D4ED8]"
                                      : j.status === "PENDING"
                                        ? "bg-[#FEF3C7] text-[#92400E]"
                                        : "bg-[#FEE2E2] text-[#991B1B]"
                                }`}
                              >
                                {j.status === "AWAITING_FOLLOW"
                                  ? "Awaiting follow"
                                  : j.status}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-muted">
                              {new Date(j.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="hairline-border card-elevation rounded-2xl bg-surface p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-ink">
                    Webhook logs
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-muted">
                    {webhooks.length}
                  </span>
                </div>
                {webhooks.length === 0 ? (
                  <p className="text-sm text-muted">No webhook events yet.</p>
                ) : (
                  <ul className="divide-y divide-black/[0.06]">
                    {webhooks.map((w) => (
                      <li
                        key={w.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="mr-2 font-mono font-semibold text-[#1D4ED8]">
                            {w.eventType}
                          </span>
                          <span className="text-ink">{w.summary}</span>
                        </div>
                        <span className="font-mono tabular-nums text-muted">
                          {new Date(w.createdAt).toLocaleTimeString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {/* TAB 3: SETUP */}
          {tab === "setup" && (
            <section className="hairline-border card-elevation space-y-6 rounded-2xl bg-surface p-5 sm:p-6">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Meta Developer App & Hostinger checklist
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Copy these endpoints into Meta Developers and Hostinger hPanel
                  to go live on your domain.
                </p>
              </div>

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
                  label="3. Hostinger Cron Job (every 1 minute)"
                  value={cronCommand}
                  copied={copiedKey === "cron"}
                  onCopy={() => handleCopy("cron", cronCommand)}
                />
              </div>

              <ol className="list-inside list-decimal space-y-2.5 border-t border-black/[0.08] pt-5 text-sm leading-relaxed text-muted">
                <li>
                  Open <strong className="text-ink">developers.facebook.com</strong>{" "}
                  → create a Business app → add{" "}
                  <strong className="text-ink">
                    Instagram API with Instagram Login
                  </strong>
                  .
                </li>
                <li>
                  Add the OAuth Redirect URI under{" "}
                  <strong className="text-ink">
                    Business Login for Instagram → Settings
                  </strong>{" "}
                  and place{" "}
                  <code className="font-mono-code rounded bg-sidebar px-1.5 py-0.5 text-xs text-ink">
                    INSTAGRAM_APP_ID
                  </code>{" "}
                  and{" "}
                  <code className="font-mono-code rounded bg-sidebar px-1.5 py-0.5 text-xs text-ink">
                    INSTAGRAM_APP_SECRET
                  </code>{" "}
                  in <code className="font-mono-code text-xs">.env</code>.
                </li>
                <li>
                  Configure <strong className="text-ink">Webhooks</strong> with
                  the Callback URL and your verify token, then subscribe to{" "}
                  <code className="font-mono-code rounded bg-sidebar px-1.5 py-0.5 text-xs text-ink">
                    comments
                  </code>
                  ,{" "}
                  <code className="font-mono-code rounded bg-sidebar px-1.5 py-0.5 text-xs text-ink">
                    live_comments
                  </code>
                  , and{" "}
                  <code className="font-mono-code rounded bg-sidebar px-1.5 py-0.5 text-xs text-ink">
                    messages
                  </code>
                  , and{" "}
                  <code className="font-mono-code rounded bg-sidebar px-1.5 py-0.5 text-xs text-ink">
                    messaging_postbacks
                  </code>
                  .
                </li>
                <li>
                  In <strong className="text-ink">Hostinger hPanel</strong>:
                  create a MySQL database, deploy via Git on a subdomain, exclude{" "}
                  <code className="font-mono-code rounded bg-sidebar px-1.5 py-0.5 text-xs text-ink">
                    /api/*
                  </code>{" "}
                  from cache, run{" "}
                  <code className="font-mono-code rounded bg-sidebar px-1.5 py-0.5 text-xs text-ink">
                    npx prisma db push
                  </code>{" "}
                  over SSH, and add the Cron Job above.
                </li>
              </ol>
            </section>
          )}
        </main>
      </div>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-black/[0.09] bg-surface/95 backdrop-blur md:hidden"
      >
        <div className="grid h-[58px] grid-cols-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                  isActive ? "text-accent" : "text-muted"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Non-blocking status toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-canvas shadow-lg md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function MetricCell({
  label,
  value,
  tone,
  className = "",
}: {
  label: string;
  value: number;
  tone?: "positive" | "warning" | "danger";
  className?: string;
}) {
  const toneClass =
    tone === "positive"
      ? "text-[#166534]"
      : tone === "warning"
        ? "text-[#92400E]"
        : tone === "danger"
          ? "text-[#991B1B]"
          : "text-ink";

  return (
    <div className={`px-5 py-4 ${className}`}>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p
        className={`mt-1.5 text-3xl font-semibold leading-none tracking-[-0.025em] tabular-nums ${toneClass}`}
      >
        {value}
      </p>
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
      <p className="mb-1.5 text-xs font-semibold text-ink">{label}</p>
      <div className="hairline-border flex items-center gap-2 rounded-[10px] bg-canvas px-3 py-2">
        <code className="font-mono-code min-w-0 flex-1 overflow-x-auto text-xs text-ink">
          {value}
        </code>
        <button
          type="button"
          onClick={onCopy}
          className="hairline-border inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-surface-hover active:scale-[0.98]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
    </div>
  );
}
