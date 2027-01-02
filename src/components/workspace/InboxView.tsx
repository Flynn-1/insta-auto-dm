"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Tag,
  Trash2,
  User,
  X,
  Zap,
} from "lucide-react";
import {
  Aricon,
  iconCheck,
  iconPanelLeft,
  iconPanelRight,
  iconRotateLeft,
} from "@aricons/react";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import JellyTabs from "@/components/ui/JellyTabs";
import {
  fetchCachedJson,
  invalidateCachedJson,
  peekCachedJson,
} from "@/lib/clientCache";
import type { InboxThread } from "@/lib/inbox";
import type { AutomationRuleItem, IgAccount } from "./types";

type ThreadFilter = "OPEN" | "ACTIVE_24H" | "UNREAD" | "RESOLVED";

const QUICK_REPLIES = [
  "Thanks for reaching out! How can I help?",
  "Just sent the link above — let me know if it opens!",
  "Want me to hold a spot for you?",
  "Appreciate you following along 🙌",
];

const AVATAR_TONES = [
  "bg-[#fff100] text-[#0f0f0f]",
  "bg-[#98e891] text-[#0f0f0f]",
  "bg-[#96dae2] text-[#0f0f0f]",
  "bg-[#d2b6de] text-[#0f0f0f]",
  "bg-[#e1e090] text-[#0f0f0f]",
];

function avatarTone(seed: string): string {
  let sum = 0;
  for (let i = 0; i < seed.length; i++) sum += seed.charCodeAt(i);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

function ContactAvatar({
  thread,
  sizeClass,
  textClass,
}: {
  thread: InboxThread;
  sizeClass: string;
  textClass: string;
}) {
  const [broken, setBroken] = useState(false);
  const src = thread.avatarUrl && !broken ? thread.avatarUrl : null;

  if (src) {
    return (
      <img
        src={src}
        alt={thread.username ? `@${thread.username}` : thread.name || "Avatar"}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-[#0f0f0f]/10 bg-[#f5f5f5] object-cover`}
      />
    );
  }

  return (
    <span
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full font-bold ${textClass} ${avatarTone(
        thread.contactId
      )}`}
    >
      {getInitials(thread)}
    </span>
  );
}

function getInitials(t: InboxThread): string {
  const raw = (t.name || t.username || t.igUserId || "?").replace(/^@/, "");
  return raw.slice(0, 2).toUpperCase();
}

function formatShortAge(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const mins = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function formatWindowRemaining(expiresIso: string | null): string {
  if (!expiresIso) return "Closed";
  const diffMs = new Date(expiresIso).getTime() - Date.now();
  if (diffMs <= 0) return "Closed";
  const hrs = Math.floor(diffMs / 3_600_000);
  const mins = Math.floor((diffMs % 3_600_000) / 60_000);
  return hrs > 0 ? `${hrs}h ${mins}m left` : `${mins}m left`;
}

export default function InboxView() {
  const [accounts, setAccounts] = useState<IgAccount[]>(
    () =>
      peekCachedJson<{ accounts?: IgAccount[] }>("/api/accounts")?.accounts ||
      []
  );
  const [rules, setRules] = useState<AutomationRuleItem[]>(
    () =>
      peekCachedJson<{ rules?: AutomationRuleItem[] }>("/api/rules")?.rules ||
      []
  );
  const [accountFilter, setAccountFilter] = useState("");
  const [threads, setThreads] = useState<InboxThread[]>(
    () =>
      peekCachedJson<{ threads?: InboxThread[] }>("/api/inbox")?.threads || []
  );
  const [loading, setLoading] = useState(threads.length === 0);
  const [filter, setFilter] = useState<ThreadFilter>("OPEN");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    () => threads[0]?.contactId || null
  );
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);

  useEffect(() => {
    try {
      const param = new URLSearchParams(window.location.search).get("thread");
      if (param) {
        setSelectedId(param);
        setMobileThreadOpen(true);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [draftingAi, setDraftingAi] = useState(false);
  const [autoPauseOnReply, setAutoPauseOnReply] = useState(true);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingChat, setDeletingChat] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [autoPopoverOpen, setAutoPopoverOpen] = useState(false);
  const [autoSearch, setAutoSearch] = useState("");
  const [triggeringRuleId, setTriggeringRuleId] = useState<string | null>(null);
  const [autoBanner, setAutoBanner] = useState<string | null>(null);
  const [cannedReplies, setCannedReplies] = useState<string[]>(QUICK_REPLIES);
  const [cannedEditorOpen, setCannedEditorOpen] = useState(false);
  const [cannedDraft, setCannedDraft] = useState<string[]>(QUICK_REPLIES);
  const [newCannedText, setNewCannedText] = useState("");
  const [cannedSaving, setCannedSaving] = useState(false);
  const [cannedError, setCannedError] = useState<string | null>(null);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const autoPopoverRef = useRef<HTMLDivElement>(null);
  const cannedEditorRef = useRef<HTMLDivElement>(null);

  const handleDeleteMessage = async (contactId: string, messageId: string) => {
    try {
      const res = await fetch("/api/inbox", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactId, messageId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Could not delete message.");
        return;
      }
      invalidateCachedJson("/api/inbox");
      setThreads((prev) =>
        prev.map((t) =>
          t.contactId !== contactId
            ? t
            : {
                ...t,
                messages: t.messages.filter((m) => m.id !== messageId),
              }
        )
      );
      showToast("Message deleted from Live Chat.");
    } catch {
      showToast("Network error deleting message.");
    }
  };

  const handleDeleteChat = async (contactId: string) => {
    setDeletingChat(true);
    try {
      const res = await fetch("/api/inbox", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Could not delete chat.");
        return;
      }
      invalidateCachedJson("/api/inbox");
      setThreads((prev) => {
        const remaining = prev.filter((t) => t.contactId !== contactId);
        setSelectedId((curr) =>
          curr === contactId ? remaining[0]?.contactId || null : curr
        );
        return remaining;
      });
      setConfirmDeleteId(null);
      setMobileThreadOpen(false);
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete("thread");
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      } catch {
        // Ignore history API errors
      }
      showToast("Chat deleted from Live Chat.");
    } catch {
      showToast("Network error deleting chat.");
    } finally {
      setDeletingChat(false);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2600);
  };

  const loadInbox = useCallback(
    async (bust = false) => {
      const url = accountFilter
        ? `/api/inbox?accountId=${encodeURIComponent(accountFilter)}`
        : "/api/inbox";
      if (bust) invalidateCachedJson("/api/inbox");
      setLoading(true);
      try {
        const [accData, inboxData, rulesData] = await Promise.all([
          fetchCachedJson<{ accounts?: IgAccount[] }>("/api/accounts"),
          fetchCachedJson<{ threads?: InboxThread[] }>(url, bust ? 0 : 8_000),
          fetchCachedJson<{ rules?: AutomationRuleItem[] }>("/api/rules"),
        ]);
        if (accData?.accounts) setAccounts(accData.accounts);
        if (rulesData?.rules) setRules(rulesData.rules);
        if (inboxData?.threads) {
          setThreads(inboxData.threads);
          setSelectedId((prev) => {
            if (prev && inboxData.threads?.some((t) => t.contactId === prev)) {
              return prev;
            }
            return inboxData.threads?.[0]?.contactId || null;
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [accountFilter]
  );

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  // Silent live-chat polling: refreshes threads & messages every 4s while tab is visible.
  useEffect(() => {
    let cancelled = false;
    let inFlight = false;
    const url = accountFilter
      ? `/api/inbox?accountId=${encodeURIComponent(accountFilter)}`
      : "/api/inbox";

    const pollInbox = async () => {
      if (cancelled || inFlight || document.hidden) return;
      inFlight = true;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { threads?: InboxThread[] };
        if (cancelled || !Array.isArray(data?.threads)) return;
        setThreads(data.threads);
        setSelectedId((prev) => {
          if (prev && data.threads?.some((t) => t.contactId === prev)) {
            return prev;
          }
          return data.threads?.[0]?.contactId || null;
        });
      } catch {
        // Ignore transient network hiccups during background polling.
      } finally {
        inFlight = false;
      }
    };

    const intervalId = window.setInterval(() => {
      void pollInbox();
    }, 4000);

    const handleVisibility = () => {
      if (!document.hidden) void pollInbox();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleVisibility);
    };
  }, [accountFilter]);

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((t) => {
      if (filter === "OPEN" && t.resolved) return false;
      if (filter === "RESOLVED" && !t.resolved) return false;
      if (filter === "ACTIVE_24H" && !t.within24h) return false;
      if (filter === "UNREAD" && !t.unread) return false;
      if (!q) return true;
      return (
        t.username?.toLowerCase().includes(q) ||
        t.name?.toLowerCase().includes(q) ||
        t.email?.toLowerCase().includes(q) ||
        t.lastPreview.toLowerCase().includes(q)
      );
    });
  }, [threads, filter, search]);

  const activeThread = useMemo(
    () =>
      threads.find((t) => t.contactId === selectedId) ||
      filteredThreads[0] ||
      null,
    [threads, filteredThreads, selectedId]
  );

  useEffect(() => {
    setNoteDraft(activeThread?.note || "");
    setErrorMsg(null);
    setAutoBanner(null);
    setAutoPopoverOpen(false);
    setCannedEditorOpen(false);
    setCannedError(null);
  }, [activeThread?.contactId, activeThread?.note]);

  const cannedAccountId =
    activeThread?.accountId || accountFilter || accounts[0]?.id || "";

  useEffect(() => {
    if (!cannedAccountId) {
      setCannedReplies(QUICK_REPLIES);
      return;
    }
    let cancelled = false;
    fetch(`/api/canned-replies?accountId=${encodeURIComponent(cannedAccountId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data?.cannedReplies)
          ? data.cannedReplies.filter(
              (item: unknown): item is string =>
                typeof item === "string" && item.trim().length > 0
            )
          : [];
        setCannedReplies(list.length > 0 ? list : QUICK_REPLIES);
      })
      .catch(() => {
        if (!cancelled) setCannedReplies(QUICK_REPLIES);
      });
    return () => {
      cancelled = true;
    };
  }, [cannedAccountId]);

  useEffect(() => {
    if (!cannedEditorOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        cannedEditorRef.current &&
        !cannedEditorRef.current.contains(e.target as Node)
      ) {
        setCannedEditorOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCannedEditorOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [cannedEditorOpen]);

  const handleOpenCannedEditor = () => {
    setCannedDraft([...cannedReplies]);
    setNewCannedText("");
    setCannedError(null);
    setAutoPopoverOpen(false);
    setCannedEditorOpen((prev) => !prev);
  };

  const handleAddCannedDraft = () => {
    const clean = newCannedText.trim();
    if (!clean) return;
    if (clean.length > 240) {
      setCannedError("Each canned reply must be 240 characters or fewer.");
      return;
    }
    if (cannedDraft.length >= 15) {
      setCannedError("You can save up to 15 canned replies per account.");
      return;
    }
    setCannedDraft((prev) => [...prev, clean]);
    setNewCannedText("");
    setCannedError(null);
  };

  const handleRemoveCannedDraft = (idx: number) => {
    setCannedDraft((prev) => prev.filter((_, i) => i !== idx));
    setCannedError(null);
  };

  const handleSaveCannedReplies = async () => {
    if (!cannedAccountId || cannedSaving) return;
    setCannedSaving(true);
    setCannedError(null);
    try {
      const cleaned = cannedDraft
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 240)
        .slice(0, 15);
      const res = await fetch("/api/canned-replies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: cannedAccountId,
          cannedReplies: cleaned,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCannedError(
          typeof data?.error === "string"
            ? data.error
            : "Could not save canned replies."
        );
        return;
      }
      setCannedReplies(cleaned.length > 0 ? cleaned : QUICK_REPLIES);
      setCannedEditorOpen(false);
      showToast(
        cleaned.length > 0
          ? `Saved ${cleaned.length} canned repl${cleaned.length === 1 ? "y" : "ies"}.`
          : "Reset to default quick replies."
      );
    } catch {
      setCannedError("Network error while saving canned replies.");
    } finally {
      setCannedSaving(false);
    }
  };

  useEffect(() => {
    if (!autoPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        autoPopoverRef.current &&
        !autoPopoverRef.current.contains(e.target as Node)
      ) {
        setAutoPopoverOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAutoPopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [autoPopoverOpen]);

  const accountRules = useMemo(() => {
    if (!activeThread) return [];
    const q = autoSearch.trim().toLowerCase();
    return rules.filter((r) => {
      if (r.accountId !== activeThread.accountId) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.keywords.toLowerCase().includes(q) ||
        r.triggerType.toLowerCase().includes(q)
      );
    });
  }, [rules, activeThread, autoSearch]);

  const handleTriggerAutomation = async (rule: AutomationRuleItem) => {
    if (!activeThread || triggeringRuleId) return;
    setTriggeringRuleId(rule.id);
    setErrorMsg(null);
    setAutoBanner(null);
    try {
      const res = await fetch("/api/inbox/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactId: activeThread.contactId,
          ruleId: rule.id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          typeof data?.error === "string"
            ? data.error
            : "Could not send automation."
        );
        return;
      }
      const sentName =
        typeof data?.ruleName === "string" ? data.ruleName : rule.name;
      setAutoPopoverOpen(false);
      setAutoSearch("");
      setAutoBanner(`Sent automation: ${sentName}`);
      invalidateCachedJson("/api/logs");
      invalidateCachedJson("/api/contacts");
      await loadInbox(true);
    } catch {
      setErrorMsg("Network error while sending automation.");
    } finally {
      setTriggeringRuleId(null);
    }
  };

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }, [activeThread?.contactId, activeThread?.messages.length]);

  const unreadCount = useMemo(
    () => threads.filter((t) => t.unread).length,
    [threads]
  );

  const patchThread = async (
    contactId: string,
    payload: Record<string, unknown>
  ) => {
    await fetch("/api/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contactId, ...payload }),
    }).catch(() => undefined);
    invalidateCachedJson("/api/contacts");
    await loadInbox(true);
  };

  const selectConversation = (thread: InboxThread) => {
    setSelectedId(thread.contactId);
    setMobileThreadOpen(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("thread", thread.contactId);
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    } catch {
      // Ignore history API errors
    }
    if (thread.unread) {
      setThreads((prev) =>
        prev.map((item) =>
          item.contactId === thread.contactId
            ? { ...item, unread: false }
            : item
        )
      );
      void patchThread(thread.contactId, { unread: false });
    }
  };

  const handleSendReply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeThread || sending) return;
    const text = replyText.trim();
    if (!text) return;

    setSending(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactId: activeThread.contactId,
          text,
          pauseBotMinutes: autoPauseOnReply ? 30 : 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to send Instagram DM.");
        return;
      }
      setReplyText("");
      invalidateCachedJson("/api/logs");
      invalidateCachedJson("/api/contacts");
      await loadInbox(true);
    } catch {
      setErrorMsg("Network error while sending DM.");
    } finally {
      setSending(false);
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    setSavingNote(true);
    await patchThread(activeThread.contactId, { note: noteDraft });
    setSavingNote(false);
    showToast("Note saved.");
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    const clean = tagDraft.trim();
    if (!clean) return;
    const nextTags = Array.from(new Set([...activeThread.tags, clean]));
    setTagDraft("");
    await patchThread(activeThread.contactId, { tags: nextTags });
  };

  const handleRemoveTag = async (tag: string) => {
    if (!activeThread) return;
    const nextTags = activeThread.tags.filter((t) => t !== tag);
    await patchThread(activeThread.contactId, { tags: nextTags });
  };

  return (
    <div className="flex h-[100dvh] min-h-0 w-full min-w-0 overflow-hidden bg-white">
      {/* 1. LEFT CONVERSATION THREAD LIST */}
      <aside
        aria-label="Conversation list"
        className={`flex min-h-0 w-full shrink-0 flex-col overflow-hidden border-r border-[var(--lg-glass-border)] bg-white md:w-[270px] lg:w-[290px] xl:w-[310px] 2xl:w-[340px] ${
          mobileThreadOpen ? "hidden md:flex" : "flex"
        }`}
      >
        <div className="space-y-3 border-b border-[var(--lg-glass-border)] p-4 pt-[max(1rem,env(safe-area-inset-top))] md:pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl font-bold tracking-tight text-[#0f0f0f]">
                Live Chat
              </h1>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#fff100] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0f0f0f]">
                  {unreadCount} new
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => void loadInbox(true)}
              aria-label="Refresh conversations"
              title="Refresh conversations"
              className="lg-jelly-btn flex h-9 w-9 items-center justify-center rounded-full border border-[#0f0f0f]/12 bg-[#f5f5f5] text-[#0f0f0f] transition-colors hover:bg-[#fff100]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {accounts.length > 1 && (
            <JellySelect
              ariaLabel="Filter inbox by Instagram account"
              value={accountFilter || "ALL"}
              onChange={(v) => setAccountFilter(v === "ALL" ? "" : v)}
              options={[
                { value: "ALL", label: "All Instagram accounts" },
                ...accounts.map((a) => ({
                  value: a.id,
                  label: `@${a.username}`,
                })),
              ]}
            />
          )}

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525252]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search @username or message..."
              aria-label="Search conversations"
              className="h-10 w-full rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] pl-10 pr-4 text-base text-[#0f0f0f] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none sm:text-xs"
            />
          </div>

          <JellyTabs<ThreadFilter>
            ariaLabel="Filter conversations"
            value={filter}
            onChange={setFilter}
            fullWidth
            size="sm"
            variant="editorial"
            items={[
              { value: "OPEN", label: "Open" },
              { value: "ACTIVE_24H", label: "24h" },
              { value: "UNREAD", label: "Unread" },
              { value: "RESOLVED", label: "Done" },
            ]}
          />
        </div>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain divide-y divide-[#0f0f0f]/8 pb-[calc(92px+env(safe-area-inset-bottom))] md:pb-0">
          {loading && threads.length === 0 ? (
            <div className="space-y-2.5 p-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-2xl bg-[#f5f5f5]"
                />
              ))}
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f5f5f5] text-[#525252]">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#0f0f0f]">
                No conversations here
              </p>
              <p className="mt-1 text-xs text-[#525252]">
                Incoming Instagram DMs, Story replies, and Reel comment threads
                appear here automatically.
              </p>
            </div>
          ) : (
            filteredThreads.map((t) => {
              const selected = activeThread?.contactId === t.contactId;
              return (
                <button
                  key={t.contactId}
                  type="button"
                  onClick={() => selectConversation(t)}
                  className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                    selected
                      ? "bg-[#fff100]/25"
                      : "bg-white hover:bg-[#f5f5f5]/80"
                  }`}
                >
                  <div className="relative shrink-0">
                    <ContactAvatar
                      thread={t}
                      sizeClass="h-10 w-10"
                      textClass="text-xs"
                    />
                    {t.within24h && (
                      <span
                        title="24h window open"
                        className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#16a34a]"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-[#0f0f0f]">
                        {t.name || (t.username ? `@${t.username}` : t.igUserId)}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#525252]">
                        {formatShortAge(t.lastMessageAt)}
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center gap-1.5">
                      {t.unread && (
                        <span
                          aria-label="Unread"
                          className="h-2 w-2 shrink-0 rounded-full bg-[#fa0cf7]"
                        />
                      )}
                      <p
                        className={`line-clamp-1 text-xs ${
                          t.unread
                            ? "font-semibold text-[#0f0f0f]"
                            : "text-[#525252]"
                        }`}
                      >
                        {t.lastPreview}
                      </p>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {t.botPaused && (
                        <span className="rounded-full bg-[#0f0f0f] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#fff100]">
                          Human Takeover
                        </span>
                      )}
                      {t.resolved && (
                        <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#007257]">
                          Done
                        </span>
                      )}
                      {t.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-[#f5f5f5] px-1.5 py-0.5 font-mono text-[9px] text-[#404040]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* 2. CENTER LIVE INSTAGRAM DM CONVERSATION PANE */}
      <section
        aria-label="Active conversation"
        className={`bg-blueprint-grid flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#f5f5f5] ${
          mobileThreadOpen ? "flex" : "hidden md:flex"
        }`}
      >
        {activeThread ? (
          <>
            {/* Conversation Top Bar */}
            <header className="flex shrink-0 flex-col gap-2 border-b border-[var(--lg-glass-border)] bg-white px-3.5 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-5 md:flex-row md:items-center md:justify-between md:pt-2">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileThreadOpen(false);
                    try {
                      const url = new URL(window.location.href);
                      url.searchParams.delete("thread");
                      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
                    } catch {
                      // Ignore history API errors
                    }
                  }}
                  aria-label="Back to conversation list"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#0f0f0f]/12 bg-[#f5f5f5] md:hidden"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <ContactAvatar
                  thread={activeThread}
                  sizeClass="h-9 w-9"
                  textClass="text-xs"
                />
                {(() => {
                  const displayTitle =
                    activeThread.name?.trim() ||
                    (activeThread.username
                      ? `@${activeThread.username}`
                      : activeThread.igUserId);
                  const normalizedTitle = displayTitle
                    .replace(/^@/, "")
                    .toLowerCase();
                  const showHandle = Boolean(
                    activeThread.username &&
                      normalizedTitle !== activeThread.username.toLowerCase()
                  );
                  const isSelf = Boolean(
                    activeThread.username &&
                      activeThread.accountUsername &&
                      activeThread.username.toLowerCase() ===
                        activeThread.accountUsername.toLowerCase()
                  );
                  const showVia = Boolean(
                    activeThread.accountUsername &&
                      accounts.length > 1 &&
                      !isSelf
                  );
                  const subtitle = [
                    showHandle ? `@${activeThread.username}` : null,
                    showVia ? `via @${activeThread.accountUsername}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <h2 className="truncate text-sm font-bold leading-tight text-[#0f0f0f]">
                          {displayTitle}
                        </h2>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                            activeThread.within24h
                              ? "bg-[#dcfce7] text-[#007257]"
                              : "bg-[#e5e5e5] text-[#525252]"
                          }`}
                        >
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {activeThread.within24h
                            ? formatWindowRemaining(activeThread.windowExpiresAt)
                            : "24h Window Closed"}
                        </span>
                      </div>
                      {subtitle && (
                        <p className="truncate font-mono text-[11px] leading-snug text-[#525252]">
                          {subtitle}
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div className="flex w-full shrink-0 items-center justify-between gap-2 md:w-auto md:justify-end">
                <JellySwitch
                  size="sm"
                  checked={!activeThread.botPaused}
                  onChange={(botEnabled) => {
                    void patchThread(activeThread.contactId, {
                      pauseBotMinutes: botEnabled ? null : 1440,
                    });
                    showToast(
                      botEnabled
                        ? "Bot automations resumed for this contact."
                        : "Bot paused for 24h (Human Takeover)."
                    );
                  }}
                  label={
                    <span className="whitespace-nowrap font-mono text-[11px] uppercase md:hidden lg:inline">
                      {activeThread.botPaused
                        ? `Paused${activeThread.botPausedUntil ? ` · ${formatWindowRemaining(activeThread.botPausedUntil).replace(" left", "")}` : ""}`
                        : "Bot Active"}
                    </span>
                  }
                />

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">

                <button
                  type="button"
                  onClick={() => {
                    const next = !activeThread.resolved;
                    void patchThread(activeThread.contactId, {
                      resolved: next,
                    });
                    showToast(
                      next ? "Marked conversation Done." : "Reopened chat."
                    );
                  }}
                  aria-label={
                    activeThread.resolved
                      ? "Reopen conversation"
                      : "Mark conversation done"
                  }
                  title={activeThread.resolved ? "Reopen" : "Mark Done"}
                  className={`lg-jelly-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold uppercase transition-colors sm:h-auto sm:min-h-[34px] sm:w-auto sm:gap-1.5 sm:px-3 ${
                    activeThread.resolved
                      ? "bg-[#79ff72] text-[#0f0f0f] hover:bg-[#5ef256]"
                      : "border border-[#0f0f0f]/15 bg-[#f5f5f5] text-[#0f0f0f] hover:border-[#15803d]/40 hover:bg-[#dcfce7] hover:text-[#15803d]"
                  }`}
                >
                  <Aricon
                    icon={iconCheck}
                    size={16}
                    strokeWidth={2}
                    morph={{
                      state: activeThread.resolved ? "done" : null,
                      states: { done: iconRotateLeft },
                      easing: "spring",
                      duration: 320,
                    }}
                  />
                  <span className="hidden whitespace-nowrap sm:inline">
                    {activeThread.resolved ? "Reopen" : "Mark Done"}
                  </span>
                </button>

                {confirmDeleteId === activeThread.contactId ? (
                  <div className="inline-flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={deletingChat}
                      onClick={() => void handleDeleteChat(activeThread.contactId)}
                      className="inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded-full bg-[#991b1b] px-3 font-mono text-[10px] font-bold uppercase text-white transition hover:bg-[#7f1d1d] disabled:opacity-60"
                    >
                      {deletingChat ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Trash2 className="h-3 w-3" />
                      )}
                      Delete
                    </button>
                    <button
                      type="button"
                      disabled={deletingChat}
                      onClick={() => setConfirmDeleteId(null)}
                      className="inline-flex min-h-[34px] items-center rounded-full border border-[#0f0f0f]/15 bg-white px-2.5 font-mono text-[10px] font-bold uppercase text-[#525252] hover:text-[#0f0f0f]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(activeThread.contactId)}
                    title="Delete chat from cylrcDM"
                    aria-label="Delete chat"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#fecaca] bg-[#fef2f2] text-[#991b1b] transition hover:bg-[#fee2e2]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setDetailsOpen((v) => !v)}
                  aria-label="Toggle contact details"
                  className="lg-jelly-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] text-[#0f0f0f] 2xl:hidden"
                >
                  <Aricon
                    icon={iconPanelRight}
                    size={16}
                    strokeWidth={1.9}
                    morph={{
                      state: detailsOpen ? "open" : null,
                      states: { open: iconPanelLeft },
                      easing: "spring",
                      duration: 300,
                    }}
                  />
                </button>
                </div>
              </div>
            </header>

            {/* Chronological Messages */}
            <div
              ref={messagesContainerRef}
              className="no-scrollbar min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
            >
              {activeThread.messages.length === 0 ? (
                <div className="mx-auto my-12 max-w-sm rounded-2xl border border-[#0f0f0f]/10 bg-white p-5 text-center text-xs text-[#525252]">
                  No messages logged in this thread yet.
                </div>
              ) : (
                activeThread.messages.map((m) => {
                  if (m.direction === "INBOUND") {
                    return (
                      <div key={m.id} className="group flex items-end gap-2">
                        <ContactAvatar
                          thread={activeThread}
                          sizeClass="h-7 w-7"
                          textClass="text-[10px]"
                        />
                        <div className="flex max-w-[78%] flex-col items-start gap-0.5 sm:max-w-[68%]">
                          {m.triggerType && m.triggerType !== "DM" && (
                            <span className="ml-2 font-mono text-[9px] font-bold uppercase tracking-wider text-[#737373]">
                              {m.triggerType.replace("_", " ")}
                            </span>
                          )}
                          <div className="flex items-center gap-1.5">
                            <div className="rounded-[22px] rounded-bl-[6px] bg-[#efefef] px-4 py-2 text-[14px] leading-[1.35] text-[#0f0f0f]">
                              {m.text}
                            </div>
                            <span className="hidden whitespace-nowrap font-mono text-[10px] text-[#8e8e8e] group-hover:inline">
                              {formatShortAge(m.createdAt)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteMessage(activeThread.contactId, m.id)
                              }
                              aria-label="Delete message"
                              title="Delete message"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#fecaca] bg-white text-[#991b1b] opacity-55 transition hover:bg-[#fef2f2] hover:opacity-100 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const isAgent = m.direction === "AGENT";
                  const isAi = m.direction === "AI";
                  return (
                    <div key={m.id} className="group flex flex-col items-end gap-0.5">
                      {(isAi || !isAgent) && (
                        <div className="mr-2 flex items-center gap-1.5 font-mono text-[9px] uppercase text-[#737373]">
                          {isAi ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#fa0cf7]/20 px-2 py-0.5 font-bold text-[#701a75]">
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              AI Agent
                            </span>
                          ) : (
                            <span>Auto-DM · {formatShortAge(m.createdAt)}</span>
                          )}
                        </div>
                      )}

                      <div className="flex max-w-[78%] items-center gap-1.5 sm:max-w-[68%]">
                        <button
                          type="button"
                          onClick={() =>
                            void handleDeleteMessage(activeThread.contactId, m.id)
                          }
                          aria-label="Delete message"
                          title="Delete message"
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#fecaca] bg-white text-[#991b1b] opacity-55 transition hover:bg-[#fef2f2] hover:opacity-100 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {isAgent && (
                          <span className="hidden whitespace-nowrap font-mono text-[10px] text-[#8e8e8e] group-hover:inline">
                            {formatShortAge(m.createdAt)}
                          </span>
                        )}
                        <div
                          className={`space-y-2 rounded-[22px] rounded-br-[6px] px-4 py-2 text-[14px] leading-[1.35] text-white ${
                            isAgent ? "bg-[#3797f0]" : "bg-[#0095f6]"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.text}</p>
                          {m.buttonTitle && (
                            <div className="flex items-center justify-center gap-1.5 rounded-xl bg-white/20 px-3 py-1.5 text-xs font-semibold text-white">
                              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{m.buttonTitle}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Live Composer or 24h Window Closed Banner */}
            <footer className="relative shrink-0 border-t border-[var(--lg-glass-border)] bg-white p-3.5 pb-[calc(92px+env(safe-area-inset-bottom))] sm:p-4 md:pb-4">
              {errorMsg && (
                <p
                  role="alert"
                  className="mb-2.5 rounded-xl bg-[#fef2f2] px-3 py-2 text-xs font-medium text-[#b91c1c]"
                >
                  {errorMsg}
                </p>
              )}

              {autoBanner && (
                <div
                  role="status"
                  className="mb-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#dcfce7] px-3 py-2 text-xs font-semibold text-[#15803d]"
                >
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {autoBanner}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAutoBanner(null)}
                    aria-label="Dismiss confirmation"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {activeThread.within24h ? (
                <form onSubmit={handleSendReply} className="space-y-2.5">
                  {/* Send Automation + AI Draft Assist + Saved Quick Replies */}
                  <div className="flex items-center gap-1.5">
                    <div ref={autoPopoverRef} className="relative shrink-0">
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        aria-expanded={autoPopoverOpen}
                        onClick={() => setAutoPopoverOpen((v) => !v)}
                        className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full bg-[#fff100] px-3.5 py-1 font-mono text-[10px] font-bold uppercase text-[#0f0f0f] transition-colors hover:bg-[#0f0f0f] hover:text-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f]"
                      >
                        <Zap className="h-3 w-3" aria-hidden="true" />
                        <span>Send Automation</span>
                      </button>

                      {autoPopoverOpen && (
                        <div
                          role="dialog"
                          aria-label="Send an automation to this contact"
                          className="jelly-menu-panel absolute bottom-[calc(100%+8px)] left-0 z-30 w-[min(340px,calc(100vw-2rem))] rounded-2xl border border-[#0f0f0f]/15 bg-white p-3 shadow-[0_18px_44px_rgba(15,15,15,0.18)]"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0f0f0f]">
                              Send Automation
                            </p>
                            <button
                              type="button"
                              onClick={() => setAutoPopoverOpen(false)}
                              aria-label="Close automation picker"
                              className="flex h-11 w-11 items-center justify-center rounded-full text-[#525252] hover:bg-[#f5f5f5] hover:text-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f]"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="relative mb-2">
                            <Search
                              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#525252]"
                              aria-hidden="true"
                            />
                            <input
                              type="search"
                              value={autoSearch}
                              onChange={(e) => setAutoSearch(e.target.value)}
                              placeholder="Search automations or keywords..."
                              aria-label="Filter automations"
                              autoFocus
                              className="h-11 w-full rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] pl-8 pr-3 text-xs text-[#0f0f0f] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f]"
                            />
                          </div>

                          <div className="no-scrollbar max-h-60 space-y-1.5 overflow-y-auto pr-0.5">
                            {accountRules.length === 0 ? (
                              <p className="py-5 text-center text-xs text-[#525252]">
                                No matching automations for @
                                {activeThread.accountUsername}.
                              </p>
                            ) : (
                              accountRules.map((rule) => {
                                const isSending = triggeringRuleId === rule.id;
                                return (
                                  <div
                                    key={rule.id}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-[#0f0f0f]/10 bg-[#fafafa] px-3 py-2"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-xs font-bold text-[#0f0f0f]">
                                        {rule.name}
                                      </p>
                                      <div className="mt-0.5 flex items-center gap-1.5">
                                        <span className="rounded bg-[#0f0f0f]/8 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#404040]">
                                          {rule.triggerType.replace("_", " ")}
                                        </span>
                                        {rule.keywords && (
                                          <span className="truncate font-mono text-[10px] text-[#525252]">
                                            {rule.keywords}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={Boolean(triggeringRuleId)}
                                      onClick={() =>
                                        void handleTriggerAutomation(rule)
                                      }
                                      className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full bg-[#0f0f0f] px-3.5 font-mono text-[10px] font-bold uppercase text-white transition-colors hover:bg-[#fff100] hover:text-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f] disabled:opacity-50"
                                    >
                                      {isSending ? (
                                        <Loader2
                                          className="h-3 w-3 animate-spin"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <Send
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span>{isSending ? "..." : "Send"}</span>
                                    </button>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
                      <button
                        type="button"
                        disabled={draftingAi}
                        onClick={async () => {
                          if (!activeThread || draftingAi) return;
                          setDraftingAi(true);
                          setErrorMsg(null);
                          try {
                            const res = await fetch("/api/ai-agent/test", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                accountId: activeThread.accountId,
                                contactId: activeThread.contactId,
                                mode: "DRAFT",
                                prompt: replyText.trim(),
                              }),
                            });
                            const data = await res.json().catch(() => ({}));
                            if (!res.ok) {
                              setErrorMsg(
                                data?.error ||
                                  "Add your API key in Settings -> AI Agent to use AI Draft."
                              );
                              return;
                            }
                            if (data?.reply) {
                              setReplyText(data.reply);
                              showToast(
                                data.demoSimulated
                                  ? "Demo AI draft inserted — add your BYOK key in Settings for live models."
                                  : "AI draft ready — review and click Send DM."
                              );
                            }
                          } catch {
                            setErrorMsg("Could not generate AI draft.");
                          } finally {
                            setDraftingAi(false);
                          }
                        }}
                        className="lg-jelly-btn inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-[#0f0f0f] px-3 py-1 font-mono text-[10px] font-bold uppercase text-white transition-colors hover:bg-[#fa0cf7] hover:text-[#0f0f0f] disabled:opacity-50"
                      >
                        {draftingAi ? (
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-3 w-3 text-[#fff100]" aria-hidden="true" />
                        )}
                        <span>{draftingAi ? "Drafting..." : "AI Draft"}</span>
                      </button>
                      <span className="hidden shrink-0 items-center gap-1 pl-1 font-mono text-[10px] font-bold uppercase text-[#525252] sm:inline-flex">
                        Quick:
                      </span>
                      {cannedReplies.map((qr, idx) => (
                        <button
                          key={`${idx}-${qr}`}
                          type="button"
                          onClick={() => setReplyText(qr)}
                          className="shrink-0 rounded-full border border-[#0f0f0f]/12 bg-[#f5f5f5] px-3 py-1 text-[11px] font-medium text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100]"
                        >
                          {qr}
                        </button>
                      ))}
                    </div>

                    <div ref={cannedEditorRef} className="relative shrink-0">
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        aria-expanded={cannedEditorOpen}
                        aria-label="Edit canned replies"
                        title="Edit canned replies"
                        onClick={handleOpenCannedEditor}
                        className="lg-jelly-btn inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-3 font-mono text-[10px] font-bold uppercase text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f]"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span className="hidden sm:inline">Edit</span>
                      </button>

                      {cannedEditorOpen && (
                        <div
                          role="dialog"
                          aria-label="Manage canned replies"
                          className="jelly-menu-panel absolute bottom-[calc(100%+8px)] right-0 z-30 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-[#0f0f0f]/15 bg-white p-3.5 shadow-[0_18px_44px_rgba(15,15,15,0.18)]"
                        >
                          <div className="mb-2.5 flex items-center justify-between gap-2">
                            <div>
                              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0f0f0f]">
                                Canned Replies
                              </p>
                              <p className="text-[11px] text-[#525252]">
                                {cannedDraft.length}/15 saved for @
                                {activeThread.accountUsername}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setCannedEditorOpen(false)}
                              aria-label="Close canned replies editor"
                              className="flex h-11 w-11 items-center justify-center rounded-full text-[#525252] hover:bg-[#f5f5f5] hover:text-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f0f0f]"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          {cannedError && (
                            <p
                              role="alert"
                              className="mb-2 rounded-xl bg-[#fef2f2] px-3 py-2 text-[11px] font-medium text-[#b91c1c]"
                            >
                              {cannedError}
                            </p>
                          )}

                          <div className="mb-2.5 flex gap-1.5">
                            <input
                              type="text"
                              maxLength={240}
                              value={newCannedText}
                              onChange={(e) => setNewCannedText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddCannedDraft();
                                }
                              }}
                              placeholder="Add a quick reply (max 240 chars)..."
                              aria-label="New canned reply text"
                              className="h-11 min-w-0 flex-1 rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] px-3 text-xs text-[#0f0f0f] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleAddCannedDraft}
                              disabled={
                                !newCannedText.trim() || cannedDraft.length >= 15
                              }
                              aria-label="Add canned reply"
                              className="lg-jelly-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0f0f0f] text-white hover:bg-[#fff100] hover:text-[#0f0f0f] disabled:opacity-40"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="no-scrollbar mb-3 max-h-52 space-y-1.5 overflow-y-auto pr-0.5">
                            {cannedDraft.length === 0 ? (
                              <p className="py-4 text-center text-xs text-[#525252]">
                                Saving an empty list restores the 4 default replies.
                              </p>
                            ) : (
                              cannedDraft.map((item, idx) => (
                                <div
                                  key={`${idx}-${item}`}
                                  className="flex items-start justify-between gap-2 rounded-xl border border-[#0f0f0f]/10 bg-[#fafafa] px-3 py-2 text-xs text-[#0f0f0f]"
                                >
                                  <span className="min-w-0 flex-1 break-words leading-snug">
                                    {item}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCannedDraft(idx)}
                                    aria-label={`Remove reply ${idx + 1}`}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#525252] hover:bg-[#fef2f2] hover:text-[#b91c1c]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              ))
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCannedDraft([...QUICK_REPLIES]);
                                setCannedError(null);
                              }}
                              className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full px-3 text-xs font-semibold text-[#525252] hover:bg-[#f5f5f5] hover:text-[#0f0f0f]"
                            >
                              Reset Defaults
                            </button>
                            <button
                              type="button"
                              disabled={cannedSaving}
                              onClick={() => void handleSaveCannedReplies()}
                              className="lg-prominent inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 font-mono text-[11px] font-bold uppercase disabled:opacity-50"
                            >
                              {cannedSaving && (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              )}
                              <span>Save Replies</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-end gap-2">
                    <textarea
                      rows={1}
                      maxLength={1000}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void handleSendReply();
                        }
                      }}
                      placeholder={`Message @${
                        activeThread.username || activeThread.igUserId
                      }...`}
                      aria-label="Reply in Instagram Direct"
                      className="min-h-[42px] flex-1 resize-none rounded-2xl border border-[#0f0f0f]/15 bg-[#f5f5f5] px-4 py-2.5 text-base leading-snug text-[#0f0f0f] placeholder:truncate placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none sm:text-sm"
                    />
                    <button
                      type="submit"
                      disabled={sending || !replyText.trim()}
                      className="lg-prominent inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 font-mono text-xs font-bold uppercase tracking-[0.04em] disabled:opacity-50"
                    >
                      {sending ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Send className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>Send DM</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#525252]">
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={autoPauseOnReply}
                        onChange={(e) => setAutoPauseOnReply(e.target.checked)}
                        style={{ accentColor: "#0f0f0f" }}
                        className="h-3.5 w-3.5 rounded"
                      />
                      <span>
                        Auto-pause bot for 30m when I reply manually
                      </span>
                    </label>
                    <span className="font-mono text-[10px]">
                      {1000 - replyText.length}
                    </span>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#0f0f0f]/12 bg-[#f5f5f5] p-3.5 text-xs text-[#404040]">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Lock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#525252]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-[#0f0f0f]">
                        Meta&apos;s 24-hour messaging window is currently closed
                      </p>
                      <p className="mt-0.5 leading-relaxed">
                        Instagram only allows manual DMs within 24 hours of a
                        follower&apos;s last comment, Story reply, or message. As
                        soon as @{activeThread.username || activeThread.igUserId}{" "}
                        interacts again, this composer unlocks automatically.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled
                    title="Disabled because Meta's 24-hour messaging window is closed for this contact"
                    className="inline-flex min-h-[44px] shrink-0 cursor-not-allowed items-center gap-1.5 rounded-full border border-[#0f0f0f]/15 bg-white/70 px-3.5 font-mono text-[10px] font-bold uppercase text-[#737373] opacity-70"
                  >
                    <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Send Automation</span>
                  </button>
                </div>
              )}
            </footer>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff100] text-[#0f0f0f]">
              <MessageSquare className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-[#0f0f0f]">
              Select a conversation
            </h2>
            <p className="mt-1 max-w-sm text-xs text-[#525252]">
              Pick any Instagram thread on the left to inspect automated DMs or
              jump in personally.
            </p>
          </div>
        )}
      </section>

      {/* 3. RIGHT CONTACT CRM INSPECTOR (Docked on 2xl+, Slide-Over on < 2xl) */}
      {activeThread && (
        <aside
          aria-label="Contact details"
          className={`min-h-0 w-[280px] shrink-0 flex-col overflow-hidden border-l border-[var(--lg-glass-border)] bg-white 2xl:w-[300px] ${
            detailsOpen
              ? "fixed inset-y-0 right-0 z-40 flex shadow-2xl 2xl:static 2xl:shadow-none"
              : "hidden 2xl:flex"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--lg-glass-border)] px-4 py-3.5">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#525252]">
              Contact Profile
            </h3>
            <button
              type="button"
              onClick={() => setDetailsOpen(false)}
              aria-label="Close contact details"
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#f5f5f5] 2xl:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 text-xs">
            <div className="flex items-center gap-3">
              <ContactAvatar
                thread={activeThread}
                sizeClass="h-12 w-12"
                textClass="text-sm"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold text-[#0f0f0f]">
                  {activeThread.name ||
                    (activeThread.username
                      ? `@${activeThread.username}`
                      : activeThread.igUserId)}
                </p>
                {activeThread.username && (
                  <a
                    href={`https://www.instagram.com/${activeThread.username.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#007257] hover:underline"
                  >
                    @{activeThread.username}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            <div className="space-y-2 rounded-2xl bg-[#f5f5f5] p-3.5">
              <div className="flex items-center gap-2 text-[#0f0f0f]">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#525252]" />
                <span className="truncate">
                  {activeThread.email || "No email captured yet"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[#0f0f0f]">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#525252]" />
                <span className="truncate font-mono">
                  {activeThread.phone || "No phone captured yet"}
                </span>
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-2.5 border-t border-[var(--lg-glass-border)] pt-4">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#525252]">
                <Tag className="h-3 w-3" aria-hidden="true" />
                Tags
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeThread.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border border-[#0f0f0f]/12 bg-[#f5f5f5] py-0.5 pl-2.5 pr-1 font-mono text-[11px] text-[#0f0f0f]"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => void handleRemoveTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="rounded-full p-0.5 hover:bg-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {activeThread.tags.length === 0 && (
                  <span className="text-[#737373]">No tags applied</span>
                )}
              </div>
              <form onSubmit={handleAddTag} className="flex gap-1.5">
                <input
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  placeholder="Add tag..."
                  maxLength={40}
                  className="h-9 min-w-0 flex-1 rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] px-3 text-xs text-[#0f0f0f] focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!tagDraft.trim()}
                  aria-label="Add tag"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0f0f0f] text-white transition-colors hover:bg-[#fa0cf7] hover:text-[#0f0f0f] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>

            {/* Internal Team Notes */}
            <form
              onSubmit={handleSaveNote}
              className="space-y-2 border-t border-[var(--lg-glass-border)] pt-4"
            >
              <label
                htmlFor="inbox-contact-note"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#525252]"
              >
                Conversation Notes
              </label>
              <textarea
                id="inbox-contact-note"
                rows={4}
                maxLength={1000}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Add private notes about this lead..."
                className="w-full resize-none rounded-2xl border border-[#0f0f0f]/15 bg-[#f5f5f5] p-3 text-xs leading-relaxed text-[#0f0f0f] focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingNote}
                className="lg-jelly-btn inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] font-mono text-[11px] font-bold uppercase text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100]"
              >
                {savingNote ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                Save Note
              </button>
            </form>
          </div>
        </aside>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0f0f0f] px-4 py-2 font-mono text-xs font-bold text-[#fff100] shadow-lg md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
