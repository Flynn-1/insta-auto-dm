"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Edit3,
  Instagram,
  LayoutDashboard,
  Link2,
  LogOut,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import AutomationBuilder from "./portal/AutomationBuilder";
import {
  DEFAULT_FORM_VALUES,
  ruleToFormValues,
  STARTER_TEMPLATES,
  type Account,
  type AuthUser,
  type DmJob,
  type MediaItem,
  type Rule,
  type RuleFormValues,
  type Stats,
  type WebhookLog,
} from "./portal/types";

type TabKey = "overview" | "automations" | "activity" | "setup";

const NAV_ITEMS: Array<{
  key: TabKey;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    key: "overview",
    label: "Overview",
    shortLabel: "Home",
    icon: LayoutDashboard,
  },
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
    label: "Setup",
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
  const [tab, setTab] = useState<TabKey>("overview");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [jobs, setJobs] = useState<DmJob[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookLog[]>([]);
  const [stats, setStats] = useState<Stats>({
    sentCount: 0,
    pendingCount: 0,
    awaitingFollowCount: 0,
    failedCount: 0,
    activeRules: 0,
    totalClicks: 0,
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Automations list & builder state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED">(
    "ALL"
  );
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [builderValues, setBuilderValues] =
    useState<RuleFormValues>(DEFAULT_FORM_VALUES);
  const [savingRule, setSavingRule] = useState(false);

  // Activity filter & simulator state
  const [jobFilter, setJobFilter] = useState<
    "ALL" | "SENT" | "AWAITING_FOLLOW" | "PENDING" | "FAILED"
  >("ALL");
  const [simType, setSimType] = useState<"COMMENT" | "DM" | "STORY_REPLY">(
    "COMMENT"
  );
  const [simUser, setSimUser] = useState("maya.studio");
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
      button2Title?: string | null;
      button2Url?: string | null;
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
        setStats({
          sentCount: lData.stats?.sentCount ?? 0,
          pendingCount: lData.stats?.pendingCount ?? 0,
          awaitingFollowCount: lData.stats?.awaitingFollowCount ?? 0,
          failedCount: lData.stats?.failedCount ?? 0,
          activeRules: lData.stats?.activeRules ?? 0,
          totalClicks: lData.stats?.totalClicks ?? 0,
        });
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

  const openNewBuilder = (values: RuleFormValues = DEFAULT_FORM_VALUES) => {
    setEditingRuleId(null);
    setBuilderValues(values);
    setTab("automations");
    setBuilderOpen(true);
  };

  const openEditBuilder = (rule: Rule) => {
    setEditingRuleId(rule.id);
    setBuilderValues(ruleToFormValues(rule));
    setTab("automations");
    setBuilderOpen(true);
  };

  const handleDuplicateRule = async (rule: Rule) => {
    setErrorBanner(null);
    const res = await fetch("/api/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId: rule.accountId,
        ...ruleToFormValues(rule),
        name: `${rule.name} (Copy)`,
        isActive: false,
      }),
    });
    if (res.ok) {
      showToast(`Duplicated "${rule.name}".`);
      await loadAll();
    } else {
      setErrorBanner("Failed to duplicate automation.");
    }
  };

  const handleSaveRule = async (values: RuleFormValues) => {
    setErrorBanner(null);
    if (!selectedAccountId && !editingRuleId) {
      setErrorBanner(
        "Connect an Instagram account or add a Demo Account first."
      );
      return;
    }
    setSavingRule(true);
    try {
      const selectedMedia = media.find((m) => m.id === values.mediaId);
      const payload = {
        ...values,
        mediaCaption: selectedMedia?.caption || null,
        buttonTitle: values.buttonTitle.trim() || null,
        buttonUrl: values.buttonUrl.trim() || null,
        button2Title: values.button2Title.trim() || null,
        button2Url: values.button2Url.trim() || null,
        publicReplyEnabled:
          values.triggerType === "COMMENT" && values.publicReplyEnabled,
        publicReplyText: values.publicReplyText.trim() || null,
        followPromptMessage: values.requireFollow
          ? values.followPromptMessage.trim() || null
          : null,
        followButtonLabel: values.requireFollow
          ? values.followButtonLabel.trim() || null
          : null,
        notFollowingMessage: values.requireFollow
          ? values.notFollowingMessage.trim() || null
          : null,
      };

      const res = editingRuleId
        ? await fetch(`/api/rules/${editingRuleId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/rules", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              accountId: selectedAccountId,
              ...payload,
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

      showToast(
        editingRuleId
          ? `Updated "${values.name}".`
          : `Created "${values.name}".`
      );
      setBuilderOpen(false);
      setEditingRuleId(null);
      await loadAll();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to save automation."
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
      showToast(`${rule.name} ${!rule.isActive ? "activated" : "paused"}.`);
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
      showToast("Demo account ready.");
      await loadAll();
    } else {
      setErrorBanner("Could not create demo account.");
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
          action: "TRIGGER",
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
          showToast("Follow Gate triggered — test the verify button below.");
        } else {
          setSimFollowThread(null);
          showToast(`Rule matched — DM status: ${data.status}.`);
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
                    button2Title: data.button2Title,
                    button2Url: data.button2Url,
                  },
                ],
              }
            : null
        );
        showToast(
          data.status === "SENT"
            ? "Follow verified — final DM unlocked!"
            : "Not following yet — reminder sent again."
        );
      }
      await loadAll();
    } finally {
      setSimCheckingFollow(false);
    }
  };

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rules.filter((r) => {
      if (statusFilter === "ACTIVE" && !r.isActive) return false;
      if (statusFilter === "PAUSED" && r.isActive) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.keywords.toLowerCase().includes(q) ||
        r.triggerType.toLowerCase().includes(q)
      );
    });
  }, [rules, searchQuery, statusFilter]);

  const filteredJobs = useMemo(() => {
    if (jobFilter === "ALL") return jobs;
    return jobs.filter((j) => j.status === jobFilter);
  }, [jobs, jobFilter]);

  const totalTriggers = rules.reduce((sum, r) => sum + r.triggerCount, 0);
  const ctrPercent =
    totalTriggers > 0
      ? Math.round((stats.totalClicks / totalTriggers) * 100)
      : 0;

  const cleanAppUrl = appUrl.replace(/\/$/, "");
  const webhookUrl = `${cleanAppUrl}/api/webhook`;
  const oauthCallbackUrl = `${cleanAppUrl}/api/auth/instagram/callback`;
  const cronCommand = `curl -s "${cleanAppUrl}/api/cron/process?secret=YOUR_CRON_SECRET"`;
  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const currentTabMeta = NAV_ITEMS.find((item) => item.key === tab)!;

  return (
    <div className="min-h-screen bg-canvas text-ink md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:sticky md:top-0 md:z-10 md:flex md:h-screen md:w-[248px] md:shrink-0 md:flex-col md:justify-between md:border-r md:border-black/[0.08] md:bg-surface md:p-4">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <img
              src="/logo.png"
              alt="AutoDM Studio logo"
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-ink">
                AutoDM Studio
              </p>
              <p className="truncate text-[11px] text-muted">
                Creator Automation
              </p>
            </div>
          </div>

          <nav aria-label="Primary" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    if (item.key !== "automations") setBuilderOpen(false);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition ${
                    isActive
                      ? "bg-sidebar text-ink"
                      : "text-muted hover:bg-canvas hover:text-ink"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-ink" : "text-muted"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active IG Account selector */}
          <div className="hairline-border rounded-xl bg-canvas p-3">
            <label
              htmlFor="sidebar-account"
              className="mb-1.5 block text-[11px] font-medium text-muted"
            >
              Instagram account
            </label>
            {accounts.length > 0 ? (
              <select
                id="sidebar-account"
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="hairline-border h-9 w-full rounded-lg bg-surface px-2.5 text-xs font-medium text-ink"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    @{acc.username}
                    {acc.igUserId.startsWith("demo_") ? " (Demo)" : ""}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-muted">No account connected.</p>
            )}
            <a
              href="/api/auth/instagram"
              className="mt-2 inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-black/[0.09] bg-surface px-2.5 text-xs font-semibold text-ink transition hover:bg-sidebar"
            >
              <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
              Connect account
            </a>
          </div>
        </div>

        {/* User profile */}
        <div className="border-t border-black/[0.08] pt-3">
          <div className="min-w-0 px-1">
            <p className="truncate text-sm font-semibold text-ink">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-2.5 inline-flex min-h-[38px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-black/[0.09] bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-canvas disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col pb-[76px] md:pb-0">
        <header className="sticky top-0 z-10 flex h-[56px] items-center justify-between gap-3 border-b border-black/[0.08] bg-canvas/95 px-4 backdrop-blur md:h-[64px] md:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.png"
              alt="AutoDM Studio logo"
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 object-contain md:hidden"
            />
            <h1 className="heading-balance truncate text-lg font-semibold leading-none tracking-[-0.025em] text-ink md:text-xl">
              {tab === "automations" && builderOpen
                ? editingRuleId
                  ? "Edit automation"
                  : "New automation"
                : currentTabMeta.label}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              aria-label="Refresh data"
              className="hairline-border inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-lg bg-surface px-2.5 text-xs font-semibold text-ink transition hover:bg-sidebar"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => openNewBuilder()}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#111827] px-3.5 text-xs font-semibold text-white transition hover:bg-[#1F2937] active:scale-[0.97]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New automation
            </button>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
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
                className="shrink-0 whitespace-nowrap text-xs font-semibold hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-8">
              <section
                aria-label="Key metrics"
                className="hairline-border card-elevation grid grid-cols-2 overflow-hidden rounded-2xl bg-surface lg:grid-cols-4"
              >
                <MetricCell
                  label="DMs sent"
                  value={stats.sentCount}
                  hint="Total delivered replies"
                  tone="positive"
                  className="border-b border-r border-black/[0.08] lg:border-b-0"
                />
                <MetricCell
                  label="Active rules"
                  value={stats.activeRules}
                  hint={`${rules.length} total configured`}
                  className="border-b border-black/[0.08] lg:border-b-0 lg:border-r"
                />
                <MetricCell
                  label="Awaiting follow"
                  value={stats.awaitingFollowCount}
                  hint="In Follow Gate queue"
                  tone="accent"
                  className="border-r border-black/[0.08]"
                />
                <MetricCell
                  label="Link clicks"
                  value={stats.totalClicks}
                  hint={`${ctrPercent}% CTR across triggers`}
                />
              </section>

              {/* Starter templates */}
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-ink">
                      Quick-start templates
                    </h2>
                    <p className="text-sm text-muted">
                      Launch a proven Instagram flow in one click.
                    </p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {STARTER_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => openNewBuilder(tpl.values)}
                      className="hairline-border card-elevation group flex flex-col justify-between rounded-2xl bg-surface p-5 text-left transition hover:border-black/20 hover:bg-surface active:scale-[0.99]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                            {tpl.tag}
                          </span>
                          <ArrowRight
                            className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                            aria-hidden="true"
                          />
                        </div>
                        <h3 className="mt-3 text-sm font-semibold text-ink">
                          {tpl.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {tpl.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Recent activity snapshot */}
              <section className="hairline-border card-elevation overflow-hidden rounded-2xl bg-surface">
                <div className="flex items-center justify-between border-b border-black/[0.08] px-5 py-4">
                  <h2 className="text-sm font-semibold text-ink">
                    Recent activity
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab("activity")}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    View all
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                {jobs.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-muted">
                    No activity yet. Test a rule in the simulator.
                  </p>
                ) : (
                  <ul className="divide-y divide-black/[0.06]">
                    {jobs.slice(0, 5).map((j) => (
                      <li
                        key={j.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-ink">
                            @{j.recipientUsername || j.recipientId}
                          </span>
                          <span className="mx-2 text-muted">·</span>
                          <span className="text-muted">
                            {j.rule?.name || j.triggerType}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusPill status={j.status} />
                          <span className="font-mono text-xs tabular-nums text-muted">
                            {new Date(j.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: AUTOMATIONS (List ↔ Dedicated Builder) */}
          {tab === "automations" &&
            (builderOpen ? (
              <AutomationBuilder
                initialValues={builderValues}
                editingRuleId={editingRuleId}
                media={media}
                selectedAccount={selectedAccount}
                saving={savingRule}
                onSave={handleSaveRule}
                onCancel={() => {
                  setBuilderOpen(false);
                  setEditingRuleId(null);
                }}
              />
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative min-w-0 flex-1 sm:max-w-sm">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      aria-label="Search automations"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name or keyword..."
                      className="hairline-border h-11 w-full rounded-[10px] bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-stone-400"
                    />
                  </div>
                  <div className="inline-flex rounded-xl bg-sidebar p-1">
                    {(["ALL", "ACTIVE", "PAUSED"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setStatusFilter(f)}
                        className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition ${
                          statusFilter === f
                            ? "bg-surface text-ink shadow-sm"
                            : "text-muted hover:text-ink"
                        }`}
                      >
                        {f === "ALL"
                          ? "All"
                          : f === "ACTIVE"
                            ? "Active"
                            : "Paused"}
                      </button>
                    ))}
                  </div>
                </div>

                <section className="hairline-border card-elevation overflow-hidden rounded-2xl bg-surface">
                  {filteredRules.length === 0 ? (
                    <div className="px-6 py-12 text-center">
                      <p className="text-sm font-medium text-ink">
                        No automations match your filter.
                      </p>
                      <button
                        type="button"
                        onClick={() => openNewBuilder()}
                        className="mt-4 inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#111827] px-4 text-xs font-semibold text-white hover:bg-[#1F2937]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Create automation
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-black/[0.07]">
                      {filteredRules.map((r) => (
                        <li
                          key={r.id}
                          className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-canvas/40"
                        >
                          <div className="min-w-0 flex-1">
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
                              Keywords:{" "}
                              <span className="text-ink">
                                {r.matchMode === "ANY"
                                  ? "Any text"
                                  : r.keywords || "—"}
                              </span>
                              {" · "}
                              <span className="font-mono tabular-nums text-ink">
                                {r.triggerCount}
                              </span>{" "}
                              triggers
                              {" · "}
                              <span className="font-mono tabular-nums text-ink">
                                {r.clicks ?? 0}
                              </span>{" "}
                              clicks
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleRule(r)}
                              className={`min-h-[34px] whitespace-nowrap rounded-full px-3 text-xs font-semibold transition ${
                                r.isActive
                                  ? "bg-[#DCFCE7] text-[#166534]"
                                  : "bg-sidebar text-muted hover:text-ink"
                              }`}
                            >
                              {r.isActive ? "Active" : "Paused"}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditBuilder(r)}
                              aria-label={`Edit ${r.name}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-sidebar hover:text-ink"
                            >
                              <Edit3 className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateRule(r)}
                              aria-label={`Duplicate ${r.name}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-sidebar hover:text-ink"
                            >
                              <Copy className="h-4 w-4" aria-hidden="true" />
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
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            ))}

          {/* TAB 3: ACTIVITY & SIMULATOR */}
          {tab === "activity" && (
            <div className="space-y-6">
              <form
                onSubmit={handleSimulate}
                className="hairline-border card-elevation rounded-2xl bg-surface p-5 sm:p-6"
              >
                <div className="mb-4 flex items-center gap-2">
                  <Play className="h-4 w-4 text-ink" aria-hidden="true" />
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
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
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
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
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
                      className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
                    />
                  </div>
                  <div className="flex items-end md:col-span-2">
                    <button
                      type="submit"
                      disabled={simRunning || !selectedAccountId}
                      className="inline-flex h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] bg-[#111827] px-4 text-sm font-semibold text-white transition hover:bg-[#1F2937] active:scale-[0.97] disabled:opacity-50"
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
                        Toggle whether @{simUser} follows you, then tap confirm
                        to test the loop.
                      </p>
                    </div>
                    <label className="hairline-border inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg bg-canvas px-3 text-xs font-semibold text-ink">
                      <input
                        type="checkbox"
                        checked={simIsFollowing}
                        onChange={(e) => setSimIsFollowing(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#166534]"
                      />
                      User follows @
                      {selectedAccount?.username || "your_account"}:{" "}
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
                          {(msg.buttonTitle || msg.button2Title) && (
                            <div className="mt-2.5 space-y-1.5">
                              {msg.buttonTitle && (
                                <div className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-sidebar px-3 text-xs font-semibold text-[#1D4ED8]">
                                  <Link2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>{msg.buttonTitle}</span>
                                </div>
                              )}
                              {msg.button2Title && (
                                <div className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-sidebar px-3 text-xs font-semibold text-[#1D4ED8]">
                                  <Link2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>{msg.button2Title}</span>
                                </div>
                              )}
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
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] px-5 py-4">
                  <h3 className="text-sm font-semibold text-ink">
                    DM jobs log
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        "ALL",
                        "SENT",
                        "AWAITING_FOLLOW",
                        "PENDING",
                        "FAILED",
                      ] as const
                    ).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setJobFilter(f)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          jobFilter === f
                            ? "bg-[#111827] text-white"
                            : "bg-sidebar text-muted hover:text-ink"
                        }`}
                      >
                        {f === "ALL"
                          ? "All"
                          : f === "AWAITING_FOLLOW"
                            ? "Awaiting follow"
                            : f}
                      </button>
                    ))}
                  </div>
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
                      {filteredJobs.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-5 py-8 text-center text-sm text-muted"
                          >
                            No matching DM jobs.
                          </td>
                        </tr>
                      ) : (
                        filteredJobs.map((j) => (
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
                              <StatusPill status={j.status} />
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

          {/* TAB 4: SETUP & DIAGNOSTICS */}
          {tab === "setup" && (
            <div className="space-y-6">
              {/* Connected Accounts Health */}
              <section className="hairline-border card-elevation rounded-2xl bg-surface p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      Connected accounts
                    </h2>
                    <p className="text-sm text-muted">
                      Monitor OAuth token expiry and rate-limit safety (750
                      DMs/hr per account).
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCreateDemoAccount}
                      className="hairline-border inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-canvas px-3 text-xs font-semibold text-ink hover:bg-sidebar"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Add demo
                    </button>
                    <a
                      href="/api/auth/instagram"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#111827] px-3 text-xs font-semibold text-white hover:bg-[#1F2937]"
                    >
                      <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                      Connect Instagram
                    </a>
                  </div>
                </div>
                {accounts.length === 0 ? (
                  <p className="text-sm text-muted">
                    No accounts connected yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-black/[0.07]">
                    {accounts.map((acc) => {
                      const daysLeft = Math.max(
                        0,
                        Math.round(
                          (new Date(acc.tokenExpiresAt).getTime() -
                            Date.now()) /
                            86400000
                        )
                      );
                      return (
                        <li
                          key={acc.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-ink">
                              @{acc.username}
                              {acc.igUserId.startsWith("demo_")
                                ? " (Demo)"
                                : ""}
                            </p>
                            <p className="text-xs text-muted">
                              {acc._count?.rules ?? 0} rules ·{" "}
                              {acc._count?.dmJobs ?? 0} DM jobs
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                              daysLeft > 14
                                ? "bg-[#DCFCE7] text-[#166534]"
                                : "bg-[#FEF3C7] text-[#92400E]"
                            }`}
                          >
                            Token expires in {daysLeft}d
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* ManyChat Migration Callout */}
              <div className="flex items-start gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-5 text-sm text-[#92400E]">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">
                    Migrating from ManyChat or another DM tool?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed">
                    Disconnect the old tool in Meta Business Suite and hand
                    conversation control to your Meta App. Otherwise Follow Gate
                    button taps fail with &ldquo;not the thread owner&rdquo;.
                  </p>
                </div>
              </div>

              {/* Endpoints & Hostinger Cron */}
              <section className="hairline-border card-elevation space-y-5 rounded-2xl bg-surface p-5 sm:p-6">
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    Meta Developer App &amp; Hostinger endpoints
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Subscribe to <code className="font-mono-code">comments</code>
                    , <code className="font-mono-code">live_comments</code>,{" "}
                    <code className="font-mono-code">messages</code>, and{" "}
                    <code className="font-mono-code">messaging_postbacks</code>{" "}
                    in Meta Webhooks.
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
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Mobile navigation"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-black/[0.08] bg-surface/95 backdrop-blur md:hidden"
      >
        <div className="grid h-[58px] grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  if (item.key !== "automations") setBuilderOpen(false);
                }}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                  isActive ? "text-[#111827]" : "text-muted"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#111827] px-4 py-2.5 text-xs font-semibold text-white shadow-lg md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const styles =
    status === "SENT"
      ? "bg-[#DCFCE7] text-[#166534]"
      : status === "AWAITING_FOLLOW"
        ? "bg-[#EFF6FF] text-[#1D4ED8]"
        : status === "PENDING"
          ? "bg-[#FEF3C7] text-[#92400E]"
          : "bg-[#FEE2E2] text-[#991B1B]";

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles}`}
    >
      {status === "AWAITING_FOLLOW" ? "Awaiting follow" : status}
    </span>
  );
}

function MetricCell({
  label,
  value,
  hint,
  tone,
  className = "",
}: {
  label: string;
  value: number;
  hint: string;
  tone?: "positive" | "accent";
  className?: string;
}) {
  const color =
    tone === "positive"
      ? "text-[#166534]"
      : tone === "accent"
        ? "text-[#1D4ED8]"
        : "text-ink";

  return (
    <div className={`px-5 py-4 ${className}`}>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p
        className={`mt-1.5 text-3xl font-semibold leading-none tracking-[-0.025em] tabular-nums ${color}`}
      >
        {value}
      </p>
      <p className="mt-1.5 text-[11px] text-muted">{hint}</p>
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
          className="hairline-border inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-sidebar"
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
