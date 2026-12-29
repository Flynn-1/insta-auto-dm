"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Check,
  Clock,
  Film,
  Globe,
  Image as ImageIcon,
  Instagram,
  Layers,
  Loader2,
  MessageCircle,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  UserPlus,
} from "lucide-react";
import PhoneSimulator from "./PhoneSimulator";
import JellySelect from "@/components/ui/JellySelect";
import JellyTabs from "@/components/ui/JellyTabs";
import type {
  AutomationRuleItem,
  CarouselCardItem,
  DashboardStats,
  IgAccount,
  IgMedia,
  MatchMode,
  TriggerType,
} from "./types";

type MediaFilter = "ALL" | "REELS" | "FEED" | "STORY" | "LIVE" | "DM";

const EMPTY_CARD: CarouselCardItem = {
  title: "",
  subtitle: "",
  imageUrl: "",
  buttonTitle: "View Offer",
  buttonUrl: "https://cylrc.com",
};

const TEMPLATE_PRESETS: Record<
  string,
  {
    name: string;
    folder: string;
    triggerType: TriggerType;
    matchMode: MatchMode;
    keywords: string;
    requireFollow: boolean;
    publicReplyEnabled: boolean;
    dmMessage?: string;
    buttonTitle?: string;
  }
> = {
  "comment-link": {
    name: "Auto-DM links from comments",
    folder: "Lead Magnets",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "link, guide, send",
    requireFollow: false,
    publicReplyEnabled: true,
  },
  "follow-gate": {
    name: "Follow-Gated Freebie",
    folder: "Growth",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "kit, template, send",
    requireFollow: true,
    publicReplyEnabled: true,
  },
  "story-reply": {
    name: "Story Flash Offer",
    folder: "Offers",
    triggerType: "STORY_REPLY",
    matchMode: "CONTAINS",
    keywords: "save, offer, deal",
    requireFollow: false,
    publicReplyEnabled: false,
    dmMessage: "Hey {username}! Use code SAVE20 before midnight:",
    buttonTitle: "Claim 20% Off",
  },
  "dm-keyword": {
    name: "DM Pricing Reply",
    folder: "Inbox",
    triggerType: "DM",
    matchMode: "FUZZY",
    keywords: "price, pricing, rate",
    requireFollow: false,
    publicReplyEnabled: false,
    dmMessage: "Thanks for reaching out, {username}! Here are our packages:",
    buttonTitle: "View Packages",
  },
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

function MediaIcon({ kind }: { kind: "REELS" | "FEED" | "STORY" | "LIVE" }) {
  if (kind === "REELS") return <Film className="h-4 w-4" aria-hidden="true" />;
  if (kind === "STORY")
    return <Sparkles className="h-4 w-4" aria-hidden="true" />;
  if (kind === "LIVE") return <Radio className="h-4 w-4" aria-hidden="true" />;
  return <ImageIcon className="h-4 w-4" aria-hidden="true" />;
}

export default function ReelStudio() {
  const router = useRouter();
  const dmInputRef = useRef<HTMLTextAreaElement>(null);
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

  // Picker state
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const appliedQueryRef = useRef(false);

  // Connected flow builder state
  const [name, setName] = useState("Reel Link Drop");
  const [folder, setFolder] = useState("Lead Magnets");
  const [triggerType, setTriggerType] = useState<TriggerType>("COMMENT");
  const [mediaId, setMediaId] = useState("ALL");
  const [matchMode, setMatchMode] = useState<MatchMode>("CONTAINS");
  const [keywords, setKeywords] = useState("link, guide, send");
  const [messageFormat, setMessageFormat] = useState<"TEXT" | "CAROUSEL">(
    "TEXT"
  );
  const [dmMessage, setDmMessage] = useState(
    "Hey {username}! Thanks for commenting. Here is the link you asked for:"
  );
  const [buttonTitle, setButtonTitle] = useState("Open Link");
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
  const [requireFollow, setRequireFollow] = useState(false);
  const [followPromptMessage, setFollowPromptMessage] = useState(
    "Hey {username}! Please follow our page first so I can send you the link, then tap below."
  );
  const [followButtonLabel, setFollowButtonLabel] =
    useState("Yes, I followed!");
  const [notFollowingMessage, setNotFollowingMessage] = useState(
    "Looks like you haven't followed yet! Tap Follow on our profile and press confirm again."
  );
  const [followUpEnabled, setFollowUpEnabled] = useState(false);
  const [followUpDelayHours, setFollowUpDelayHours] = useState(23);
  const [followUpMessage, setFollowUpMessage] = useState(
    "Hey {username}, just checking in — did you grab the link above?"
  );
  const [publicReplyEnabled, setPublicReplyEnabled] = useState(true);
  const [publicReplyText, setPublicReplyText] = useState(
    "Just sent it to your DMs!\nCheck your message requests!\nSent you the link!"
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

  useEffect(() => {
    if (appliedQueryRef.current || loading) return;
    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");
    const templateId = params.get("template");

    if (editId) {
      const target = rules.find((r) => r.id === editId);
      if (!target) {
        appliedQueryRef.current = true;
        setErrorBanner("Automation to edit was not found.");
        return;
      }
      appliedQueryRef.current = true;
      setEditingRuleId(target.id);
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
      if (target.publicReplyText) setPublicReplyText(target.publicReplyText);
      return;
    }

    if (templateId && TEMPLATE_PRESETS[templateId]) {
      const preset = TEMPLATE_PRESETS[templateId];
      appliedQueryRef.current = true;
      setName(preset.name);
      setFolder(preset.folder);
      setTriggerType(preset.triggerType);
      setMediaId("ALL");
      setMatchMode(preset.matchMode);
      setKeywords(preset.keywords);
      setRequireFollow(preset.requireFollow);
      setPublicReplyEnabled(preset.publicReplyEnabled);
      if (preset.dmMessage) setDmMessage(preset.dmMessage);
      if (preset.buttonTitle) setButtonTitle(preset.buttonTitle);
      if (preset.triggerType === "DM") setMediaFilter("DM");
      if (preset.triggerType === "STORY_REPLY") setMediaFilter("STORY");
      return;
    }

    appliedQueryRef.current = true;
  }, [loading, rules]);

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
      if (kind === "LIVE") setPublicReplyEnabled(false);
    }
  };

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
      const validCards = carouselCards.filter((c) => c.title.trim());

      const payload = {
        name,
        folder: folder.trim() || null,
        triggerType,
        mediaId,
        mediaCaption: selectedMedia?.caption || null,
        keywords,
        matchMode,
        dmMessage,
        buttonTitle: messageFormat === "TEXT" ? buttonTitle.trim() || null : null,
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
        followUpEnabled,
        followUpDelayHours,
        followUpMessage: followUpEnabled
          ? followUpMessage.trim() || null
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
              ...payload,
              accountId: selectedAccountId,
              mediaThumbnail: selectedMedia?.thumbnail_url || null,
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
        editingRuleId ? `Updated "${name}".` : `Activated "${name}".`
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
  const hasButtons =
    messageFormat === "TEXT" && Boolean(buttonTitle.trim() && buttonUrl.trim());
  const dmCharLimit = hasButtons ? 640 : 1000;
  const dmCharsLeft = dmCharLimit - dmMessage.length;
  const totalTriggers = rules.reduce((sum, r) => sum + r.triggerCount, 0);
  const overallCtr =
    totalTriggers > 0
      ? Math.round(((stats.totalClicks || 0) / totalTriggers) * 100)
      : 0;

  const countRulesFor = (mId: string, tType?: TriggerType) =>
    rules.filter(
      (r) =>
        r.isActive && r.mediaId === mId && (!tType || r.triggerType === tType)
    ).length;

  return (
    <div className="space-y-5 text-[var(--lg-text-primary)]">
      {/* Slim studio toolbar + inline telemetry line */}
      <div className="flex flex-col gap-3 border-b border-[var(--lg-glass-border)] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/dashboard/automations"
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to My Automations
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em]">
              {editingRuleId ? "Edit Automation" : "New Automation"}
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
                {stats.totalClicks || 0}
              </strong>{" "}
              clicks ({overallCtr}% CTR)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/analytics"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] md:hidden"
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Stats
          </Link>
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
        {/* LEFT PANE: Content Picker */}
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

          <div className="max-h-[420px] space-y-1 overflow-y-auto p-2 lg:max-h-[680px]">
            {(mediaFilter === "ALL" ||
              mediaFilter === "REELS" ||
              mediaFilter === "FEED") && (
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

            {filteredMedia.map((item) => {
              const kind = getMediaKind(item);
              const thumb = item.thumbnail_url || item.media_url;
              return (
                <PickerRow
                  key={item.id}
                  selected={mediaId === item.id}
                  icon={<MediaIcon kind={kind} />}
                  thumbnailUrl={thumb}
                  badge={
                    kind === "FEED" ? "POST" : kind === "REELS" ? "REEL" : kind
                  }
                  title={item.caption || `Untitled ${kind.toLowerCase()}`}
                  meta={item.id}
                  activeCount={countRulesFor(item.id)}
                  onClick={() => selectMediaItem(item)}
                />
              );
            })}
          </div>
        </section>

        {/* CENTER PANE: Connected Flow Pipeline */}
        <form
          onSubmit={handleSaveRule}
          className="space-y-4 lg:col-span-8 xl:col-span-5"
        >
          <div className="relative space-y-3 pl-5">
            <span
              aria-hidden="true"
              className="absolute bottom-8 left-[9px] top-4 w-px bg-[var(--lg-glass-border)]"
            />

            {/* Node 1: Trigger, Folder & Keywords */}
            <section className="lg-squircle-inner lg-surface-card relative p-4 sm:p-5">
              <span
                aria-hidden="true"
                className="absolute -left-[15px] top-6 h-2.5 w-2.5 rounded-full bg-[var(--lg-accent-fill)]"
              />
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                2. Trigger, Folder &amp; Keywords
              </h2>

              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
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
                      className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wb-folder"
                      className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Folder (optional)
                    </label>
                    <input
                      id="wb-folder"
                      value={folder}
                      onChange={(e) => setFolder(e.target.value)}
                      placeholder="Lead Magnets, Offers..."
                      className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)]"
                    />
                  </div>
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
                        { value: "FUZZY", label: "Fuzzy (typo-safe)" },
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
                      className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Node 2: Private Reply — Text+Buttons OR Carousel Cards */}
            <section className="lg-squircle-inner lg-surface-card relative p-4 sm:p-5">
              <span
                aria-hidden="true"
                className="absolute -left-[15px] top-6 h-2.5 w-2.5 rounded-full bg-[var(--lg-accent-fill)]"
              />
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                  3. Private Reply
                </h2>
                <div className="inline-flex rounded-lg bg-[var(--lg-surface-2)] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMessageFormat("TEXT")}
                    className={`rounded-md px-2.5 py-1 transition ${
                      messageFormat === "TEXT"
                        ? "bg-[var(--lg-surface)] text-[var(--lg-text-primary)] shadow-sm"
                        : "text-[var(--lg-text-muted)]"
                    }`}
                  >
                    Text + Buttons
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageFormat("CAROUSEL")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                      messageFormat === "CAROUSEL"
                        ? "bg-[var(--lg-surface)] text-[var(--lg-text-primary)] shadow-sm"
                        : "text-[var(--lg-text-muted)]"
                    }`}
                  >
                    <Layers className="h-3 w-3" aria-hidden="true" />
                    Carousel (3)
                  </button>
                </div>
              </div>

              {messageFormat === "TEXT" ? (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="wb-dm"
                        className="text-xs font-semibold text-[var(--lg-text-secondary)]"
                      >
                        DM message
                      </label>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-[10px] tabular-nums ${
                            dmCharsLeft < 40
                              ? "text-[var(--lg-negative-text)]"
                              : "text-[var(--lg-text-muted)]"
                          }`}
                        >
                          {dmCharsLeft} left
                        </span>
                        <button
                          type="button"
                          onClick={insertUsername}
                          className="rounded border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--lg-text-primary)] hover:opacity-80"
                        >
                          + {"{username}"}
                        </button>
                      </div>
                    </div>
                    <textarea
                      ref={dmInputRef}
                      id="wb-dm"
                      required
                      rows={3}
                      maxLength={dmCharLimit}
                      value={dmMessage}
                      onChange={(e) => setDmMessage(e.target.value)}
                      className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--lg-text-primary)]"
                    />
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      aria-label="Button 1 label"
                      maxLength={20}
                      value={buttonTitle}
                      onChange={(e) => setButtonTitle(e.target.value)}
                      placeholder="Button 1 label"
                      className="h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)]"
                    />
                    <input
                      aria-label="Button 1 URL"
                      type="url"
                      value={buttonUrl}
                      onChange={(e) => setButtonUrl(e.target.value)}
                      placeholder="https://cylrc.com/link"
                      className="h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)]"
                    />
                    <input
                      aria-label="Button 2 label (optional)"
                      maxLength={20}
                      value={button2Title}
                      onChange={(e) => setButton2Title(e.target.value)}
                      placeholder="Button 2 label (optional)"
                      className="h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)]"
                    />
                    <input
                      aria-label="Button 2 URL (optional)"
                      type="url"
                      value={button2Url}
                      onChange={(e) => setButton2Url(e.target.value)}
                      placeholder="https://cylrc.com/bonus"
                      className="h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)]"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-[var(--lg-text-muted)]">
                    Horizontal product gallery (up to 3 cards). Best for DM,
                    Story, or post-Follow-Gate messages.
                  </p>
                  {carouselCards.map((card, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-semibold uppercase text-[var(--lg-text-muted)]">
                          Card {idx + 1}
                        </span>
                        {carouselCards.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setCarouselCards((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="text-[11px] font-semibold text-[var(--lg-negative-text)] hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        aria-label={`Card ${idx + 1} title`}
                        value={card.title}
                        maxLength={80}
                        onChange={(e) =>
                          updateCard(idx, "title", e.target.value)
                        }
                        placeholder="Card title"
                        className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <input
                        aria-label={`Card ${idx + 1} subtitle`}
                        value={card.subtitle}
                        maxLength={80}
                        onChange={(e) =>
                          updateCard(idx, "subtitle", e.target.value)
                        }
                        placeholder="Short description"
                        className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <input
                        aria-label={`Card ${idx + 1} image URL`}
                        type="url"
                        value={card.imageUrl}
                        onChange={(e) =>
                          updateCard(idx, "imageUrl", e.target.value)
                        }
                        placeholder="https://... image URL (optional)"
                        className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          aria-label={`Card ${idx + 1} button label`}
                          maxLength={20}
                          value={card.buttonTitle}
                          onChange={(e) =>
                            updateCard(idx, "buttonTitle", e.target.value)
                          }
                          placeholder="Buy Now"
                          className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                        />
                        <input
                          aria-label={`Card ${idx + 1} button URL`}
                          type="url"
                          value={card.buttonUrl}
                          onChange={(e) =>
                            updateCard(idx, "buttonUrl", e.target.value)
                          }
                          placeholder="https://cylrc.com/product"
                          className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                  {carouselCards.length < 3 && (
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselCards((prev) => [
                          ...prev,
                          { ...EMPTY_CARD },
                        ])
                      }
                      className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add card ({carouselCards.length}/3)
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Node 3: Follow Gate + 23h Follow-Up + Rotating Public Replies */}
            <section className="lg-squircle-inner lg-surface-card relative space-y-3 p-4 sm:p-5">
              <span
                aria-hidden="true"
                className="absolute -left-[15px] top-6 h-2.5 w-2.5 rounded-full bg-[var(--lg-text-muted)]"
              />

              {/* Follow Gate */}
              <div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--lg-text-primary)]">
                  <input
                    type="checkbox"
                    checked={requireFollow}
                    onChange={(e) => setRequireFollow(e.target.checked)}
                    style={{ accentColor: "var(--lg-accent-fill)" }}
                    className="h-4 w-4 rounded"
                  />
                  <UserPlus className="h-3.5 w-3.5 text-[var(--lg-accent-text)]" aria-hidden="true" />
                  Follow Gate (verify follow before sending link)
                </label>
                {requireFollow && (
                  <div className="mt-2.5 space-y-2 rounded-xl bg-[var(--lg-surface-2)] p-3">
                    <textarea
                      aria-label="Ask to follow DM"
                      rows={2}
                      maxLength={640}
                      value={followPromptMessage}
                      onChange={(e) => setFollowPromptMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs"
                    />
                    <input
                      aria-label="Verify button label"
                      maxLength={20}
                      value={followButtonLabel}
                      onChange={(e) => setFollowButtonLabel(e.target.value)}
                      placeholder="Yes, I followed!"
                      className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                    />
                    <textarea
                      aria-label="Not following reminder"
                      rows={2}
                      maxLength={640}
                      value={notFollowingMessage}
                      onChange={(e) => setNotFollowingMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>

              {/* 23h Follow-Up Nudge */}
              <div className="border-t border-[var(--lg-glass-border)] pt-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--lg-text-primary)]">
                  <input
                    type="checkbox"
                    checked={followUpEnabled}
                    onChange={(e) => setFollowUpEnabled(e.target.checked)}
                    style={{ accentColor: "var(--lg-accent-fill)" }}
                    className="h-4 w-4 rounded"
                  />
                  <Clock className="h-3.5 w-3.5 text-[var(--lg-accent-text)]" aria-hidden="true" />
                  23h Follow-Up Nudge (inside Meta&apos;s 24h window)
                </label>
                {followUpEnabled && (
                  <div className="mt-2.5 space-y-2 rounded-xl bg-[var(--lg-surface-2)] p-3">
                    <div className="flex items-center gap-2 text-xs">
                      <label htmlFor="wb-followup-delay" className="text-[var(--lg-text-muted)]">
                        Send after
                      </label>
                      <input
                        id="wb-followup-delay"
                        type="number"
                        min={1}
                        max={23}
                        value={followUpDelayHours}
                        onChange={(e) =>
                          setFollowUpDelayHours(
                            Math.min(23, Math.max(1, Number(e.target.value) || 1))
                          )
                        }
                        className="h-8 w-16 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-center font-mono text-xs tabular-nums"
                      />
                      <span className="text-[var(--lg-text-muted)]">hour(s)</span>
                    </div>
                    <textarea
                      aria-label="Follow-up nudge message"
                      rows={2}
                      maxLength={640}
                      value={followUpMessage}
                      onChange={(e) => setFollowUpMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Rotating Public Replies */}
              {triggerType === "COMMENT" && !isLiveSelected && (
                <div className="border-t border-[var(--lg-glass-border)] pt-3">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--lg-text-primary)]">
                    <input
                      type="checkbox"
                      checked={publicReplyEnabled}
                      onChange={(e) => setPublicReplyEnabled(e.target.checked)}
                      style={{ accentColor: "var(--lg-accent-fill)" }}
                      className="h-4 w-4 rounded"
                    />
                    Rotate public comment replies (1 per line)
                  </label>
                  {publicReplyEnabled && (
                    <textarea
                      aria-label="Public comment reply variations"
                      rows={2}
                      value={publicReplyText}
                      onChange={(e) => setPublicReplyText(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-2 text-xs text-[var(--lg-text-primary)]"
                    />
                  )}
                </div>
              )}
            </section>

            <button
              type="submit"
              disabled={savingRule}
              className="lg-prominent inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-60"
            >
              {savingRule ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {editingRuleId ? "Updating..." : "Activating..."}
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  {editingRuleId
                    ? "Update automation"
                    : "Save & activate automation"}
                </>
              )}
            </button>
          </div>
        </form>

        {/* RIGHT PANE: Sticky 3-Stage Phone Simulator */}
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
            publicReplyEnabled={publicReplyEnabled && !isLiveSelected}
            publicReplyText={publicReplyText}
            ctrPercent={overallCtr}
            canSimulateLive={Boolean(selectedAccountId && rules.length > 0)}
            onSimulateComment={handleSimulateComment}
          />
        </div>
      </div>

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
