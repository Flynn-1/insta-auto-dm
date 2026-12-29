"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Film,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  MessageCircle,
  Plus,
  Redo2,
  Sparkles,
  Undo2,
  UserPlus,
  X,
} from "lucide-react";
import PhoneSimulator from "./PhoneSimulator";
import FlowCanvasView, { type FlowCanvasHandle } from "./FlowCanvasView";
import JellySelect from "@/components/ui/JellySelect";
import { getTemplateById } from "@/lib/templates";
import type {
  AutomationRuleItem,
  CarouselCardItem,
  DashboardStats,
  IgAccount,
  IgMedia,
  MatchMode,
  TriggerType,
} from "./types";

const EMPTY_CARD: CarouselCardItem = {
  title: "",
  subtitle: "",
  imageUrl: "",
  buttonTitle: "View Offer",
  buttonUrl: "https://cylrc.com",
};

function getMediaKind(item: IgMedia): "REELS" | "FEED" | "STORY" | "LIVE" {
  const product = (item.media_product_type || "").toUpperCase();
  if (product === "STORY") return "STORY";
  if (product === "LIVE") return "LIVE";
  if (
    product === "REELS" ||
    (item.media_type === "VIDEO" && product !== "FEED")
  ) {
    return "REELS";
  }
  return "FEED";
}

function splitReplies(raw?: string | null): [string, string, string] {
  const lines = (raw || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return [lines[0] || "", lines[1] || "", lines[2] || ""];
}

export default function ReelStudio() {
  const router = useRouter();
  const dmInputRef = useRef<HTMLTextAreaElement>(null);
  const appliedQueryRef = useRef(false);
  const flowHandleRef = useRef<FlowCanvasHandle | null>(null);
  const [historyState, setHistoryState] = useState({
    canUndo: false,
    canRedo: false,
  });

  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [media, setMedia] = useState<IgMedia[]>([]);
  const [rules, setRules] = useState<AutomationRuleItem[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    activeRules: 0,
    sentCount: 0,
    pendingCount: 0,
    failedCount: 0,
    totalClicks: 0,
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // ManyChat-style editor controls
  const [builderMode, setBuilderMode] = useState<"quick" | "flow">("quick");
  const [canvasTab, setCanvasTab] = useState<"preview" | "insights">("preview");
  const [showFlowPreview, setShowFlowPreview] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);

  // Rule state
  const [name, setName] = useState("Auto-DM links from comments");
  const [folder, setFolder] = useState("Lead Magnets");
  const [triggerType, setTriggerType] = useState<TriggerType>("COMMENT");
  const [mediaId, setMediaId] = useState("ALL");
  const [matchMode, setMatchMode] = useState<MatchMode>("CONTAINS");
  const [keywords, setKeywords] = useState("Link");
  const [replyLines, setReplyLines] = useState<[string, string, string]>([
    "Thanks! Please see DMs.",
    "Sent you a message! Check it out!",
    "Nice! Check your DMs!",
  ]);
  const [publicReplyEnabled, setPublicReplyEnabled] = useState(true);

  const [requireFollow, setRequireFollow] = useState(false);
  const [followPromptMessage, setFollowPromptMessage] = useState(
    "Hey there! Please follow our page first so I can send you the link, then tap below."
  );
  const [followButtonLabel, setFollowButtonLabel] =
    useState("Yes, I followed!");
  const [notFollowingMessage, setNotFollowingMessage] = useState(
    "Looks like you haven't followed yet! Tap Follow on our profile and press confirm again."
  );

  const [messageFormat, setMessageFormat] = useState<"TEXT" | "CAROUSEL">(
    "TEXT"
  );
  const [dmMessage, setDmMessage] = useState(
    "Hey {username}! I'm so happy you're here — here is the link you asked for:"
  );
  const [buttonTitle, setButtonTitle] = useState("Send me the link");
  const [buttonUrl, setButtonUrl] = useState("https://cylrc.com/resource");
  const [button2Title, setButton2Title] = useState("");
  const [button2Url, setButton2Url] = useState("");
  const [carouselCards, setCarouselCards] = useState<CarouselCardItem[]>([
    {
      title: "2026 Creator Kit",
      subtitle: "Templates, hooks & checklists",
      imageUrl: "",
      buttonTitle: "Get Kit",
      buttonUrl: "https://cylrc.com/kit",
    },
  ]);

  const [followUpEnabled, setFollowUpEnabled] = useState(false);
  const [followUpDelayHours, setFollowUpDelayHours] = useState(23);
  const [followUpMessage, setFollowUpMessage] = useState(
    "Hey {username}, just checking in — did you grab the link above?"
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
      setErrorBanner("Could not load builder data. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (!selectedAccountId) return;
    fetch(`/api/media?accountId=${encodeURIComponent(selectedAccountId)}`)
      .then((r) => (r.ok ? r.json() : { media: [] }))
      .then((d) => setMedia(d.media || []))
      .catch(() => setMedia([]));
  }, [selectedAccountId]);

  useEffect(() => {
    if (appliedQueryRef.current || loading) return;
    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");
    const templateId = params.get("template");
    const mode = params.get("mode");
    if (mode === "flow") setBuilderMode("flow");

    if (editId) {
      const target = rules.find((r) => r.id === editId);
      if (!target) {
        appliedQueryRef.current = true;
        setErrorBanner("Automation to edit was not found.");
        return;
      }
      appliedQueryRef.current = true;
      setEditingRuleId(target.id);
      setIsActive(Boolean(target.isActive));
      setSelectedAccountId(target.accountId);
      setName(target.name);
      setFolder(target.folder || "");
      setTriggerType(target.triggerType);
      setMediaId(target.mediaId || "ALL");
      setMatchMode(target.matchMode);
      setKeywords(target.keywords);
      setDmMessage(target.dmMessage);
      setButtonTitle(target.buttonTitle || "");
      setButtonUrl(target.buttonUrl || "");
      setButton2Title(target.button2Title || "");
      setButton2Url(target.button2Url || "");

      let parsedCards: CarouselCardItem[] = [];
      if (target.carouselJson) {
        try {
          const raw = JSON.parse(target.carouselJson);
          if (Array.isArray(raw)) parsedCards = raw;
        } catch {
          parsedCards = [];
        }
      }
      if (parsedCards.length > 0) {
        setMessageFormat("CAROUSEL");
        setCarouselCards(parsedCards.slice(0, 3));
        setBuilderMode("flow");
      } else {
        setMessageFormat("TEXT");
      }

      setRequireFollow(Boolean(target.requireFollow));
      if (target.followPromptMessage)
        setFollowPromptMessage(target.followPromptMessage);
      if (target.followButtonLabel)
        setFollowButtonLabel(target.followButtonLabel);
      if (target.notFollowingMessage)
        setNotFollowingMessage(target.notFollowingMessage);
      setFollowUpEnabled(Boolean(target.followUpEnabled));
      setFollowUpDelayHours(target.followUpDelayHours ?? 23);
      if (target.followUpMessage) setFollowUpMessage(target.followUpMessage);
      setPublicReplyEnabled(Boolean(target.publicReplyEnabled));
      if (target.publicReplyText) setReplyLines(splitReplies(target.publicReplyText));
      return;
    }

    const tpl = getTemplateById(templateId);
    if (tpl) {
      appliedQueryRef.current = true;
      setName(tpl.name);
      setFolder(tpl.folder);
      setTriggerType(tpl.triggerType);
      setMediaId("ALL");
      setMatchMode(tpl.matchMode);
      setKeywords(tpl.keywords);
      setPublicReplyEnabled(tpl.publicReplyEnabled);
      if (tpl.publicReplies) setReplyLines([...tpl.publicReplies]);
      setRequireFollow(tpl.requireFollow);
      setFollowPromptMessage(tpl.followPromptMessage || "");
      if (tpl.followButtonLabel) setFollowButtonLabel(tpl.followButtonLabel);
      if (tpl.notFollowingMessage)
        setNotFollowingMessage(tpl.notFollowingMessage);
      setDmMessage(tpl.dmMessage);
      setButtonTitle(tpl.buttonTitle);
      setButtonUrl(tpl.buttonUrl);
      setButton2Title(tpl.button2Title || "");
      setButton2Url(tpl.button2Url || "");
      if (tpl.messageFormat === "CAROUSEL" && tpl.carouselCards?.length) {
        setMessageFormat("CAROUSEL");
        setCarouselCards(tpl.carouselCards.slice(0, 3));
      } else {
        setMessageFormat("TEXT");
      }
      setFollowUpEnabled(Boolean(tpl.followUpEnabled));
      setFollowUpDelayHours(tpl.followUpDelayHours ?? 23);
      if (tpl.followUpMessage) setFollowUpMessage(tpl.followUpMessage);
      if (!mode) setBuilderMode(tpl.mode);
      return;
    }

    if (!mode) {
      try {
        const pref = localStorage.getItem("autodm:defaultMode");
        if (pref === "flow" || pref === "quick") setBuilderMode(pref);
      } catch {
        // ignore storage errors
      }
    }

    appliedQueryRef.current = true;
  }, [loading, rules]);

  const publicReplyText = replyLines
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");

  const insertUsername = () => {
    const el = dmInputRef.current;
    if (!el) {
      setDmMessage((prev) => `${prev} {username}`.trimStart());
      return;
    }
    const start = el.selectionStart ?? dmMessage.length;
    const end = el.selectionEnd ?? dmMessage.length;
    setDmMessage(
      dmMessage.slice(0, start) + "{username}" + dmMessage.slice(end)
    );
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + 10, start + 10);
    });
  };

  const updateCard = (
    idx: number,
    key: keyof CarouselCardItem,
    value: string
  ) => {
    setCarouselCards((prev) =>
      prev.map((card, i) => (i === idx ? { ...card, [key]: value } : card))
    );
  };

  const handleSaveRule = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorBanner(null);
    if (!selectedAccountId) {
      setErrorBanner(
        "Connect an Instagram account or create a Demo Account in Settings first."
      );
      return;
    }

    setSavingRule(true);
    try {
      const selectedMedia = media.find((m) => m.id === mediaId);
      const isLive = selectedMedia && getMediaKind(selectedMedia) === "LIVE";
      const validCards = carouselCards.filter((c) => c.title.trim());

      const payload = {
        name: name.trim() || "Untitled Automation",
        folder: folder.trim() || null,
        triggerType,
        mediaId,
        mediaCaption: selectedMedia?.caption || null,
        keywords,
        matchMode,
        dmMessage,
        buttonTitle:
          messageFormat === "TEXT" ? buttonTitle.trim() || null : null,
        buttonUrl: messageFormat === "TEXT" ? buttonUrl.trim() || null : null,
        button2Title:
          messageFormat === "TEXT" ? button2Title.trim() || null : null,
        button2Url:
          messageFormat === "TEXT" ? button2Url.trim() || null : null,
        carouselJson:
          messageFormat === "CAROUSEL" && validCards.length > 0
            ? JSON.stringify(validCards.slice(0, 3))
            : null,
        trackLinks: true,
        publicReplyEnabled:
          triggerType === "COMMENT" && !isLive && publicReplyEnabled,
        publicReplyText: publicReplyText || null,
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
        followUpEnabled,
        followUpDelayHours,
        followUpMessage: followUpEnabled
          ? followUpMessage.trim() || null
          : null,
        isActive,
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
              ...payload,
              accountId: selectedAccountId,
              mediaThumbnail: selectedMedia?.thumbnail_url || null,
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
        editingRuleId ? `Updated "${name}".` : `Saved "${name}".`
      );
      router.push("/dashboard/automations");
      router.refresh();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to save automation."
      );
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleActive = async () => {
    const next = !isActive;
    setIsActive(next);
    if (!editingRuleId) return;
    const res = await fetch(`/api/rules/${editingRuleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: next }),
    });
    if (res.ok) {
      showToast(next ? "Automation is now LIVE." : "Automation stopped.");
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

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const selectedMedia = media.find((m) => m.id === mediaId);
  const editingRule = editingRuleId
    ? rules.find((r) => r.id === editingRuleId)
    : undefined;
  const sends = editingRule?.triggerCount ?? stats.sentCount;
  const clicks = editingRule?.clicks ?? stats.totalClicks ?? 0;
  const ctrPercent = sends > 0 ? Math.round((clicks / sends) * 100) : 0;

  const hasButtons =
    messageFormat === "TEXT" && Boolean(buttonTitle.trim() && buttonUrl.trim());
  const dmCharLimit = hasButtons ? 640 : 1000;
  const dmCharsLeft = dmCharLimit - dmMessage.length;

  const pickablePosts = media.filter((item) => {
    const k = getMediaKind(item);
    return triggerType === "STORY_REPLY" ? k === "STORY" : k !== "STORY";
  });

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-[var(--lg-canvas)] text-[var(--lg-text-primary)]">
      {/* Minimal ManyChat-accurate Builder Top Bar */}
      <header className="sticky top-0 z-10 flex min-h-[56px] flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 py-2">
        {/* Left: Breadcrumb Automations > Editable Title + LIVE/STOPPED badge */}
        <div className="flex min-w-0 items-center gap-1.5">
          <Link
            href="/dashboard/automations"
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Automations</span>
          </Link>
          <span className="text-xs text-[var(--lg-text-muted)]" aria-hidden="true">
            ›
          </span>
          <input
            aria-label="Automation name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            size={Math.max(12, Math.min(32, name.length + 2))}
            className="min-w-0 rounded-md bg-transparent px-1.5 py-1 text-sm font-semibold text-[var(--lg-text-primary)] hover:bg-[var(--lg-surface-2)] focus:bg-[var(--lg-surface-2)] focus:outline-none"
          />
          <span
            className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide"
            style={
              isActive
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
            {isActive ? "LIVE" : "STOPPED"}
          </span>
        </div>

        {/* Center: Mode switcher (Quick | Flow) */}
        <div className="inline-flex rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setBuilderMode("quick")}
            className={`rounded-md px-3 py-1 transition ${
              builderMode === "quick"
                ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
            }`}
          >
            Quick Automation
          </button>
          <button
            type="button"
            onClick={() => setBuilderMode("flow")}
            className={`rounded-md px-3 py-1 transition ${
              builderMode === "flow"
                ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
            }`}
          >
            Flow Builder
          </button>
        </div>

        {/* Right: Saved status + Preview (Flow mode) + Stop/Start + Set Live CTA */}
        <div className="flex items-center gap-2">
          {builderMode === "flow" && (
            <>
              <span className="hidden items-center gap-1 text-[11px] font-medium text-[var(--lg-text-muted)] md:inline-flex">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {editingRuleId ? "Saved" : "Draft"}
              </span>
              <button
                type="button"
                disabled={!historyState.canUndo}
                onClick={() => flowHandleRef.current?.undo()}
                aria-label="Undo"
                title="Undo (Ctrl+Z)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] disabled:opacity-35"
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={!historyState.canRedo}
                onClick={() => flowHandleRef.current?.redo()}
                aria-label="Redo"
                title="Redo (Ctrl+Shift+Z)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] disabled:opacity-35"
              >
                <Redo2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setShowFlowPreview(true)}
                className="inline-flex h-8 items-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:bg-[var(--lg-surface-2)]"
              >
                Preview
              </button>
            </>
          )}
          {editingRuleId && (
            <button
              type="button"
              onClick={handleToggleActive}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold transition hover:opacity-85"
              style={
                isActive
                  ? { color: "var(--lg-negative-text)" }
                  : { color: "var(--lg-positive-text)" }
              }
            >
              {isActive ? "Stop" : "Start"}
            </button>
          )}
          <button
            type="button"
            disabled={savingRule}
            onClick={() => handleSaveRule()}
            className="lg-prominent inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold disabled:opacity-60"
          >
            {savingRule && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            {editingRuleId ? "Update" : "Set Live"}
          </button>
        </div>
      </header>

      {errorBanner && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] px-4 py-2.5 text-xs text-[var(--lg-negative-text)]"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {errorBanner}
            {!selectedAccountId && (
              <Link
                href="/dashboard/setup"
                className="font-semibold underline"
              >
                Open Settings
              </Link>
            )}
          </span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* FLOW BUILDER MODE */}
      {builderMode === "flow" ? (
        <FlowCanvasView
          triggerType={triggerType}
          setTriggerType={setTriggerType}
          mediaId={mediaId}
          setMediaId={setMediaId}
          media={media}
          mediaThumbnail={selectedMedia?.thumbnail_url}
          matchMode={matchMode}
          setMatchMode={setMatchMode}
          keywords={keywords}
          setKeywords={setKeywords}
          publicReplyEnabled={publicReplyEnabled}
          setPublicReplyEnabled={setPublicReplyEnabled}
          replyLines={replyLines}
          setReplyLines={setReplyLines}
          dmMessage={dmMessage}
          setDmMessage={setDmMessage}
          buttonTitle={buttonTitle}
          setButtonTitle={setButtonTitle}
          buttonUrl={buttonUrl}
          setButtonUrl={setButtonUrl}
          button2Title={button2Title}
          setButton2Title={setButton2Title}
          button2Url={button2Url}
          setButton2Url={setButton2Url}
          messageFormat={messageFormat}
          setMessageFormat={setMessageFormat}
          carouselCards={carouselCards}
          setCarouselCards={setCarouselCards}
          requireFollow={requireFollow}
          setRequireFollow={setRequireFollow}
          followPromptMessage={followPromptMessage}
          setFollowPromptMessage={setFollowPromptMessage}
          followButtonLabel={followButtonLabel}
          setFollowButtonLabel={setFollowButtonLabel}
          notFollowingMessage={notFollowingMessage}
          setNotFollowingMessage={setNotFollowingMessage}
          followUpEnabled={followUpEnabled}
          setFollowUpEnabled={setFollowUpEnabled}
          followUpDelayHours={followUpDelayHours}
          setFollowUpDelayHours={setFollowUpDelayHours}
          followUpMessage={followUpMessage}
          setFollowUpMessage={setFollowUpMessage}
          sends={sends}
          clicks={clicks}
          ctrPercent={ctrPercent}
          handleRef={flowHandleRef}
          onHistoryChange={setHistoryState}
        />
      ) : (
        /* 2-COLUMN QUICK AUTOMATION (ManyChat easy-builder) */
        <div className="flex min-h-[calc(100vh-56px)] flex-1 flex-col lg:flex-row">
          {/* LEFT SCROLLING CONVERSATIONAL COLUMN */}
          <form
            onSubmit={handleSaveRule}
            className="w-full shrink-0 space-y-6 overflow-y-auto border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5 lg:max-h-[calc(100vh-56px)] lg:w-[416px] lg:border-b-0 lg:border-r"
          >
            {/* Step 1: When someone... */}
            <section className="space-y-3">
              <h2 className="text-base font-bold tracking-tight">
                {triggerType === "COMMENT"
                  ? "When someone comments on"
                  : triggerType === "STORY_REPLY"
                    ? "When someone replies to"
                    : "When someone sends"}
              </h2>

              <div className="flex gap-1.5 rounded-lg bg-[var(--lg-canvas)] p-1 text-[11px] font-semibold">
                {(
                  [
                    { value: "COMMENT", label: "Post / Reel", icon: Film },
                    {
                      value: "STORY_REPLY",
                      label: "Story",
                      icon: Sparkles,
                    },
                    { value: "DM", label: "Direct DM", icon: MessageCircle },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = triggerType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setTriggerType(opt.value);
                        setMediaId("ALL");
                        if (opt.value !== "COMMENT") {
                          setPublicReplyEnabled(false);
                        }
                      }}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 transition ${
                        active
                          ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                          : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {triggerType !== "DM" && (
                <div className="space-y-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setMediaId("ALL")}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                        mediaId === "ALL"
                          ? "border-[#0084ff] bg-[#0084ff]/10 text-[var(--lg-text-primary)]"
                          : "border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-muted)]"
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      {triggerType === "STORY_REPLY"
                        ? "Any story"
                        : "Any post or reel"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (mediaId === "ALL" && pickablePosts[0]) {
                          setMediaId(pickablePosts[0].id);
                        }
                      }}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                        mediaId !== "ALL"
                          ? "border-[#0084ff] bg-[#0084ff]/10 text-[var(--lg-text-primary)]"
                          : "border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-muted)]"
                      }`}
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      Specific {triggerType === "STORY_REPLY" ? "story" : "post"}
                    </button>
                  </div>

                  {/* Inline compact thumbnail grid (ManyChat style) */}
                  {pickablePosts.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {pickablePosts.slice(0, 6).map((item) => {
                        const selected = mediaId === item.id;
                        const thumb = item.thumbnail_url || item.media_url;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setMediaId(item.id)}
                            title={item.caption || item.id}
                            aria-pressed={selected}
                            className={`relative aspect-square overflow-hidden rounded-lg border transition ${
                              selected
                                ? "border-[#0084ff] ring-2 ring-[#0084ff]/60"
                                : "border-[var(--lg-glass-border)] opacity-80 hover:opacity-100"
                            }`}
                          >
                            {thumb ? (
                              <img
                                src={thumb}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[var(--lg-surface-2)] p-1.5 text-center">
                                <Film
                                  className="h-3.5 w-3.5 text-[var(--lg-text-muted)]"
                                  aria-hidden="true"
                                />
                                <span className="line-clamp-2 text-[9px] leading-tight text-[var(--lg-text-secondary)]">
                                  {item.caption || item.id}
                                </span>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Step 2: And this comment has */}
            <section className="space-y-3">
              <h2 className="text-base font-bold tracking-tight">
                {triggerType === "COMMENT"
                  ? "And this comment has"
                  : "And the message has"}
              </h2>

              <div className="space-y-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-1">
                    <JellySelect
                      ariaLabel="Keyword match mode"
                      value={matchMode}
                      onChange={(v) => setMatchMode(v as MatchMode)}
                      triggerClassName="bg-[var(--lg-surface)] text-xs"
                      options={[
                        { value: "CONTAINS", label: "Contains" },
                        { value: "FUZZY", label: "Fuzzy" },
                        { value: "EXACT", label: "Exact" },
                        { value: "ANY", label: "Any word" },
                      ]}
                    />
                  </div>
                  <input
                    aria-label="Trigger keywords"
                    disabled={matchMode === "ANY"}
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="Enter a word or multiple"
                    className="col-span-2 h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] disabled:opacity-50"
                  />
                </div>
              </div>

              {/* 3 individual public reply inputs (exact ManyChat Easy Builder UX) */}
              {triggerType === "COMMENT" && (
                <div className="space-y-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-[var(--lg-text-primary)]">
                    <span>reply to their comments under the post</span>
                    <input
                      type="checkbox"
                      checked={publicReplyEnabled}
                      onChange={(e) => setPublicReplyEnabled(e.target.checked)}
                      style={{ accentColor: "var(--lg-accent-fill)" }}
                      className="h-4 w-4 rounded"
                    />
                  </label>
                  {publicReplyEnabled && (
                    <div className="space-y-2">
                      {[0, 1, 2].map((idx) => (
                        <input
                          key={idx}
                          aria-label={`Public comment reply ${idx + 1}`}
                          value={replyLines[idx]}
                          onChange={(e) =>
                            setReplyLines((prev) => {
                              const next: [string, string, string] = [...prev];
                              next[idx] = e.target.value;
                              return next;
                            })
                          }
                          placeholder={`Reply variation ${idx + 1}`}
                          className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)]"
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Step 3: They will get (Follow Gate / opening DM) */}
            <section className="space-y-3">
              <h2 className="text-base font-bold tracking-tight">
                They will get
              </h2>

              <div className="space-y-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <UserPlus
                      className="h-3.5 w-3.5 text-[var(--lg-accent-text)]"
                      aria-hidden="true"
                    />
                    an opening DM / Follow Gate
                  </span>
                  <input
                    type="checkbox"
                    checked={requireFollow}
                    onChange={(e) => setRequireFollow(e.target.checked)}
                    style={{ accentColor: "var(--lg-accent-fill)" }}
                    className="h-4 w-4 rounded"
                  />
                </label>

                {requireFollow ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      aria-label="Opening Follow Gate DM"
                      rows={3}
                      maxLength={640}
                      value={followPromptMessage}
                      onChange={(e) => setFollowPromptMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs leading-relaxed"
                    />
                    <input
                      aria-label="Follow Gate confirm button"
                      maxLength={20}
                      value={followButtonLabel}
                      onChange={(e) => setFollowButtonLabel(e.target.value)}
                      placeholder="Add a button label e.g Yes, I followed!"
                      className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                    />
                    <textarea
                      aria-label="Reminder if not following"
                      rows={2}
                      maxLength={640}
                      value={notFollowingMessage}
                      onChange={(e) => setNotFollowingMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs"
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-[var(--lg-text-muted)]">
                    Off — the DM with your link sends immediately. Turn on to
                    require following first.
                  </p>
                )}
              </div>
            </section>

            {/* Step 4: And then, they will get */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold tracking-tight">
                  And then, they will get
                </h2>
                <div className="inline-flex rounded-lg bg-[var(--lg-canvas)] p-0.5 text-[10px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMessageFormat("TEXT")}
                    className={`rounded-md px-2 py-1 ${
                      messageFormat === "TEXT"
                        ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                        : "text-[var(--lg-text-muted)]"
                    }`}
                  >
                    Link DM
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageFormat("CAROUSEL")}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 ${
                      messageFormat === "CAROUSEL"
                        ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                        : "text-[var(--lg-text-muted)]"
                    }`}
                  >
                    <Layers className="h-3 w-3" aria-hidden="true" />
                    Carousel
                  </button>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                {messageFormat === "TEXT" ? (
                  <>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[var(--lg-text-secondary)]">
                          a DM with a link
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono text-[10px] tabular-nums ${
                              dmCharsLeft < 40
                                ? "text-[var(--lg-negative-text)]"
                                : "text-[var(--lg-text-muted)]"
                            }`}
                          >
                            {dmCharsLeft}
                          </span>
                          <button
                            type="button"
                            onClick={insertUsername}
                            className="rounded border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--lg-text-primary)] hover:opacity-80"
                          >
                            +{"{username}"}
                          </button>
                        </div>
                      </div>
                      <textarea
                        ref={dmInputRef}
                        aria-label="Main DM message"
                        required
                        rows={3}
                        maxLength={dmCharLimit}
                        value={dmMessage}
                        onChange={(e) => setDmMessage(e.target.value)}
                        className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs leading-relaxed"
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        aria-label="Button 1 label"
                        maxLength={20}
                        value={buttonTitle}
                        onChange={(e) => setButtonTitle(e.target.value)}
                        placeholder="Button label"
                        className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <input
                        aria-label="Button 1 URL"
                        type="url"
                        value={buttonUrl}
                        onChange={(e) => setButtonUrl(e.target.value)}
                        placeholder="https://cylrc.com/link"
                        className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <input
                        aria-label="Button 2 label (optional)"
                        maxLength={20}
                        value={button2Title}
                        onChange={(e) => setButton2Title(e.target.value)}
                        placeholder="Button 2 (optional)"
                        className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <input
                        aria-label="Button 2 URL (optional)"
                        type="url"
                        value={button2Url}
                        onChange={(e) => setButton2Url(e.target.value)}
                        placeholder="https://cylrc.com/bonus"
                        className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    {triggerType === "COMMENT" && (
                      <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] leading-snug text-amber-200">
                        Meta only sends Carousels inside the 24h DM window. On a
                        direct comment reply, your fallback text + link sends
                        automatically (or switch trigger to DM / add Follow Gate
                        for live swipeable cards).
                      </p>
                    )}
                    {carouselCards.map((card, idx) => (
                      <div
                        key={idx}
                        className="space-y-2 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-2.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--lg-text-muted)]">
                          <span>CARD {idx + 1}</span>
                          {carouselCards.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setCarouselCards((p) =>
                                  p.filter((_, i) => i !== idx)
                                )
                              }
                              className="text-[var(--lg-negative-text)] hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <input
                          value={card.title}
                          maxLength={80}
                          onChange={(e) =>
                            updateCard(idx, "title", e.target.value)
                          }
                          placeholder="Card title"
                          className="h-8 w-full rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                        />
                        <input
                          value={card.subtitle}
                          maxLength={80}
                          onChange={(e) =>
                            updateCard(idx, "subtitle", e.target.value)
                          }
                          placeholder="Subtitle"
                          className="h-8 w-full rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                        />
                        <input
                          type="url"
                          value={card.imageUrl}
                          onChange={(e) =>
                            updateCard(idx, "imageUrl", e.target.value)
                          }
                          placeholder="Image URL (optional)"
                          className="h-8 w-full rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={card.buttonTitle}
                            maxLength={20}
                            onChange={(e) =>
                              updateCard(idx, "buttonTitle", e.target.value)
                            }
                            placeholder="Button"
                            className="h-8 rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                          />
                          <input
                            type="url"
                            value={card.buttonUrl}
                            onChange={(e) =>
                              updateCard(idx, "buttonUrl", e.target.value)
                            }
                            placeholder="https://..."
                            className="h-8 rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                    {carouselCards.length < 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCarouselCards((p) => [...p, { ...EMPTY_CARD }])
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add card ({carouselCards.length}/3)
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Optional 23h Follow-Up Nudge */}
              <div className="space-y-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock
                      className="h-3.5 w-3.5 text-[var(--lg-accent-text)]"
                      aria-hidden="true"
                    />
                    Follow-up nudge (within 24h)
                  </span>
                  <input
                    type="checkbox"
                    checked={followUpEnabled}
                    onChange={(e) => setFollowUpEnabled(e.target.checked)}
                    style={{ accentColor: "var(--lg-accent-fill)" }}
                    className="h-4 w-4 rounded"
                  />
                </label>
                {followUpEnabled && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-2 text-xs text-[var(--lg-text-muted)]">
                      <span>Send after</span>
                      <input
                        type="number"
                        min={1}
                        max={23}
                        value={followUpDelayHours}
                        onChange={(e) =>
                          setFollowUpDelayHours(
                            Math.min(23, Math.max(1, Number(e.target.value) || 1))
                          )
                        }
                        className="h-7 w-14 rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-center font-mono text-xs text-[var(--lg-text-primary)]"
                      />
                      <span>hour(s)</span>
                    </div>
                    <textarea
                      rows={2}
                      maxLength={640}
                      value={followUpMessage}
                      onChange={(e) => setFollowUpMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Folder organization tucked neatly */}
              <div className="pt-1">
                <label
                  htmlFor="mc-folder"
                  className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]"
                >
                  Folder (optional)
                </label>
                <input
                  id="mc-folder"
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                  placeholder="Lead Magnets, Offers..."
                  className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-3 text-xs"
                />
              </div>
            </section>
          </form>

          {/* RIGHT FULL CANVAS: Insights | Preview underline tabs */}
          <div className="flex min-w-0 flex-1 flex-col bg-[var(--lg-canvas)]">
            <div className="flex items-center gap-6 border-b border-[var(--lg-glass-border)] px-6">
              {(
                [
                  { value: "insights", label: "Insights" },
                  { value: "preview", label: "Preview" },
                ] as const
              ).map((tab) => {
                const active = canvasTab === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setCanvasTab(tab.value)}
                    className={`border-b-2 py-3 text-xs font-semibold transition ${
                      active
                        ? "border-[#0084ff] text-[var(--lg-text-primary)]"
                        : "border-transparent text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {canvasTab === "insights" ? (
              <div className="space-y-5 p-6">
                <h2 className="text-base font-bold">Key metrics</h2>

                {sends === 0 && (
                  <div className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-5 py-4 text-center">
                    <p className="text-sm font-semibold">
                      No data to show... yet!
                    </p>
                    <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
                      Test your keyword inside the Preview tab or comment on
                      your live post to start collecting stats.
                    </p>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <InsightCard label="Sends" value={`${sends}`} />
                  <InsightCard label="Clicks" value={`${clicks}`} />
                  <InsightCard
                    label="CTR"
                    value={sends > 0 ? `${ctrPercent}%` : "0%"}
                  />
                  <InsightCard
                    label="Pending"
                    value={`${stats.pendingCount}`}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center p-6 lg:p-10">
                <PhoneSimulator
                  username={selectedAccount?.username || "your_account"}
                  triggerType={triggerType}
                  mediaCaption={
                    selectedMedia?.caption ||
                    (triggerType === "DM"
                      ? "Incoming direct messages"
                      : triggerType === "STORY_REPLY"
                        ? "Replies to active Stories"
                        : "All Posts & Reels")
                  }
                  mediaThumbnail={selectedMedia?.thumbnail_url || undefined}
                  matchMode={matchMode}
                  keywords={keywords}
                  dmMessage={dmMessage}
                  buttonTitle={buttonTitle}
                  buttonUrl={buttonUrl}
                  button2Title={button2Title}
                  button2Url={button2Url}
                  messageFormat={messageFormat}
                  carouselCards={carouselCards}
                  requireFollow={requireFollow}
                  followPromptMessage={followPromptMessage}
                  followButtonLabel={followButtonLabel}
                  followUpEnabled={followUpEnabled}
                  followUpDelayHours={followUpDelayHours}
                  followUpMessage={followUpMessage}
                  publicReplyEnabled={publicReplyEnabled}
                  publicReplyText={publicReplyText}
                  ctrPercent={ctrPercent}
                  canSimulateLive={Boolean(selectedAccountId && rules.length > 0)}
                  onSimulateComment={handleSimulateComment}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {showFlowPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Flow Preview"
          onClick={() => setShowFlowPreview(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-[#1a1a1c] px-8 py-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowFlowPreview(false)}
              aria-label="Close preview"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <PhoneSimulator
              username={selectedAccount?.username || "your_account"}
              triggerType={triggerType}
              mediaCaption={
                selectedMedia?.caption ||
                (triggerType === "DM"
                  ? "Incoming direct messages"
                  : triggerType === "STORY_REPLY"
                    ? "Replies to active Stories"
                    : "All Posts & Reels")
              }
              mediaThumbnail={selectedMedia?.thumbnail_url || undefined}
              matchMode={matchMode}
              keywords={keywords}
              dmMessage={dmMessage}
              buttonTitle={buttonTitle}
              buttonUrl={buttonUrl}
              button2Title={button2Title}
              button2Url={button2Url}
              messageFormat={messageFormat}
              carouselCards={carouselCards}
              requireFollow={requireFollow}
              followPromptMessage={followPromptMessage}
              followButtonLabel={followButtonLabel}
              followUpEnabled={followUpEnabled}
              followUpDelayHours={followUpDelayHours}
              followUpMessage={followUpMessage}
              publicReplyEnabled={publicReplyEnabled}
              publicReplyText={publicReplyText}
              ctrPercent={ctrPercent}
              canSimulateLive={Boolean(selectedAccountId && rules.length > 0)}
              onSimulateComment={handleSimulateComment}
            />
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

function InsightCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5">
      <p className="text-xs font-medium text-[var(--lg-text-muted)]">{label}</p>
      <p className="mt-4 font-mono text-2xl font-bold tabular-nums text-[var(--lg-text-primary)]">
        {value}
      </p>
    </div>
  );
}
