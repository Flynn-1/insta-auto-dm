"use client";

import React, { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Facebook,
  Instagram,
  KeyRound,
  LayoutTemplate,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  RefreshCw,
  ScrollText,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Webhook,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import JellyTabs from "@/components/ui/JellyTabs";
import AiAgentSettingsPanel from "./AiAgentSettingsPanel";
import SmtpSettingsPanel from "./SmtpSettingsPanel";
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
  | "facebook"
  | "ai"
  | "smtp"
  | "alerts"
  | "tags"
  | "api"
  | "templates";

const SETTINGS_GROUPS: Array<{
  heading: string;
  items: Array<{
    id: SettingsTab;
    label: string;
    isInstagram?: boolean;
    isFacebook?: boolean;
  }>;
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
    items: [
      { id: "instagram", label: "Instagram", isInstagram: true },
      { id: "facebook", label: "Facebook", isFacebook: true },
    ],
  },
  {
    heading: "Automation",
    items: [
      { id: "ai", label: "AI Agent (BYOK)" },
      { id: "smtp", label: "Email (SMTP)" },
      { id: "alerts", label: "Alerts & Health" },
      { id: "tags", label: "Tags" },
      { id: "api", label: "API & Webhooks" },
      { id: "templates", label: "Installed Templates" },
    ],
  },
];

interface PendingFbPage {
  pageId: string;
  name: string;
  username: string;
  pictureUrl: string | null;
  alreadyConnected: boolean;
}

interface SetupCurrentUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isDemo: boolean;
}

export default function SetupView({
  operatorAppUrl = null,
  currentUser = null,
}: {
  operatorAppUrl?: string | null;
  currentUser?: SetupCurrentUser | null;
}) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [mobileView, setMobileView] = useState<"menu" | "detail">("menu");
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
  const [pendingDisconnect, setPendingDisconnect] = useState<IgAccount | null>(null);
  const [pendingFbPages, setPendingFbPages] = useState<PendingFbPage[]>([]);
  const [selectedFbPageIds, setSelectedFbPageIds] = useState<string[]>([]);
  const [fbPickerBusy, setFbPickerBusy] = useState(false);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Wired local display preferences
  const [showTemplateModal, setShowTemplateModal] = useState(true);
  const [showTemplateHints, setShowTemplateHints] = useState(true);
  const [defaultMode, setDefaultMode] = useState<"quick" | "flow">("quick");
  const [timeZone, setTimeZone] = useState("UTC");

  // Phase E: Alerts & Account Health settings
  const [alertAccountId, setAlertAccountId] = useState("");
  const [alertEnabled, setAlertEnabled] = useState(false);
  const [alertEmailEnabled, setAlertEmailEnabled] = useState(false);
  const [alertEmail, setAlertEmail] = useState("");
  const [alertWebhookUrl, setAlertWebhookUrl] = useState("");
  const [alertLoading, setAlertLoading] = useState(false);
  const [alertSaving, setAlertSaving] = useState(false);
  const [alertLastTokenAt, setAlertLastTokenAt] = useState<string | null>(null);
  const [alertLastFailureAt, setAlertLastFailureAt] = useState<string | null>(null);

  const cleanOperatorUrl = operatorAppUrl
    ? operatorAppUrl.replace(/\/$/, "")
    : null;
  const oauthCallbackUrl = cleanOperatorUrl
    ? `${cleanOperatorUrl}/api/auth/instagram/callback`
    : null;
  const fbOauthCallbackUrl = cleanOperatorUrl
    ? `${cleanOperatorUrl}/api/auth/facebook/callback`
    : null;
  const webhookUrl = cleanOperatorUrl ? `${cleanOperatorUrl}/api/webhook` : null;
  const cronCommand = cleanOperatorUrl
    ? `curl -s -H "Authorization: Bearer YOUR_CRON_SECRET" "${cleanOperatorUrl}/api/cron/process"`
    : null;
  const [shortenerHost, setShortenerHost] = useState(() =>
    cleanOperatorUrl ? cleanOperatorUrl.replace(/^https?:\/\//, "") : ""
  );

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
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      const fbSelect = params.get("fb_select") === "1";
      const connectedParam = params.get("connected");
      const errorParam = params.get("error");
      const hasOauthStatus =
        fbSelect || Boolean(connectedParam) || Boolean(errorParam);
      if (hasOauthStatus) {
        if (tabParam === "facebook" || fbSelect || connectedParam === "facebook") {
          setActiveTab("facebook");
        } else {
          setActiveTab("instagram");
        }
        setMobileView("detail");
        if (errorParam) {
          setMessage({ type: "err", text: errorParam });
        } else if (connectedParam) {
          setMessage({
            type: "ok",
            text:
              connectedParam === "facebook"
                ? "Facebook Page connected successfully."
                : `Connected @${connectedParam}.`,
          });
        }
      } else if (
        tabParam === "general" ||
        tabParam === "ai" ||
        tabParam === "smtp" ||
        tabParam === "alerts" ||
        tabParam === "instagram" ||
        tabParam === "facebook" ||
        tabParam === "api" ||
        tabParam === "logs" ||
        tabParam === "tags" ||
        tabParam === "display" ||
        tabParam === "templates"
      ) {
        setActiveTab(tabParam);
        setMobileView("detail");
      }
      setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
      if (!cleanOperatorUrl && window.location?.host) {
        setShortenerHost(window.location.host);
      }
      const savedModal = localStorage.getItem("u_4c7b");
      const savedHints = localStorage.getItem("u_2e6d");
      const savedMode = localStorage.getItem("u_9a1f");
      if (savedModal !== null) setShowTemplateModal(savedModal === "true");
      if (savedHints !== null) setShowTemplateHints(savedHints === "true");
      if (savedMode === "flow" || savedMode === "quick") {
        setDefaultMode(savedMode);
      }
    } catch {
      // ignore storage errors
    }

    fetch("/api/auth/facebook/pages")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.pages) && data.pages.length > 0) {
          const pages: PendingFbPage[] = data.pages;
          setPendingFbPages(pages);
          const unconnected = pages
            .filter((p) => !p.alreadyConnected)
            .map((p) => p.pageId);
          setSelectedFbPageIds(
            unconnected.length > 0 ? unconnected : pages.map((p) => p.pageId)
          );
          setActiveTab("facebook");
          setMobileView("detail");
        }
      })
      .catch(() => undefined);
  }, [cleanOperatorUrl, loadAll]);

  useEffect(() => {
    if (!alertAccountId && accounts.length > 0) {
      setAlertAccountId(accounts[0].id);
    }
  }, [accounts, alertAccountId]);

  const didMountTabSync = React.useRef(false);
  useEffect(() => {
    if (!didMountTabSync.current) {
      didMountTabSync.current = true;
      return;
    }
    try {
      const url = new URL(window.location.href);
      if (mobileView === "menu" && window.innerWidth < 1024) {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", activeTab);
      }
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    } catch {
      // Ignore history API errors in restricted environments
    }
  }, [activeTab, mobileView]);

  useEffect(() => {
    if (activeTab !== "alerts" || !alertAccountId) return;
    let cancelled = false;
    setAlertLoading(true);
    fetch(`/api/canned-replies?accountId=${encodeURIComponent(alertAccountId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.healthAlerts) return;
        const h = data.healthAlerts;
        setAlertEnabled(Boolean(h.enabled));
        setAlertEmailEnabled(Boolean(h.emailEnabled));
        setAlertEmail(typeof h.alertEmail === "string" ? h.alertEmail : "");
        setAlertWebhookUrl(typeof h.webhookUrl === "string" ? h.webhookUrl : "");
        setAlertLastTokenAt(
          typeof h.lastTokenAlertAt === "string" ? h.lastTokenAlertAt : null
        );
        setAlertLastFailureAt(
          typeof h.lastFailureAlertAt === "string" ? h.lastFailureAlertAt : null
        );
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setAlertLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, alertAccountId]);

  const handleSaveHealthAlerts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertAccountId || alertSaving) return;
    setAlertSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/canned-replies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: alertAccountId,
          healthAlerts: {
            enabled: alertEnabled,
            emailEnabled: alertEmailEnabled,
            alertEmail: alertEmail.trim(),
            webhookUrl: alertWebhookUrl.trim(),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({
          type: "err",
          text:
            typeof data?.error === "string"
              ? data.error
              : "Failed to save alert settings.",
        });
        return;
      }
      setMessage({
        type: "ok",
        text: "Saved Alerts & Account Health settings.",
      });
    } catch {
      setMessage({
        type: "err",
        text: "Network error while saving alert settings.",
      });
    } finally {
      setAlertSaving(false);
    }
  };

  const clearFbSelectParam = useCallback(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has("fb_select")) {
        params.delete("fb_select");
        if (!params.has("tab")) params.set("tab", "instagram");
        const qs = params.toString();
        router.replace(qs ? `/dashboard/setup?${qs}` : "/dashboard/setup", {
          scroll: false,
        });
      }
    } catch {
      // ignore URL errors
    }
  }, [router]);

  const toggleFbPageSelection = (pageId: string) => {
    setSelectedFbPageIds((prev) =>
      prev.includes(pageId)
        ? prev.filter((id) => id !== pageId)
        : [...prev, pageId]
    );
  };

  const handleConnectFbPages = async (selectAll: boolean) => {
    if (!selectAll && selectedFbPageIds.length === 0) return;
    setFbPickerBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/facebook/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          selectAll ? { selectAll: true } : { pageIds: selectedFbPageIds }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({
          type: "err",
          text: data.error || "Failed to connect Facebook Pages.",
        });
        return;
      }
      const connectedCount = Array.isArray(data.connected)
        ? data.connected.length
        : typeof data.connected === "number"
          ? data.connected
          : selectAll
            ? pendingFbPages.length
            : selectedFbPageIds.length;
      const skippedCount = Array.isArray(data.skipped)
        ? data.skipped.length
        : typeof data.skipped === "number"
          ? data.skipped
          : 0;
      setPendingFbPages([]);
      setSelectedFbPageIds([]);
      clearFbSelectParam();
      await loadAll(true);
      const skippedNote =
        skippedCount > 0
          ? ` (${skippedCount} skipped — already linked elsewhere or unavailable.)`
          : "";
      setMessage({
        type: "ok",
        text: `Connected ${connectedCount} Facebook Page${connectedCount === 1 ? "" : "s"}.${skippedNote}`,
      });
    } finally {
      setFbPickerBusy(false);
    }
  };

  const handleCancelFbPicker = async () => {
    setFbPickerBusy(true);
    try {
      await fetch("/api/auth/facebook/pages", { method: "DELETE" }).catch(
        () => undefined
      );
      setPendingFbPages([]);
      setSelectedFbPageIds([]);
      clearFbSelectParam();
    } finally {
      setFbPickerBusy(false);
    }
  };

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

  const handleRemoveAccount = (acc: IgAccount) => {
    setPendingDisconnect(acc);
  };

  useEffect(() => {
    if (!pendingDisconnect) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && busyId !== pendingDisconnect.id) {
        setPendingDisconnect(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingDisconnect, busyId]);

  const confirmRemoveAccount = async () => {
    if (!pendingDisconnect) return;
    const acc = pendingDisconnect;
    const label =
      acc.platform === "FACEBOOK"
        ? acc.name || acc.username
        : `@${acc.username}`;
    setBusyId(acc.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/accounts/${acc.id}`, { method: "DELETE" });
      if (res.ok) {
        setPendingDisconnect(null);
        setMessage({ type: "ok", text: `Disconnected ${label}.` });
        await loadAll(true);
      } else {
        const data = await res.json().catch(() => ({}));
        setPendingDisconnect(null);
        setMessage({
          type: "err",
          text: data.error || `Could not disconnect ${label}.`,
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  const instagramAccounts = useMemo(
    () => accounts.filter((a) => a.platform !== "FACEBOOK"),
    [accounts]
  );

  const facebookAccounts = useMemo(
    () => accounts.filter((a) => a.platform === "FACEBOOK"),
    [accounts]
  );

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

  const outboundWebhookRules = useMemo(
    () => rules.filter((r) => Boolean(r.outboundWebhookUrl)),
    [rules]
  );

  const allSettingsOptions = useMemo(
    () =>
      SETTINGS_GROUPS.flatMap((group) =>
        group.items.map((item) => ({ value: item.id, label: item.label }))
      ),
    []
  );

  const getMobileSectionMeta = (id: SettingsTab) => {
    switch (id) {
      case "general":
        return {
          icon: SlidersHorizontal,
          subtitle: `${timeZone} · ${defaultMode === "quick" ? "Quick" : "Flow"}`,
        };
      case "logs":
        return {
          icon: ScrollText,
          subtitle: `${logs.length} ${logs.length === 1 ? "event" : "events"}`,
        };
      case "display":
        return {
          icon: Monitor,
          subtitle: "Templates & canvas notes",
        };
      case "instagram":
        return {
          icon: Instagram,
          subtitle: `${instagramAccounts.length} connected`,
        };
      case "facebook":
        return {
          icon: Facebook,
          subtitle: `${facebookAccounts.length} connected`,
        };
      case "ai":
        return {
          icon: Sparkles,
          subtitle: "Bring your own AI key",
        };
      case "smtp":
        return {
          icon: Mail,
          subtitle: "BYOK SMTP",
        };
      case "alerts":
        return {
          icon: Bell,
          subtitle: `${accounts.length} monitored`,
        };
      case "tags":
        return {
          icon: Tag,
          subtitle: `${tagCounts.length} ${tagCounts.length === 1 ? "tag" : "tags"}`,
        };
      case "api":
        return {
          icon: Webhook,
          subtitle: `${outboundWebhookRules.length} active`,
        };
      case "templates":
        return {
          icon: LayoutTemplate,
          subtitle: `${rules.length} installed`,
        };
    }
  };

  return (
    <div className="min-h-screen w-full flex-1 bg-transparent px-4 pt-5 pb-8 text-[var(--lg-text-primary)] sm:px-5 md:px-6 md:pt-6 lg:px-7 lg:pb-6">
      {/* Top bold Settings heading spanning cleanly above sidebar + content */}
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight">
        Settings
      </h1>

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
        {/* Mobile/tablet native grouped Settings menu */}
        {mobileView === "menu" && (
          <nav aria-label="Settings menu" className="space-y-5 lg:hidden">
            <div className="lg-clear-glass flex items-center justify-between gap-3 rounded-full py-2 pl-2.5 pr-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandLogo size={32} priority className="rounded-full" />
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold leading-tight text-[var(--lg-text-primary)]">
                    cylrcDM
                  </p>
                  {currentUser?.email && (
                    <p className="truncate font-mono text-[11px] text-[var(--lg-text-muted)]">
                      {currentUser.email}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  try {
                    await fetch("/api/auth/logout", { method: "POST" });
                    invalidateCachedJson();
                    router.push("/login");
                    router.refresh();
                  } finally {
                    setSigningOut(false);
                  }
                }}
                aria-label="Sign out"
                className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 disabled:opacity-60"
              >
                {signingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{signingOut ? "Signing out..." : "Sign out"}</span>
              </button>
            </div>

            {SETTINGS_GROUPS.map((group) => (
              <div key={group.heading} className="space-y-2">
                <p className="px-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                  {group.heading}
                </p>
                <div className="lg-squircle-inner lg-surface-card divide-y divide-[var(--lg-glass-border)] overflow-hidden">
                  {group.items.map((item) => {
                    const { icon: Icon, subtitle } = getMobileSectionMeta(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          startTransition(() => {
                            setActiveTab(item.id);
                            setMobileView("detail");
                          });
                          window.scrollTo({ top: 0, behavior: "instant" });
                        }}
                        className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition active:bg-[var(--lg-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--lg-text-primary)]"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          {item.isInstagram ? (
                            <span
                              aria-hidden="true"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white"
                            >
                              <Instagram className="h-4 w-4" />
                            </span>
                          ) : item.isFacebook ? (
                            <span
                              aria-hidden="true"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1877F2] text-white"
                            >
                              <Facebook className="h-4 w-4" />
                            </span>
                          ) : (
                            <span
                              aria-hidden="true"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-[var(--lg-text-primary)]">
                              {item.label}
                            </span>
                            <span className="block truncate text-xs text-[var(--lg-text-muted)]">
                              {subtitle}
                            </span>
                          </span>
                        </span>
                        <ChevronRight
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-[var(--lg-text-muted)]"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        )}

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
                      {item.isFacebook && (
                        <span
                          aria-hidden="true"
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1877F2] text-white"
                        >
                          <Facebook className="h-2.5 w-2.5" />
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
        <div
          className={`min-w-0 flex-1 space-y-5 ${
            mobileView === "menu" ? "hidden lg:block" : "block"
          }`}
        >
          {/* Mobile/tablet detail top bar */}
          <div className="flex min-w-0 items-center justify-between gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView("menu")}
              className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Settings</span>
            </button>
            <JellySelect
              ariaLabel="Switch settings section"
              value={activeTab}
              onChange={(v) =>
                startTransition(() => setActiveTab(v as SettingsTab))
              }
              options={allSettingsOptions}
              className="min-w-0 max-w-[200px] flex-1"
              triggerClassName="h-11 px-3 text-xs"
            />
          </div>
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

          {pendingFbPages.length > 0 && (
            <section
              aria-label="Select Facebook Pages to connect"
              className="lg-squircle-inner lg-surface-card space-y-4 border-2 border-[#1D4ED8]/35 p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#1D4ED8]">
                      FB
                    </span>
                    <h2 className="text-base font-bold text-[var(--lg-text-primary)]">
                      Select Facebook Pages to Connect
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
                    Connect all Pages at once or check only the specific Pages
                    you want to automate.
                  </p>
                </div>
                <span className="rounded-full bg-[var(--lg-surface-2)] px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-[var(--lg-text-secondary)]">
                  {selectedFbPageIds.length}/{pendingFbPages.length} selected
                </span>
              </div>

              <ul className="divide-y divide-[var(--lg-glass-border)] rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/60">
                {pendingFbPages.map((page) => {
                  const checked = selectedFbPageIds.includes(page.pageId);
                  const checkboxId = `fb-page-${page.pageId}`;
                  return (
                    <li key={page.pageId}>
                      <label
                        htmlFor={checkboxId}
                        className="flex min-h-[56px] cursor-pointer items-center gap-3 px-4 py-2.5 transition hover:bg-[var(--lg-surface)]/70"
                      >
                        <input
                          id={checkboxId}
                          type="checkbox"
                          checked={checked}
                          disabled={fbPickerBusy}
                          onChange={() => toggleFbPageSelection(page.pageId)}
                          style={{ accentColor: "#1D4ED8" }}
                          className="h-4 w-4 shrink-0 rounded"
                        />
                        {page.pictureUrl ? (
                          <img
                            src={page.pictureUrl}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-9 w-9 shrink-0 rounded-full border border-[var(--lg-glass-border)] object-cover"
                          />
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[#EFF6FF] text-xs font-bold uppercase text-[#1D4ED8]">
                            {(page.name || page.username || "FB").slice(0, 2)}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                            <span className="truncate text-sm font-semibold text-[var(--lg-text-primary)]">
                              {page.name}
                            </span>
                            {page.alreadyConnected && (
                              <span
                                className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
                                style={{
                                  backgroundColor: "var(--lg-positive-bg)",
                                  color: "var(--lg-positive-text)",
                                }}
                              >
                                Already connected
                              </span>
                            )}
                          </div>
                          <p className="truncate font-mono text-[11px] text-[var(--lg-text-muted)]">
                            @{page.username} · ID: {page.pageId}
                          </p>
                        </div>
                      </label>
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={fbPickerBusy}
                  onClick={() => handleConnectFbPages(true)}
                  className="lg-prominent inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold disabled:opacity-50"
                >
                  {fbPickerBusy && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  )}
                  Connect All Pages
                </button>
                <button
                  type="button"
                  disabled={fbPickerBusy || selectedFbPageIds.length === 0}
                  onClick={() => handleConnectFbPages(false)}
                  className="lg-jelly-btn inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 disabled:opacity-45"
                >
                  Connect Selected ({selectedFbPageIds.length})
                </button>
                <button
                  type="button"
                  disabled={fbPickerBusy}
                  onClick={handleCancelFbPicker}
                  className="lg-jelly-btn inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-xs font-semibold text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] disabled:opacity-45"
                >
                  Cancel
                </button>
              </div>
            </section>
          )}

          {/* GENERAL (Account Info + Dual-mode glossy 3-column horizontal rows card) */}
          {activeTab === "general" && (
            <div className="space-y-5">
              {currentUser && (
                <section
                  aria-label="Account information"
                  className="lg-squircle-inner lg-surface-card overflow-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--lg-glass-border)] px-5 py-4 sm:px-6">
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] font-display text-sm font-bold uppercase text-[var(--lg-text-primary)]"
                      >
                        {(currentUser.name || currentUser.email).slice(0, 2)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-sm font-bold text-[var(--lg-text-primary)]">
                            {currentUser.name}
                          </h2>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              currentUser.isDemo
                                ? "bg-[#FEF3C7] text-[#92400E]"
                                : currentUser.role === "SUPER_ADMIN"
                                  ? "bg-[#EFF6FF] text-[#1D4ED8]"
                                  : "bg-[var(--lg-positive-bg)] text-[var(--lg-positive-text)]"
                            }`}
                          >
                            {currentUser.isDemo
                              ? "Demo"
                              : currentUser.role === "SUPER_ADMIN"
                                ? "Admin"
                                : "Member"}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate font-mono text-xs text-[var(--lg-text-muted)]">
                          {currentUser.email}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={async () => {
                        setSigningOut(true);
                        try {
                          await fetch("/api/auth/logout", { method: "POST" });
                          invalidateCachedJson();
                          router.push("/login");
                          router.refresh();
                        } finally {
                          setSigningOut(false);
                        }
                      }}
                      className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 disabled:opacity-50"
                    >
                      {signingOut ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {signingOut ? "Signing out..." : "Sign out"}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 divide-y divide-[var(--lg-glass-border)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                    <div className="px-5 py-3.5">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                        Instagram
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[var(--lg-text-primary)]">
                        {instagramAccounts.length} linked
                      </p>
                    </div>
                    <div className="px-5 py-3.5">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                        Facebook
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[var(--lg-text-primary)]">
                        {facebookAccounts.length} linked
                      </p>
                    </div>
                    <div className="px-5 py-3.5">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                        Automations
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[var(--lg-text-primary)]">
                        {rules.length} total
                      </p>
                    </div>
                    <div className="px-5 py-3.5">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                        Workspace
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-[var(--lg-text-primary)]">
                        {currentUser.isDemo ? "Sandbox" : "Live"}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              <SettingsCard>
              <SettingsRow
                label="Card URL Shortener"
                control={
                  <div className="flex h-10 w-full min-w-0 items-center justify-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs text-[var(--lg-text-primary)]">
                    <span className="truncate">
                      {shortenerHost ? `${shortenerHost}/r/...` : "/r/..."}
                    </span>
                  </div>
                }
                help="If link shortening is disabled, we won't be able to provide Click-Through Rate (CTR) data for your DM buttons."
              />

              <SettingsRow
                label="Account Time Zone"
                control={
                  <div className="flex h-10 w-full min-w-0 items-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)]">
                    <span className="truncate">{timeZone}</span>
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
                      localStorage.setItem("u_9a1f", m);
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
                    label="Password"
                    control={
                      <button
                        type="button"
                        disabled={!currentUser || currentUser.isDemo}
                        onClick={() => {
                          setPwOpen((prev) => !prev);
                          setPwFeedback(null);
                        }}
                        className="lg-jelly-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                      >
                        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                        {pwOpen ? "Close" : "Change Password"}
                      </button>
                    }
                    help={
                      currentUser?.isDemo
                        ? "Password changes are disabled for the shared Demo sandbox account."
                        : "Update your account password anytime (minimum 8 characters)."
                    }
                  />

                  {pwOpen && currentUser && !currentUser.isDemo && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setPwFeedback(null);
                        if (newPassword.length < 8) {
                          setPwFeedback({
                            type: "err",
                            text: "New password must be at least 8 characters.",
                          });
                          return;
                        }
                        if (newPassword !== confirmPassword) {
                          setPwFeedback({
                            type: "err",
                            text: "New passwords do not match.",
                          });
                          return;
                        }
                        setPwSaving(true);
                        try {
                          const res = await fetch("/api/auth/change-password", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              currentPassword,
                              newPassword,
                            }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok) {
                            setPwFeedback({
                              type: "err",
                              text: data.error || "Could not update password.",
                            });
                            return;
                          }
                          setCurrentPassword("");
                          setNewPassword("");
                          setConfirmPassword("");
                          setPwFeedback({
                            type: "ok",
                            text: data.message || "Password updated successfully.",
                          });
                        } catch {
                          setPwFeedback({
                            type: "err",
                            text: "Network error while updating password.",
                          });
                        } finally {
                          setPwSaving(false);
                        }
                      }}
                      className="space-y-3 border-t border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/45 px-5 py-4 sm:px-6"
                    >
                      {pwFeedback && (
                        <p
                          role={pwFeedback.type === "err" ? "alert" : "status"}
                          className="rounded-xl border border-[var(--lg-glass-border)] px-3.5 py-2 text-xs font-medium"
                          style={
                            pwFeedback.type === "ok"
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
                          {pwFeedback.text}
                        </p>
                      )}
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="space-y-1">
                          <label
                            htmlFor="pw-current"
                            className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                          >
                            Current Password
                          </label>
                          <input
                            id="pw-current"
                            type="password"
                            required
                            autoComplete="current-password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent)] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor="pw-new"
                            className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                          >
                            New Password
                          </label>
                          <input
                            id="pw-new"
                            type="password"
                            required
                            minLength={8}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent)] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor="pw-confirm"
                            className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                          >
                            Confirm Password
                          </label>
                          <input
                            id="pw-confirm"
                            type="password"
                            required
                            minLength={8}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent)] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setPwOpen(false);
                            setPwFeedback(null);
                            setCurrentPassword("");
                            setNewPassword("");
                            setConfirmPassword("");
                          }}
                          className="lg-jelly-btn inline-flex min-h-[38px] shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-xs font-semibold text-[var(--lg-text-primary)]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={pwSaving}
                          className="lg-prominent inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-semibold disabled:opacity-60"
                        >
                          {pwSaving && (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          {pwSaving ? "Updating..." : "Update Password"}
                        </button>
                      </div>
                    </form>
                  )}

              <SettingsRow
                label="Social Channels"
                control={
                  <button
                    type="button"
                    onClick={() => setActiveTab("instagram")}
                    className="lg-prominent inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full px-4 text-xs font-semibold sm:w-auto"
                  >
                    Manage Channels
                  </button>
                }
                help="Connect Instagram accounts and Facebook Pages, refresh permissions, pause, or disconnect any channel."
              />
              </SettingsCard>

              <SettingsCard>
                <SettingsRow
                  label="Delete Account"
                  control={
                    <button
                      type="button"
                      disabled={!currentUser || currentUser.isDemo}
                      onClick={() => {
                        setDeleteOpen(true);
                        setDeletePassword("");
                        setDeleteError(null);
                      }}
                      className="lg-jelly-btn inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] px-4 text-xs font-semibold text-[var(--lg-negative-text)] transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete Account
                    </button>
                  }
                  help={
                    currentUser?.isDemo
                      ? "Account deletion is disabled for the shared Demo sandbox."
                      : "Permanently remove your login account, connected Instagram/Facebook channels, automations, contacts, and logs."
                  }
                />
              </SettingsCard>
            </div>
          )}

          {/* INSTAGRAM / FACEBOOK CHANNEL (SEPARATED) */}
          {(activeTab === "instagram" || activeTab === "facebook") && (() => {
            const isFbTab = activeTab === "facebook";
            const tabAccounts = isFbTab ? facebookAccounts : instagramAccounts;
            return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 md:flex-nowrap">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${
                      isFbTab
                        ? "bg-[#1877F2]"
                        : "bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5]"
                    }`}
                  >
                    {isFbTab ? (
                      <Facebook className="h-4 w-4" />
                    ) : (
                      <Instagram className="h-4 w-4" />
                    )}
                  </span>
                  <h2 className="truncate text-xl font-bold">
                    {isFbTab ? "Facebook Pages" : "Instagram"}
                  </h2>
                </div>
                {isFbTab ? (
                  <a
                    href="/api/auth/facebook"
                    className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#1D4ED8]/30 bg-[#EFF6FF] px-4 text-xs font-semibold text-[#1D4ED8] transition hover:bg-[#DBEAFE] md:min-h-[40px]"
                  >
                    Connect Facebook Page
                  </a>
                ) : (
                  <a
                    href="/api/auth/instagram"
                    className="lg-prominent inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-semibold md:min-h-[40px]"
                  >
                    Connect Instagram
                  </a>
                )}
              </div>

              {/* Connected Accounts / Pages List */}
              <div className="lg-squircle-inner lg-surface-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--lg-glass-border)] px-5 py-3.5 sm:px-6">
                  <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
                    {isFbTab
                      ? "Connected Facebook Pages"
                      : "Connected Instagram Accounts"}
                  </h3>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--lg-text-muted)]">
                    {tabAccounts.length} connected
                  </span>
                </div>

                {tabAccounts.length === 0 ? (
                  <div className="px-5 py-8 text-center sm:px-6">
                    <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
                      {isFbTab
                        ? "No Facebook Page connected"
                        : "No Instagram account connected"}
                    </p>
                    <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
                      {isFbTab
                        ? "Use Connect Facebook Page above to link one or more Pages via official Meta OAuth."
                        : "Use Connect Instagram above to link one or more accounts via official Meta OAuth."}
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--lg-glass-border)]">
                    {tabAccounts.map((acc) => {
                      const isFb = acc.platform === "FACEBOOK";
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
                          className="flex flex-col gap-3.5 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-4"
                        >
                          <div className="flex min-w-0 items-center gap-3.5 lg:flex-1">
                            {acc.profilePictureUrl ? (
                              <img
                                src={acc.profilePictureUrl}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="h-11 w-11 shrink-0 rounded-full border border-[var(--lg-glass-border)] object-cover"
                              />
                            ) : (
                              <span
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--lg-glass-border)] text-xs font-bold uppercase ${
                                  isFb
                                    ? "bg-[#EFF6FF] text-[#1D4ED8]"
                                    : "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                                }`}
                              >
                                {acc.username.slice(0, 2)}
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                                <span
                                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                    isFb
                                      ? "bg-[#EFF6FF] text-[#1D4ED8]"
                                      : "bg-[#FCE7F3] text-[#9D174D]"
                                  }`}
                                >
                                  {isFb ? "FB" : "IG"}
                                </span>
                                <p className="truncate text-sm font-bold text-[var(--lg-text-primary)]">
                                  @{acc.username}
                                  {acc.igUserId.startsWith("demo_")
                                    ? " (Demo)"
                                    : ""}
                                </p>
                                {isFb && acc.name && (
                                  <span className="truncate text-xs text-[var(--lg-text-muted)]">
                                    · {acc.name}
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--lg-text-muted)]">
                                <span>{acc.isActive ? "Active" : "Disabled"}</span>
                                <span
                                  className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
                                  style={
                                    isFb
                                      ? {
                                          backgroundColor: "#EFF6FF",
                                          color: "#1D4ED8",
                                        }
                                      : daysLeft < 5
                                        ? {
                                            backgroundColor: "var(--lg-negative-bg)",
                                            color: "var(--lg-negative-text)",
                                          }
                                        : daysLeft < 15
                                          ? {
                                              backgroundColor: "#FEF3C7",
                                              color: "#92400E",
                                            }
                                          : {
                                              backgroundColor: "var(--lg-positive-bg)",
                                              color: "var(--lg-positive-text)",
                                            }
                                  }
                                >
                                  {isFb ? "Page token active" : `Token: ${daysLeft}d left`}
                                </span>
                                <span>{acc._count?.rules ?? 0} automations</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRefreshPermissions(acc)}
                              className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`h-3.5 w-3.5 ${isBusy ? "animate-spin" : ""}`}
                                aria-hidden="true"
                              />
                              Refresh
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleAccount(acc)}
                              className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 disabled:opacity-50"
                            >
                              {acc.isActive ? "Disable" : "Enable"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRemoveAccount(acc)}
                              className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] px-3.5 text-xs font-semibold text-[var(--lg-negative-text)] transition hover:opacity-85 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Disconnect
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* 3-Column Channel Settings Card */}
              <SettingsCard>
                <SettingsRow
                  label="Default Reply"
                  control={
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href="/dashboard/basic"
                        className="lg-jelly-btn inline-flex min-h-[40px] min-w-fit flex-1 items-center justify-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                      >
                        Create New Reply
                      </Link>
                      <Link
                        href="/dashboard/automations"
                        className="lg-jelly-btn inline-flex min-h-[40px] min-w-fit flex-1 items-center justify-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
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
                      className="lg-jelly-btn inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                    >
                      Edit
                    </Link>
                  }
                  help={
                    isFbTab
                      ? "Up to 4 quick-tap FAQ buttons displayed inside Messenger before a user types a message."
                      : "Up to 4 quick-tap FAQ buttons displayed inside Instagram Direct before a user types a message."
                  }
                />

                {!isFbTab && (
                  <SettingsRow
                    label="Story Mention Reply"
                    control={
                      <Link
                        href="/dashboard/basic"
                        className="lg-jelly-btn inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                      >
                        Edit
                      </Link>
                    }
                    help="Automatically send a thank-you DM whenever followers mention your account in their Instagram Story."
                  />
                )}

                <SettingsRow
                  label="Opt-out & Moderation"
                  control={
                    <Link
                      href="/dashboard/basic"
                      className="lg-jelly-btn inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                    >
                      Edit
                    </Link>
                  }
                  help="Manage unsubscribe keywords and automatic hiding of spam links/phrases on Posts and Reels."
                />
              </SettingsCard>
            </div>
            );
          })()}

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
                        "u_4c7b",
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
                      localStorage.setItem("u_2e6d", String(next));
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
                      <div className="min-w-0 flex-1 break-words">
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
                    className="lg-prominent inline-flex min-h-[44px] items-center rounded-full px-4 text-xs font-semibold"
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
                        className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                      >
                        <span className="min-w-0 truncate font-medium text-[var(--lg-text-primary)]">
                          {tag}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--lg-text-muted)]">
                          {count} contact{count === 1 ? "" : "s"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* API & WEBHOOKS */}
          {activeTab === "api" && (
            <div className="space-y-5">
              <section
                aria-label="Outbound Webhooks"
                className="lg-squircle-inner lg-surface-card overflow-hidden"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--lg-glass-border)] px-5 py-4 sm:px-6">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-bold text-[var(--lg-text-primary)]">
                      Outbound Webhooks
                    </h2>
                    <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--lg-text-muted)]">
                      Automatically forward leads and DM events to Zapier, Make,
                      n8n, Google Sheets, or your CRM.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {outboundWebhookRules.length > 0 && (
                      <Link
                        href="/dashboard/automations"
                        className="lg-jelly-btn inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85"
                      >
                        Manage Automations
                      </Link>
                    )}
                    <Link
                      href="/dashboard/studio"
                      className="lg-prominent inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-xs font-semibold"
                    >
                      Open Studio
                    </Link>
                  </div>
                </div>

                {outboundWebhookRules.length === 0 ? (
                  <div className="px-5 py-8 text-center sm:px-6">
                    <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
                      No outbound webhooks configured yet
                    </p>
                    <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--lg-text-muted)]">
                      Add a webhook URL or CRM sync inside any automation to
                      send leads and events to your external tools in real time.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--lg-glass-border)]">
                    {outboundWebhookRules.map((r) => (
                      <li
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                            <Link
                              href={`/dashboard/studio?edit=${encodeURIComponent(r.id)}`}
                              className="inline-flex min-h-[44px] items-center truncate text-sm font-semibold text-[var(--lg-text-primary)] hover:text-[var(--lg-accent-text)]"
                            >
                              {r.name}
                            </Link>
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
                              {r.isActive ? "ACTIVE" : "PAUSED"}
                            </span>
                          </div>
                          <p className="truncate font-mono text-[11px] text-[var(--lg-text-muted)]">
                            {r.outboundWebhookUrl}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--lg-text-secondary)]">
                          {r.triggerCount}{" "}
                          {r.triggerCount === 1 ? "trigger" : "triggers"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {outboundWebhookRules.length > 0 && (
                <details className="lg-squircle-inner lg-surface-card group overflow-hidden">
                  <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-5 py-3 text-xs font-semibold text-[var(--lg-text-secondary)] transition hover:text-[var(--lg-text-primary)] sm:px-6 [&::-webkit-details-marker]:hidden">
                    <span>Developer: Signature Verification</span>
                    <span className="font-mono text-[11px] text-[var(--lg-text-muted)] transition-transform group-open:rotate-180">
                      ▾
                    </span>
                  </summary>
                  <div className="border-t border-[var(--lg-glass-border)]">
                    <SettingsRow
                      label="Webhook Signature Verification"
                      control={
                        <div className="flex min-h-[44px] min-w-0 max-w-full items-center overflow-x-auto rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-2 font-mono text-[11px] text-[var(--lg-text-primary)]">
                          X-cylrcDM-Signature: HMAC-SHA256(rawBody, secret)
                        </div>
                      }
                      help="Requests signed with a webhook secret include an X-cylrcDM-Signature header containing the hex-encoded HMAC-SHA256(rawBody, secret) digest so your endpoint can verify authenticity."
                    />
                  </div>
                </details>
              )}

              {cleanOperatorUrl &&
                oauthCallbackUrl &&
                fbOauthCallbackUrl &&
                webhookUrl &&
                cronCommand && (
                  <section
                    aria-label="Platform Operator Setup (Admin Only)"
                    className="lg-squircle-inner lg-surface-card overflow-hidden"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lg-glass-border)] px-5 py-4 sm:px-6">
                      <div>
                        <h2 className="text-base font-bold text-[var(--lg-text-primary)]">
                          Platform Operator Setup (Admin Only)
                        </h2>
                        <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                          Internal OAuth callbacks, webhook ingress, and
                          background queue worker configuration.
                        </p>
                      </div>
                      <span className="rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[var(--lg-text-secondary)]">
                        Admin Only
                      </span>
                    </div>
                    <div className="divide-y divide-[var(--lg-glass-border)]">
                      <SettingsRow
                        label="Instagram OAuth Redirect URI"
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
                        label="Facebook OAuth Redirect URI"
                        control={
                          <CopyControl
                            value={fbOauthCallbackUrl}
                            copied={copiedKey === "fb-oauth"}
                            onCopy={() =>
                              copyText("fb-oauth", fbOauthCallbackUrl)
                            }
                          />
                        }
                        help="Paste under Facebook Login → Valid OAuth Redirect URIs in developers.facebook.com for Facebook Pages & Reels."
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
                        help="Subscribe to Instagram comments/messages and Facebook Page feed/messages/messaging_postbacks."
                      />
                      <SettingsRow
                        label="Queue Worker Cron Command"
                        control={
                          <CopyControl
                            value={cronCommand}
                            copied={copiedKey === "cron"}
                            onCopy={() => copyText("cron", cronCommand)}
                          />
                        }
                        help="Run every 1 minute from your server scheduler to process queued DMs and 23h follow-ups."
                      />
                    </div>
                  </section>
                )}
            </div>
          )}

          {/* BYOK AI AGENT */}
          {activeTab === "ai" && <AiAgentSettingsPanel accounts={accounts} />}

          {/* BYOK EMAIL (SMTP) */}
          {activeTab === "smtp" && <SmtpSettingsPanel accounts={accounts} />}

          {/* ALERTS & ACCOUNT HEALTH */}
          {activeTab === "alerts" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                  >
                    <Bell className="h-4 w-4" />
                  </span>
                  <h2 className="text-xl font-bold">Alerts &amp; Account Health</h2>
                </div>
                {accounts.length > 1 && (
                  <JellySelect
                    ariaLabel="Select account for health alerts"
                    value={alertAccountId}
                    onChange={setAlertAccountId}
                    className="min-w-[190px]"
                    options={accounts.map((acc) => ({
                      value: acc.id,
                      label: `@${acc.username} (${acc.platform === "FACEBOOK" ? "FB" : "IG"})`,
                    }))}
                  />
                )}
              </div>

              {/* Token Expiry Countdown per Connected Account */}
              <div className="lg-squircle-inner lg-surface-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--lg-glass-border)] px-5 py-3.5 sm:px-6">
                  <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
                    Connected Account Token Health
                  </h3>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--lg-text-muted)]">
                    {accounts.length} account{accounts.length === 1 ? "" : "s"}
                  </span>
                </div>
                {accounts.length === 0 ? (
                  <p className="px-5 py-6 text-center text-xs text-[var(--lg-text-muted)]">
                    Connect an Instagram account or Facebook Page to monitor token health.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--lg-glass-border)]">
                    {accounts.map((acc) => {
                      const isFb = acc.platform === "FACEBOOK";
                      const daysLeft = Math.max(
                        0,
                        Math.ceil(
                          (new Date(acc.tokenExpiresAt).getTime() - Date.now()) /
                            86400000
                        )
                      );
                      const isDemo = acc.igUserId.startsWith("demo_");
                      return (
                        <li
                          key={acc.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--lg-text-primary)]">
                              @{acc.username}
                              {isDemo ? " (Demo)" : ""}
                            </p>
                            <p className="text-xs text-[var(--lg-text-muted)]">
                              {isFb ? "Facebook Page" : "Instagram"} ·{" "}
                              {acc.isActive ? "Active" : "Paused"}
                            </p>
                          </div>
                          <span
                            className="shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-bold"
                            style={
                              isFb
                                ? { backgroundColor: "#EFF6FF", color: "#1D4ED8" }
                                : daysLeft < 5
                                  ? {
                                      backgroundColor: "var(--lg-negative-bg)",
                                      color: "var(--lg-negative-text)",
                                    }
                                  : daysLeft < 15
                                    ? {
                                        backgroundColor: "#FEF3C7",
                                        color: "#92400E",
                                      }
                                    : {
                                        backgroundColor: "var(--lg-positive-bg)",
                                        color: "var(--lg-positive-text)",
                                      }
                            }
                          >
                            {isFb
                              ? "Page token active"
                              : daysLeft === 0
                                ? "Expires today"
                                : `${daysLeft}d remaining`}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Alert Configuration Form */}
              <form onSubmit={handleSaveHealthAlerts} className="space-y-4">
                <SettingsCard>
                  <SettingsRow
                    label="Health Alerts"
                    control={
                      <ToggleSwitch
                        checked={alertEnabled}
                        label={alertEnabled ? "Enabled" : "Disabled"}
                        onChange={setAlertEnabled}
                      />
                    }
                    help="Automatically alert your team when an Instagram token has under 5 days left or last-hour DM failures exceed 20% (5+ attempts)."
                  />

                  <SettingsRow
                    label="Email Alerts (BYOK SMTP)"
                    control={
                      <div className="space-y-2.5">
                        <ToggleSwitch
                          checked={alertEmailEnabled}
                          label={alertEmailEnabled ? "Send email alerts" : "Email off"}
                          onChange={setAlertEmailEnabled}
                        />
                        <input
                          type="email"
                          maxLength={254}
                          value={alertEmail}
                          onChange={(e) => setAlertEmail(e.target.value)}
                          placeholder="ops@youragency.com"
                          aria-label="Alert email address"
                          className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-fill)] focus:outline-none"
                        />
                      </div>
                    }
                    help="Uses the account's BYOK SMTP credentials configured under Settings → Email (SMTP). Max 1 alert per event type every 24h."
                  />

                  <SettingsRow
                    label="Slack / Discord Webhook URL"
                    control={
                      <input
                        type="url"
                        maxLength={500}
                        value={alertWebhookUrl}
                        onChange={(e) => setAlertWebhookUrl(e.target.value)}
                        placeholder="https://hooks.slack.com/services/..."
                        aria-label="Alert webhook URL"
                        className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-fill)] focus:outline-none"
                      />
                    }
                    help="HTTPS only. Sends a safe JSON payload with event, text, and content fields compatible with Slack, Discord, and custom endpoints."
                  />
                </SettingsCard>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5 text-[11px] text-[var(--lg-text-muted)]">
                    {alertLastTokenAt && (
                      <p>
                        Last token alert:{" "}
                        <span className="font-mono">
                          {new Date(alertLastTokenAt).toLocaleString()}
                        </span>
                      </p>
                    )}
                    {alertLastFailureAt && (
                      <p>
                        Last failure alert:{" "}
                        <span className="font-mono">
                          {new Date(alertLastFailureAt).toLocaleString()}
                        </span>
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={alertSaving || alertLoading || !alertAccountId}
                    className="lg-prominent inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-5 text-xs font-semibold disabled:opacity-50"
                  >
                    {alertSaving && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    Save Alert Settings
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* INSTALLED TEMPLATES */}
          {activeTab === "templates" && (
            <div className="lg-squircle-inner lg-surface-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] px-5 py-4">
                <h2 className="text-base font-bold">Installed Templates</h2>
                <Link
                  href="/dashboard/automations"
                  className="lg-jelly-btn inline-flex min-h-[44px] items-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] hover:opacity-85"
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

      {/* Portal-native Delete Account Confirmation Dialog */}
      {deleteOpen && currentUser && !currentUser.isDemo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={() => {
            if (!deleteBusy) setDeleteOpen(false);
          }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              setDeleteError(null);
              if (!deletePassword) {
                setDeleteError("Enter your current password to confirm.");
                return;
              }
              setDeleteBusy(true);
              try {
                const res = await fetch("/api/auth/delete-account", {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ password: deletePassword }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                  setDeleteError(data.error || "Could not delete account.");
                  return;
                }
                invalidateCachedJson();
                router.push("/login");
                router.refresh();
              } catch {
                setDeleteError("Network error. Please try again.");
              } finally {
                setDeleteBusy(false);
              }
            }}
            className="lg-squircle w-full max-w-md space-y-4 border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5 text-[var(--lg-text-primary)] shadow-[0_24px_64px_rgba(22,20,18,0.22)] sm:p-6"
          >
            <div className="flex items-start gap-3.5">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--lg-negative-bg)] text-[var(--lg-negative-text)]"
              >
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="delete-account-title"
                  className="font-display text-lg font-semibold leading-tight"
                >
                  Delete your account?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--lg-text-muted)]">
                  This permanently deletes <strong>{currentUser.email}</strong>,
                  all linked Instagram/Facebook channels, automations, contacts,
                  and message logs. This cannot be undone.
                </p>
              </div>
            </div>

            {deleteError && (
              <p
                role="alert"
                className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] px-3.5 py-2 text-xs font-medium text-[var(--lg-negative-text)]"
              >
                {deleteError}
              </p>
            )}

            <div className="space-y-1">
              <label
                htmlFor="delete-acc-password"
                className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
              >
                Confirm with your password
              </label>
              <input
                id="delete-acc-password"
                type="password"
                required
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter current password"
                className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-sm focus:border-[var(--lg-negative-text)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => setDeleteOpen(false)}
                className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleteBusy}
                className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--lg-negative-text)] px-4 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {deleteBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {deleteBusy ? "Deleting..." : "Permanently Delete"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Portal-native Disconnect Confirmation Dialog */}
      {pendingDisconnect && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={() => {
            if (busyId !== pendingDisconnect.id) setPendingDisconnect(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="disconnect-dialog-title"
            aria-describedby="disconnect-dialog-desc"
            onClick={(e) => e.stopPropagation()}
            className="lg-squircle w-full max-w-md border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5 text-[var(--lg-text-primary)] shadow-[0_24px_64px_rgba(22,20,18,0.22)] sm:p-6"
          >
            <div className="flex items-start gap-3.5">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--lg-negative-bg)] text-[var(--lg-negative-text)]"
              >
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="disconnect-dialog-title"
                  className="font-display text-lg font-semibold leading-tight text-[var(--lg-text-primary)]"
                >
                  Disconnect{" "}
                  {pendingDisconnect.platform === "FACEBOOK"
                    ? pendingDisconnect.name || pendingDisconnect.username
                    : `@${pendingDisconnect.username}`}
                  ?
                </h2>
                <p
                  id="disconnect-dialog-desc"
                  className="mt-1.5 text-sm leading-relaxed text-[var(--lg-text-muted)]"
                >
                  This removes its attached automations and DM logs. You can
                  reconnect this account anytime later.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={busyId === pendingDisconnect.id}
                onClick={() => setPendingDisconnect(null)}
                className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === pendingDisconnect.id}
                onClick={confirmRemoveAccount}
                className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--lg-negative-text)] px-4 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {busyId === pendingDisconnect.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {busyId === pendingDisconnect.id ? "Disconnecting..." : "Disconnect"}
              </button>
            </div>
          </div>
        </div>
      )}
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
    <div className="flex min-w-0 max-w-full items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-1.5">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11px] text-[var(--lg-text-primary)]">
        {value}
      </code>
      <button
        type="button"
        onClick={onCopy}
        aria-label="Copy value"
        className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[11px] font-semibold text-[var(--lg-accent-text)] hover:bg-[var(--lg-surface)]"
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
