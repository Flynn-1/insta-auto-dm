"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  Home,
  Image as ImageIcon,
  Link2,
  Loader2,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Phone,
  Play,
  Plus,
  Search,
  Send,
  Smile,
  Sparkles,
  Sticker,
  Video,
} from "lucide-react";
import JellyTabs from "@/components/ui/JellyTabs";
import type { CarouselCardItem, MatchMode, TriggerType } from "./types";

interface PhoneSimulatorProps {
  username: string;
  triggerType: TriggerType;
  mediaProductType?: string;
  mediaCaption: string;
  mediaThumbnail?: string;
  matchMode: MatchMode;
  keywords: string;
  dmMessage: string;
  buttonTitle: string;
  buttonUrl: string;
  button2Title?: string;
  button2Url?: string;
  messageFormat?: "TEXT" | "CAROUSEL";
  carouselCards?: CarouselCardItem[];
  requireFollow?: boolean;
  followPromptMessage?: string;
  followButtonLabel?: string;
  followUpEnabled?: boolean;
  followUpDelayHours?: number;
  followUpMessage?: string;
  publicReplyEnabled: boolean;
  publicReplyText: string;
  ctrPercent?: number;
  canSimulateLive: boolean;
  onSimulateComment: (text: string) => Promise<{
    matched: boolean;
    status?: string;
  }>;
}

interface SimEntry {
  id: string;
  text: string;
  matched: boolean;
  status?: string;
}

const QUICK_EMOJIS = ["❤️", "🙌", "🔥", "👏", "😢", "😍", "😮", "😂"] as const;

export default function PhoneSimulator({
  username,
  triggerType,
  mediaProductType,
  mediaCaption,
  mediaThumbnail,
  matchMode,
  keywords,
  dmMessage,
  buttonTitle,
  buttonUrl,
  button2Title,
  button2Url,
  messageFormat = "TEXT",
  carouselCards = [],
  requireFollow = false,
  followPromptMessage = "",
  followButtonLabel = "Yes, I followed!",
  followUpEnabled = false,
  followUpDelayHours = 23,
  followUpMessage = "",
  publicReplyEnabled,
  publicReplyText,
  canSimulateLive,
  onSimulateComment,
}: PhoneSimulatorProps) {
  const normalizedProductType =
    triggerType === "STORY_REPLY" ||
    mediaProductType?.toUpperCase() === "STORY"
      ? "STORY"
      : mediaProductType?.toUpperCase() === "FEED"
        ? "FEED"
        : "REELS";

  const [view, setView] = useState<"post" | "comments" | "dm">(
    triggerType === "DM" ? "dm" : "post"
  );
  const [stageFormat, setStageFormat] = useState<"reel" | "feed">(
    normalizedProductType === "FEED" ? "feed" : "reel"
  );
  const [postLiked, setPostLiked] = useState(false);
  const [postSaved, setPostSaved] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [entries, setEntries] = useState<SimEntry[]>([]);
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const [showDefaultReply, setShowDefaultReply] = useState(true);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (normalizedProductType === "FEED") {
      setStageFormat("feed");
    } else if (normalizedProductType === "REELS") {
      setStageFormat("reel");
    }
  }, [normalizedProductType]);

  const toggleLike = (id: string) => {
    setLikedComments((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const appendEmoji = (emoji: string) => {
    setDraft((prev) => `${prev}${emoji}`);
    commentInputRef.current?.focus();
  };

  const latestMatch = [...entries].reverse().find((e) => e.matched);
  const firstPublicReply =
    publicReplyText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(Boolean) || "Just sent it to your DMs!";

  const interpolate = (text: string) =>
    text.replace(/\{username\}/gi, username || "you");

  const validCards = carouselCards.filter((c) => c.title.trim());
  const visibleCards = validCards.slice(0, 3);
  const clampedCardIndex = Math.min(
    activeCardIndex,
    Math.max(0, visibleCards.length - 1)
  );
  const firstKeyword = (keywords.split(",")[0] || "LINK").trim();

  const scrollToCard = (idx: number) => {
    const bounded = Math.max(0, Math.min(idx, visibleCards.length - 1));
    setActiveCardIndex(bounded);
    const container = carouselRef.current;
    const child = container?.children[bounded] as HTMLElement | undefined;
    if (!container || !child) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targetLeft =
      child.offsetLeft - (container.clientWidth - child.clientWidth) / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  const handleCarouselScroll = () => {
    const container = carouselRef.current;
    if (!container || visibleCards.length <= 1) return;
    const center = container.scrollLeft + container.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < container.children.length; i++) {
      const child = container.children[i] as HTMLElement;
      const childCenter = child.offsetLeft + child.clientWidth / 2;
      const dist = Math.abs(childCenter - center);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }
    setActiveCardIndex(closestIdx);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;

    setSending(true);
    try {
      const result = canSimulateLive
        ? await onSimulateComment(text)
        : { matched: true, status: "PREVIEW" };

      setEntries((prev) => [
        ...prev.slice(-2),
        {
          id: `${Date.now()}`,
          text,
          matched: result.matched,
          status: result.status,
        },
      ]);
      setDraft("");
      setView(result.matched ? "dm" : "comments");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      aria-label="Instagram mobile preview"
      className="flex h-full max-h-full w-full min-h-0 min-w-0 flex-col items-center justify-center gap-2.5 sm:gap-3"
    >
      {/* Fluid iPhone bezel: scales proportionally to viewport & parent stage without overflow */}
      <div className="relative flex aspect-[9/18.6] h-[clamp(390px,calc(100svh-208px),588px)] max-h-full w-auto min-h-0 min-w-[208px] max-w-[min(296px,88vw,100%)] shrink flex-col overflow-hidden rounded-[36px] border-[6px] border-[#3d3d40] bg-[#000000] text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:rounded-[40px] sm:border-[7px]">
        {/* Status bar + Dynamic Island */}
        <div className="flex shrink-0 items-center justify-between px-5 pb-1 pt-2 text-[10px] font-semibold sm:px-6 sm:pb-1.5 sm:pt-2.5">
          <span>5:38</span>
          <span
            aria-hidden="true"
            className="h-4 w-16 rounded-full bg-[#1a1a1c]"
          />
          <span className="flex items-center gap-1 opacity-85">
            <span className="inline-block h-2 w-3.5 rounded-[2px] border border-white/70 p-[1px]">
              <span className="block h-full w-4/5 bg-white" />
            </span>
          </span>
        </div>

        {/* STAGE 1: REEL OR FEED POST */}
        {view === "post" &&
          (stageFormat === "reel" || normalizedProductType === "STORY" ? (
            <div className="flex min-h-0 flex-1 flex-col bg-black">
              {/* Full-bleed 9:16 vertical Reel / Story stage */}
              <div className="relative min-h-0 flex-1 overflow-hidden bg-[#121329]">
                {mediaThumbnail ? (
                  <>
                    <img
                      src={mediaThumbnail}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/75"
                    />
                  </>
                ) : (
                  <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#3b3f8c] via-[#2b2d63] to-[#121329] px-4 pb-24 pt-10 text-center">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/75"
                    />
                    <div className="relative z-10 flex flex-col items-center gap-2.5">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-sm">
                        {normalizedProductType === "STORY" ? (
                          <ImageIcon className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Play
                            className="ml-0.5 h-5 w-5 fill-current"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <div className="inline-flex max-w-[180px] items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-2.5 py-1 text-[9.5px] font-medium text-white">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#4ade80]" />
                        <span className="truncate">
                          {normalizedProductType === "STORY" ? "Reply" : "Comment"}{" "}
                          &ldquo;{matchMode === "ANY" ? "anything" : firstKeyword}&rdquo;
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Top floating overlay */}
                <div className="absolute inset-x-3 top-2 z-10 flex items-center justify-between">
                  <span className="text-[13px] font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                    {normalizedProductType === "STORY" ? "Story" : "Reels"}
                  </span>
                  <Camera
                    className="h-4 w-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
                    aria-hidden="true"
                  />
                </div>

                {/* Right floating vertical action rail */}
                <div className="absolute bottom-3 right-2.5 z-10 flex flex-col items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPostLiked((prev) => !prev)}
                    aria-label={postLiked ? "Unlike reel" : "Like reel"}
                    aria-pressed={postLiked}
                    className="flex flex-col items-center gap-0.5 rounded text-white transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                  >
                    <Heart
                      className={`h-4 w-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] transition-transform active:scale-90 ${
                        postLiked ? "fill-[#ff3040] text-[#ff3040]" : "text-white"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-[8.5px] font-semibold tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                      {postLiked ? "81.6K" : "81.5K"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setView("comments")}
                    aria-label="Open comments preview"
                    className="flex flex-col items-center gap-0.5 rounded text-white transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                  >
                    <MessageCircle
                      className="h-4 w-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
                      aria-hidden="true"
                    />
                    <span className="text-[8.5px] font-semibold tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                      2,851
                    </span>
                  </button>

                  <div className="flex flex-col items-center gap-0.5 text-white">
                    <Send
                      className="h-4 w-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
                      aria-hidden="true"
                    />
                    <span className="text-[8.5px] font-semibold tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                      614
                    </span>
                  </div>

                  <MoreHorizontal
                    className="h-4 w-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
                    aria-hidden="true"
                  />

                  <span
                    aria-hidden="true"
                    className="h-5 w-5 rounded-[5px] border border-white/70 bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5]"
                  />
                </div>

                {/* Bottom-left floating overlay */}
                <div className="absolute bottom-3 left-3 right-12 z-10 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[1.5px]">
                      <span className="flex h-full w-full items-center justify-center rounded-full border border-black/60 bg-[#18181b] text-[9px] font-bold uppercase text-white">
                        {username.slice(0, 1)}
                      </span>
                    </span>
                    <span className="min-w-0 truncate text-[11px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                      {username}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsFollowing((prev) => !prev)}
                      aria-pressed={isFollowing}
                      className="shrink-0 rounded-[5px] border border-white/70 px-2 py-0.5 text-[9px] font-semibold text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                    >
                      {isFollowing ? "Following" : "Follow"}
                    </button>
                  </div>

                  <p className="line-clamp-2 text-[10px] leading-snug text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                    {mediaCaption ||
                      `${normalizedProductType === "STORY" ? "Reply" : "Comment"} "${
                        matchMode === "ANY" ? "anything" : firstKeyword
                      }" to get the link`}
                  </p>

                  <p className="flex items-center gap-1 truncate text-[9px] text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                    <span className="truncate">
                      ♪ {username} · Original audio
                    </span>
                  </p>
                </div>
              </div>

              {/* Bottom dark IG nav bar (floating capsule) */}
              <div className="shrink-0 bg-black px-3 pb-2 pt-1">
                <div className="flex items-center justify-around rounded-full border border-white/10 bg-[#1a1a1d] py-1.5">
                  <Home className="h-4 w-4 text-white/65" aria-hidden="true" />
                  <Film
                    className="h-4 w-4 fill-white/20 stroke-[2.25] text-white"
                    aria-hidden="true"
                  />
                  <Send className="h-4 w-4 text-white/65" aria-hidden="true" />
                  <Search className="h-4 w-4 text-white/65" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="flex h-4 w-4 items-center justify-center rounded-full border border-white/65 bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-[7px] font-bold uppercase text-white"
                  >
                    {username.slice(0, 1)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col bg-black">
              {/* Top Instagram Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-3 py-1.5">
                <Plus className="h-4 w-4 text-white/90" aria-hidden="true" />
                <span className="font-display text-[13px] font-bold tracking-tight text-white">
                  Instagram
                </span>
                <Heart className="h-4 w-4 text-white/90" aria-hidden="true" />
              </div>

              {/* Post Author Header */}
              <div className="flex shrink-0 items-center justify-between px-3 py-1.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[1.5px]">
                    <span className="flex h-full w-full items-center justify-center rounded-full border border-black bg-[#18181b] text-[9px] font-bold uppercase text-white">
                      {username.slice(0, 1)}
                    </span>
                  </span>
                  <span className="truncate text-[11px] font-semibold text-white">
                    {username}
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-full bg-[#3897f0] text-black"
                  >
                    <Check className="h-2 w-2 stroke-[3.5]" />
                  </span>
                </div>
                <MoreHorizontal
                  className="h-4 w-4 shrink-0 text-white/75"
                  aria-hidden="true"
                />
              </div>

              {/* Feed Media Frame */}
              <div className="relative min-h-0 flex-1 overflow-hidden bg-[#161618]">
                {mediaThumbnail ? (
                  <img
                    src={mediaThumbnail}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="relative flex h-full w-full flex-col items-center justify-center gap-2.5 overflow-hidden bg-gradient-to-br from-[#23263a] via-[#16161c] to-[#0d0d11] p-4 text-center">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#3b82f6]/15 blur-2xl"
                    />
                    <p className="relative line-clamp-3 text-[11px] font-semibold leading-snug text-white">
                      {mediaCaption || "All Posts & Reels"}
                    </p>
                    <div className="relative inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[9.5px] font-medium text-white/95">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#4ade80]" />
                      <span className="truncate">
                        Comment {matchMode === "ANY" ? "anything" : firstKeyword}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Inline Engagement Row */}
              <div className="flex shrink-0 items-center justify-between px-3 pb-1 pt-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPostLiked((prev) => !prev)}
                    aria-label={postLiked ? "Unlike post" : "Like post"}
                    aria-pressed={postLiked}
                    className="inline-flex items-center gap-1 rounded text-white transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                  >
                    <Heart
                      className={`h-4 w-4 transition-transform active:scale-90 ${
                        postLiked ? "fill-[#ff3040] text-[#ff3040]" : "text-white"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-[10px] font-semibold tabular-nums text-white/90">
                      {postLiked ? 604 : 603}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setView("comments")}
                    aria-label="Open comments preview"
                    className="inline-flex items-center gap-1 rounded text-white transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span className="text-[10px] font-semibold tabular-nums text-white/90">
                      32
                    </span>
                  </button>

                  <span className="inline-flex items-center gap-1 text-white">
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span className="text-[10px] font-semibold tabular-nums text-white/90">
                      22
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setPostSaved((prev) => !prev)}
                  aria-label={postSaved ? "Unsave post" : "Save post"}
                  aria-pressed={postSaved}
                  className="rounded text-white transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                >
                  <Bookmark
                    className={`h-4 w-4 ${postSaved ? "fill-white text-white" : "text-white"}`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {/* Caption + Comments Link */}
              <div className="shrink-0 space-y-0.5 px-3 pb-1.5">
                <p className="line-clamp-2 text-[10px] leading-snug text-white/90">
                  <strong className="font-semibold text-white">{username}</strong>{" "}
                  {mediaCaption ||
                    `Comment "${
                      matchMode === "ANY" ? "anything" : firstKeyword
                    }" and I'll DM you the link.`}{" "}
                  <span className="text-white/55">more</span>
                </p>
                <button
                  type="button"
                  onClick={() => setView("comments")}
                  className="rounded text-[10px] text-white/60 transition hover:text-white/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                >
                  View all comments
                </button>
              </div>

              {/* Bottom dark IG nav bar (floating capsule) */}
              <div className="shrink-0 px-3 pb-2 pt-1">
                <div className="flex items-center justify-around rounded-full border border-white/10 bg-[#1a1a1d] py-1.5">
                  <Home
                    className="h-4 w-4 fill-white/20 stroke-[2.25] text-white"
                    aria-hidden="true"
                  />
                  <Film className="h-4 w-4 text-white/65" aria-hidden="true" />
                  <Send className="h-4 w-4 text-white/65" aria-hidden="true" />
                  <Search className="h-4 w-4 text-white/65" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="flex h-4 w-4 items-center justify-center rounded-full border border-white/65 bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-[7px] font-bold uppercase text-white"
                  >
                    {username.slice(0, 1)}
                  </span>
                </div>
              </div>
            </div>
          ))}

        {/* STAGE 2: COMMENTS */}
        {view === "comments" && (
          <div className="flex min-h-0 flex-1 flex-col bg-[#000000]">
            {/* Top dimmed Reel/Post peek — tap to return to Post view */}
            <button
              type="button"
              onClick={() => setView("post")}
              aria-label="Return to post preview"
              className="group relative flex h-[60px] w-full shrink-0 items-center justify-between gap-2 overflow-hidden px-3 pb-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0084ff] sm:h-[66px]"
            >
              {mediaThumbnail ? (
                <>
                  <img
                    src={mediaThumbnail}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover blur-[1px]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-black/55 transition-colors group-hover:bg-black/45"
                  />
                </>
              ) : (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#232c45] via-[#15161f] to-[#0a0a0d]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-[#3b82f6]/25 blur-xl"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-black/35 transition-colors group-hover:bg-black/25"
                  />
                </>
              )}

              <div className="relative z-10 flex min-w-0 flex-1 items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[1.5px]">
                  <span className="flex h-full w-full items-center justify-center rounded-full border border-black/70 bg-[#18181b] text-[9.5px] font-bold uppercase text-white">
                    {username.slice(0, 1)}
                  </span>
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-[10.5px] font-semibold leading-tight text-white">
                      {username}
                    </span>
                    <span
                      aria-hidden="true"
                      className="inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-full bg-[#3897f0] text-black"
                    >
                      <Check className="h-2 w-2 stroke-[3.5]" />
                    </span>
                  </div>
                  <p className="truncate text-[9px] leading-tight text-white/75">
                    ♪ Original audio
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex shrink-0 items-center gap-1.5">
                <span className="rounded-md border border-white/45 bg-black/30 px-2 py-0.5 text-[9px] font-semibold text-white">
                  Follow
                </span>
                <MoreHorizontal
                  className="h-3.5 w-3.5 text-white/85"
                  aria-hidden="true"
                />
              </div>
            </button>

            {/* Elevated Instagram Comments bottom sheet */}
            <div className="relative z-10 -mt-2 flex min-h-0 flex-1 flex-col rounded-t-[20px] border-t border-white/15 bg-[#121214]">
              {/* Grabber & Header */}
              <div className="shrink-0 border-b border-white/10 pb-2 pt-2">
                <div
                  aria-hidden="true"
                  className="mx-auto mb-1.5 h-1 w-9 rounded-full bg-white/25"
                />
                <p className="text-center text-[11px] font-semibold tracking-tight text-white">
                  Comments
                </p>
              </div>

              {/* Scrollable comment thread */}
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-2.5 text-[10.5px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {entries.length === 0 ? (
                  <>
                    {/* Ambient top comment */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 gap-2">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-[#f59e0b]/45 to-[#ec4899]/45 text-[8.5px] font-bold text-white">
                          MS
                        </span>
                        <div className="min-w-0">
                          <p className="leading-snug">
                            <strong className="font-semibold text-white">
                              maya.studio
                            </strong>
                            <span className="ml-1.5 text-[9px] text-white/60">
                              19h
                            </span>
                          </p>
                          <p className="mt-0.5 leading-snug text-white/95">
                            🔥🔥🔥
                          </p>
                          <span className="mt-1 inline-block text-[9px] font-medium text-white/60">
                            Reply
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleLike("ambient-top")}
                        aria-label={
                          likedComments["ambient-top"]
                            ? "Unlike maya.studio comment"
                            : "Like maya.studio comment"
                        }
                        aria-pressed={Boolean(likedComments["ambient-top"])}
                        className="mt-0.5 flex shrink-0 flex-col items-center gap-0.5 rounded px-1 py-0.5 text-white/60 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                      >
                        <Heart
                          className={`h-3 w-3 transition-transform active:scale-90 ${
                            likedComments["ambient-top"]
                              ? "fill-[#ff3040] text-[#ff3040]"
                              : "text-white/60"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="text-[8.5px] leading-none tabular-nums">
                          {likedComments["ambient-top"] ? 7 : 6}
                        </span>
                      </button>
                    </div>

                    {/* Main highlighted trigger comment + indented author reply */}
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 gap-2">
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[1.5px]">
                            <span className="flex h-full w-full items-center justify-center rounded-full border border-[#121214] bg-gradient-to-br from-[#38bdf8]/60 to-[#2563eb]/75 text-[8.5px] font-bold text-white">
                              TF
                            </span>
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
                              <strong className="font-semibold text-white">
                                test_follower
                              </strong>
                              <span className="text-[9px] text-white/60">2m</span>
                              <span className="inline-flex items-center gap-0.5 text-[8.5px] font-medium text-white/65">
                                <Heart
                                  className="h-2.5 w-2.5 fill-[#ff3040] text-[#ff3040]"
                                  aria-hidden="true"
                                />
                                by author
                              </span>
                            </div>
                            <p className="mt-0.5 break-words leading-snug text-white/95">
                              {matchMode === "ANY"
                                ? "Omg this is so good! 🙌"
                                : firstKeyword}
                            </p>
                            <span className="mt-1 inline-block text-[9px] font-medium text-white/60">
                              Reply
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleLike("trigger-main")}
                          aria-label={
                            likedComments["trigger-main"]
                              ? "Unlike test_follower comment"
                              : "Like test_follower comment"
                          }
                          aria-pressed={Boolean(likedComments["trigger-main"])}
                          className="mt-0.5 flex shrink-0 flex-col items-center gap-0.5 rounded px-1 py-0.5 text-white/60 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                        >
                          <Heart
                            className={`h-3 w-3 transition-transform active:scale-90 ${
                              likedComments["trigger-main"]
                                ? "fill-[#ff3040] text-[#ff3040]"
                                : "text-white/60"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-[8.5px] leading-none tabular-nums">
                            {likedComments["trigger-main"] ? 25 : 24}
                          </span>
                        </button>
                      </div>

                      {/* Indented author reply thread */}
                      <div className="ml-8 space-y-1.5">
                        <button
                          type="button"
                          onClick={() => setShowDefaultReply((prev) => !prev)}
                          aria-expanded={showDefaultReply}
                          className="inline-flex items-center gap-1.5 rounded text-[9px] font-medium text-white/60 transition hover:text-white/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                        >
                          <span
                            aria-hidden="true"
                            className="h-px w-4 bg-white/25"
                          />
                          <span>
                            {showDefaultReply ? "Hide replies" : "View 1 reply"}
                          </span>
                        </button>

                        {showDefaultReply && (
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 gap-2">
                              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[1.5px]">
                                <span className="flex h-full w-full items-center justify-center rounded-full border border-[#121214] bg-[#18181b] text-[7.5px] font-bold uppercase text-white">
                                  {username.slice(0, 1)}
                                </span>
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 leading-snug">
                                  <strong className="font-semibold text-white">
                                    {username}
                                  </strong>
                                  <span className="text-[9px] text-white/60">
                                    1m
                                  </span>
                                  <span className="rounded bg-white/10 px-1 py-[1px] text-[8px] font-medium text-white/75">
                                    Author
                                  </span>
                                </div>
                                <p className="mt-0.5 break-words leading-snug text-white/90">
                                  {publicReplyEnabled && triggerType === "COMMENT"
                                    ? interpolate(firstPublicReply)
                                    : "Sent you the link in DMs! ✨"}
                                </p>
                                <span className="mt-1 inline-block text-[9px] font-medium text-white/60">
                                  Reply
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleLike("trigger-reply")}
                              aria-label={
                                likedComments["trigger-reply"]
                                  ? `Unlike ${username} reply`
                                  : `Like ${username} reply`
                              }
                              aria-pressed={Boolean(
                                likedComments["trigger-reply"]
                              )}
                              className="mt-0.5 flex shrink-0 flex-col items-center gap-0.5 rounded px-1 py-0.5 text-white/60 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                            >
                              <Heart
                                className={`h-3 w-3 transition-transform active:scale-90 ${
                                  likedComments["trigger-reply"]
                                    ? "fill-[#ff3040] text-[#ff3040]"
                                    : "text-white/60"
                                }`}
                                aria-hidden="true"
                              />
                              <span className="text-[8.5px] leading-none tabular-nums">
                                {likedComments["trigger-reply"] ? 13 : 12}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Ambient bottom comment */}
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 gap-2">
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-[#10b981]/45 to-[#0ea5e9]/45 text-[8.5px] font-bold text-white">
                            LV
                          </span>
                          <div className="min-w-0">
                            <p className="leading-snug">
                              <strong className="font-semibold text-white">
                                liam.visuals
                              </strong>
                              <span className="ml-1.5 text-[9px] text-white/60">
                                1d
                              </span>
                            </p>
                            <p className="mt-0.5 leading-snug text-white/95">
                              Perfect 🙌
                            </p>
                            <span className="mt-1 inline-block text-[9px] font-medium text-white/60">
                              Reply
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleLike("ambient-bottom")}
                          aria-label={
                            likedComments["ambient-bottom"]
                              ? "Unlike liam.visuals comment"
                              : "Like liam.visuals comment"
                          }
                          aria-pressed={Boolean(likedComments["ambient-bottom"])}
                          className="mt-0.5 flex shrink-0 flex-col items-center gap-0.5 rounded px-1 py-0.5 text-white/60 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                        >
                          <Heart
                            className={`h-3 w-3 transition-transform active:scale-90 ${
                              likedComments["ambient-bottom"]
                                ? "fill-[#ff3040] text-[#ff3040]"
                                : "text-white/60"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-[8.5px] leading-none tabular-nums">
                            {likedComments["ambient-bottom"] ? 19 : 18}
                          </span>
                        </button>
                      </div>
                      <div className="ml-8 flex items-center gap-1.5 text-[9px] font-medium text-white/60">
                        <span
                          aria-hidden="true"
                          className="h-px w-4 bg-white/25"
                        />
                        <span>View 2 more replies</span>
                      </div>
                    </div>
                  </>
                ) : (
                  entries.map((entry) => {
                    const entryLikeKey = `entry-${entry.id}`;
                    const replyLikeKey = `reply-${entry.id}`;
                    return (
                      <div key={entry.id} className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 gap-2">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[1.5px]">
                              <span className="flex h-full w-full items-center justify-center rounded-full border border-[#121214] bg-gradient-to-br from-[#38bdf8]/60 to-[#2563eb]/75 text-[8.5px] font-bold text-white">
                                TF
                              </span>
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
                                <strong className="font-semibold text-white">
                                  test_follower
                                </strong>
                                <span className="text-[9px] text-white/60">
                                  Just now
                                </span>
                                {entry.matched && (
                                  <span className="inline-flex items-center gap-0.5 text-[8.5px] font-medium text-white/65">
                                    <Heart
                                      className="h-2.5 w-2.5 fill-[#ff3040] text-[#ff3040]"
                                      aria-hidden="true"
                                    />
                                    by author
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 break-words leading-snug text-white/95">
                                {entry.text}
                              </p>
                              <span className="mt-1 inline-block text-[9px] font-medium text-white/60">
                                Reply
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleLike(entryLikeKey)}
                            aria-label={
                              likedComments[entryLikeKey]
                                ? "Unlike simulated comment"
                                : "Like simulated comment"
                            }
                            aria-pressed={Boolean(likedComments[entryLikeKey])}
                            className="mt-0.5 flex shrink-0 flex-col items-center gap-0.5 rounded px-1 py-0.5 text-white/60 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                          >
                            <Heart
                              className={`h-3 w-3 transition-transform active:scale-90 ${
                                likedComments[entryLikeKey]
                                  ? "fill-[#ff3040] text-[#ff3040]"
                                  : "text-white/60"
                              }`}
                              aria-hidden="true"
                            />
                            <span className="text-[8.5px] leading-none tabular-nums">
                              {likedComments[entryLikeKey] ? 2 : 1}
                            </span>
                          </button>
                        </div>

                        {entry.matched ? (
                          <div className="ml-8 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-[9px] font-medium text-white/60">
                              <span
                                aria-hidden="true"
                                className="h-px w-4 bg-white/25"
                              />
                              <span>Hide replies</span>
                            </div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 gap-2">
                                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[1.5px]">
                                  <span className="flex h-full w-full items-center justify-center rounded-full border border-[#121214] bg-[#18181b] text-[7.5px] font-bold uppercase text-white">
                                    {username.slice(0, 1)}
                                  </span>
                                </span>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 leading-snug">
                                    <strong className="font-semibold text-white">
                                      {username}
                                    </strong>
                                    <span className="text-[9px] text-white/60">
                                      Just now
                                    </span>
                                    <span className="rounded bg-white/10 px-1 py-[1px] text-[8px] font-medium text-white/75">
                                      Author
                                    </span>
                                  </div>
                                  <p className="mt-0.5 break-words leading-snug text-white/90">
                                    {publicReplyEnabled &&
                                    triggerType === "COMMENT"
                                      ? interpolate(firstPublicReply)
                                      : "Sent you the link in DMs! ✨"}
                                  </p>
                                  <span className="mt-1 inline-block text-[9px] font-medium text-white/60">
                                    Reply
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleLike(replyLikeKey)}
                                aria-label={
                                  likedComments[replyLikeKey]
                                    ? `Unlike ${username} reply`
                                    : `Like ${username} reply`
                                }
                                aria-pressed={Boolean(
                                  likedComments[replyLikeKey]
                                )}
                                className="mt-0.5 flex shrink-0 flex-col items-center gap-0.5 rounded px-1 py-0.5 text-white/60 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff]"
                              >
                                <Heart
                                  className={`h-3 w-3 transition-transform active:scale-90 ${
                                    likedComments[replyLikeKey]
                                      ? "fill-[#ff3040] text-[#ff3040]"
                                      : "text-white/60"
                                  }`}
                                  aria-hidden="true"
                                />
                                <span className="text-[8.5px] leading-none tabular-nums">
                                  {likedComments[replyLikeKey] ? 2 : 1}
                                </span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="ml-8 text-[9.5px] text-[#fca5a5]">
                            No active keyword matched.
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Interactive quick-reaction emoji bar */}
              <div
                role="group"
                aria-label="Quick emoji reactions"
                className="flex shrink-0 items-center justify-between border-t border-white/10 px-2 py-1.5"
              >
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => appendEmoji(emoji)}
                    aria-label={`Insert ${emoji} emoji`}
                    className="inline-flex h-6 min-w-0 flex-1 items-center justify-center rounded-full text-[13px] leading-none transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff] motion-reduce:transition-none"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {/* Authentic Instagram comment composer */}
              <form
                onSubmit={handleSubmit}
                className="flex shrink-0 items-center gap-2 px-2.5 pb-2.5 pt-1"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-[#38bdf8]/55 to-[#2563eb]/70 text-[8.5px] font-bold text-white">
                  TF
                </span>
                <label htmlFor="sim-phone-comment" className="sr-only">
                  Add a comment for {username}
                </label>
                <input
                  ref={commentInputRef}
                  id="sim-phone-comment"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Add a comment for ${username}...`}
                  className="h-8 min-w-0 flex-1 rounded-full border border-white/15 bg-[#1c1c1f] px-3 text-[10.5px] text-white placeholder:text-white/50 focus:border-[#0084ff] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#0084ff]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send test comment"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0084ff] text-white transition hover:bg-[#0073e6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-40"
                >
                  {sending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3 w-3" />
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* STAGE 3: DM */}
        {view === "dm" && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-3 py-1.5 sm:py-2">
              <div className="flex items-center gap-2">
                <ChevronLeft className="h-4 w-4 opacity-80" aria-hidden="true" />
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-[10px] font-bold uppercase text-white">
                  {username.slice(0, 1)}
                </span>
                <span className="text-[11px] font-semibold">{username}</span>
              </div>
              <div className="flex items-center gap-2.5 text-white/75">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <Video className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2.5 py-2.5 text-[11px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:space-y-2.5 sm:px-3 sm:py-3">
              {/* Context header for Comment / Story Reply triggers */}
              {(triggerType === "COMMENT" || triggerType === "STORY_REPLY") && (
                <div className="mx-auto max-w-[94%] rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-center text-[9.5px] leading-snug text-white/70">
                  Replying to <span className="font-semibold text-white/90">@test_follower</span>&apos;s{" "}
                  {triggerType === "STORY_REPLY" ? "story reply" : "comment"}:{" "}
                  <span className="text-white/90">
                    &ldquo;{latestMatch?.text || (matchMode === "ANY" ? "Love this!" : firstKeyword)}&rdquo;
                  </span>
                </div>
              )}

              {/* Opening user reply bubble */}
              {triggerType === "DM" && (
                <div className="flex justify-end">
                  <div className="max-w-[78%] rounded-2xl rounded-br-sm bg-[#7c3aed] px-3 py-1.5 text-white">
                    {latestMatch?.text || firstKeyword}
                  </div>
                </div>
              )}

              {/* Step 1: Follow Gate / Opening DM */}
              {requireFollow && (
                <>
                  <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-[#262626] p-2.5 leading-snug text-white">
                    <p className="whitespace-pre-wrap">
                      {interpolate(
                        followPromptMessage ||
                          "Hey! Please follow first so I can send the link."
                      )}
                    </p>
                    <div className="mt-2 rounded-lg bg-[#3a3a3c] px-2.5 py-1.5 text-center text-[10px] font-semibold">
                      {followButtonLabel || "Yes, I followed!"}
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="rounded-2xl rounded-br-sm bg-[#7c3aed] px-3 py-1.5 text-[10px] font-medium text-white">
                      {followButtonLabel || "Yes, I followed!"}
                    </div>
                  </div>
                </>
              )}

              {/* Step 2: Final DM or Carousel */}
              {messageFormat === "CAROUSEL" && visibleCards.length > 0 ? (
                <div className="space-y-2">
                  {dmMessage.trim() && (
                    <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-[#262626] p-2.5 leading-snug text-white">
                      <p className="whitespace-pre-wrap">
                        {interpolate(dmMessage)}
                      </p>
                    </div>
                  )}

                  <div
                    ref={carouselRef}
                    onScroll={handleCarouselScroll}
                    className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {visibleCards.map((card, idx) => {
                      const cardGradients = [
                        "from-[#1e3a5f] via-[#1c2538] to-[#16181f]",
                        "from-[#1b3b36] via-[#182628] to-[#15181c]",
                        "from-[#3b2c1e] via-[#26201a] to-[#17161a]",
                      ];
                      return (
                        <div
                          key={idx}
                          className="w-[min(180px,85%)] shrink-0 snap-center overflow-hidden rounded-2xl border border-white/10 bg-[#262626]"
                        >
                          {card.imageUrl ? (
                            <img
                              src={card.imageUrl}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="h-20 w-full object-cover"
                            />
                          ) : (
                            <div
                              className={`flex h-20 flex-col justify-between bg-gradient-to-br ${cardGradients[idx % cardGradients.length]} p-2.5`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="rounded-full border border-white/15 bg-black/40 px-2 py-0.5 text-[8.5px] font-semibold text-white/90">
                                  Featured #{idx + 1}
                                </span>
                                <Sparkles
                                  className="h-3.5 w-3.5 text-white/75"
                                  aria-hidden="true"
                                />
                              </div>
                              <span className="text-[9px] font-medium text-white/65">
                                Tap button below
                              </span>
                            </div>
                          )}
                          <div className="space-y-1 p-2.5">
                            <p className="truncate text-[10px] font-semibold">
                              {card.title}
                            </p>
                            {card.subtitle && (
                              <p className="line-clamp-2 text-[9px] text-white/65">
                                {card.subtitle}
                              </p>
                            )}
                            {card.buttonTitle && (
                              <div className="mt-1.5 rounded-lg bg-[#3a3a3c] px-2 py-1 text-center text-[10px] font-semibold">
                                {card.buttonTitle}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {visibleCards.length > 1 && (
                    <div className="flex items-center justify-between px-1">
                      <button
                        type="button"
                        onClick={() => scrollToCard(clampedCardIndex - 1)}
                        disabled={clampedCardIndex === 0}
                        aria-label="Previous carousel card"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff] disabled:opacity-30"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <div className="flex items-center gap-1.5">
                        {visibleCards.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => scrollToCard(idx)}
                            aria-label={`View card ${idx + 1} of ${visibleCards.length}`}
                            aria-current={idx === clampedCardIndex ? "true" : undefined}
                            className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff] ${
                              idx === clampedCardIndex
                                ? "w-4 bg-white"
                                : "w-1.5 bg-white/35 hover:bg-white/55"
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => scrollToCard(clampedCardIndex + 1)}
                        disabled={clampedCardIndex >= visibleCards.length - 1}
                        aria-label="Next carousel card"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084ff] disabled:opacity-30"
                      >
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-[#262626] p-2.5 leading-snug text-white">
                  <p className="whitespace-pre-wrap">
                    {interpolate(dmMessage || "Write your DM message.")}
                  </p>
                  {buttonTitle && buttonUrl && (
                    <div className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-[#3a3a3c] px-2.5 py-1.5 text-[10px] font-semibold">
                      <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{buttonTitle}</span>
                    </div>
                  )}
                  {button2Title && button2Url && (
                    <div className="mt-1.5 flex items-center justify-center rounded-lg bg-[#3a3a3c] px-2.5 py-1.5 text-[10px] font-semibold">
                      <span className="truncate">{button2Title}</span>
                    </div>
                  )}
                </div>
              )}

              {followUpEnabled && followUpMessage.trim() && (
                <div className="max-w-[88%] rounded-2xl rounded-bl-sm border border-dashed border-white/20 bg-[#1a1a1c] p-2.5 text-[10px] leading-snug text-white/80">
                  <p className="mb-0.5 text-[8px] font-semibold uppercase tracking-wide text-white/45">
                    +{followUpDelayHours}h follow-up
                  </p>
                  <p className="whitespace-pre-wrap">
                    {interpolate(followUpMessage)}
                  </p>
                </div>
              )}
            </div>

            {/* IG DM input bar */}
            <form
              onSubmit={handleSubmit}
              className="m-2 flex min-h-[38px] shrink-0 items-center gap-2 rounded-full border border-white/10 bg-[#222327] py-1 pl-2.5 pr-1.5 sm:m-2.5"
            >
              <Smile
                className="h-[18px] w-[18px] shrink-0 text-white/90"
                aria-hidden="true"
              />
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message..."
                aria-label="Test DM input"
                className="min-w-0 flex-1 bg-transparent text-[11px] text-white placeholder:text-white/50 focus:outline-none"
              />
              {draft.trim() ? (
                <button
                  type="submit"
                  aria-label="Send message"
                  className="flex h-7 w-10 shrink-0 items-center justify-center rounded-full bg-[#4a5df9] text-white transition hover:bg-[#3f52ec] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4a5df9] focus-visible:ring-offset-1 focus-visible:ring-offset-[#222327]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <div className="flex shrink-0 items-center gap-2.5 pr-1.5 text-white/90">
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                  <Sticker className="h-4 w-4" aria-hidden="true" />
                </div>
              )}
            </form>
          </div>
        )}
      </div>

      {/* Jelly Liquid Glass segmented switcher UNDER the phone bezel */}
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-2">
        <JellyTabs<"post" | "comments" | "dm">
          ariaLabel="Preview stage"
          value={view}
          onChange={setView}
          size="sm"
          variant="cobalt"
          className="flex-nowrap"
          items={[
            {
              value: "post",
              label:
                normalizedProductType === "STORY"
                  ? "Story"
                  : stageFormat === "feed"
                    ? "Post"
                    : "Reel",
            },
            { value: "comments", label: "Comments" },
            { value: "dm", label: "DM" },
          ]}
        />
        {view === "post" && normalizedProductType !== "STORY" && (
          <JellyTabs<"reel" | "feed">
            ariaLabel="Instagram stage layout"
            value={stageFormat}
            onChange={setStageFormat}
            size="sm"
            variant="light"
            className="flex-nowrap"
            items={[
              { value: "reel", label: "Reel" },
              { value: "feed", label: "Post" },
            ]}
          />
        )}
      </div>
    </div>
  );
}
