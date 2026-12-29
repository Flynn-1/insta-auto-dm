"use client";

import React, { useState } from "react";
import {
  Bookmark,
  ChevronLeft,
  Film,
  Heart,
  Home,
  Image as ImageIcon,
  Link2,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Phone,
  PlusSquare,
  Search,
  Send,
  Smile,
  User,
  Video,
} from "lucide-react";
import type { CarouselCardItem, MatchMode, TriggerType } from "./types";

interface PhoneSimulatorProps {
  username: string;
  triggerType: TriggerType;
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

export default function PhoneSimulator({
  username,
  triggerType,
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
  ctrPercent = 0,
  canSimulateLive,
  onSimulateComment,
}: PhoneSimulatorProps) {
  const [view, setView] = useState<"post" | "comments" | "dm">(
    triggerType === "DM" ? "dm" : "post"
  );
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [entries, setEntries] = useState<SimEntry[]>([]);

  const latestMatch = [...entries].reverse().find((e) => e.matched);
  const firstPublicReply =
    publicReplyText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(Boolean) || "Just sent it to your DMs!";

  const interpolate = (text: string) =>
    text.replace(/\{username\}/gi, username || "you");

  const validCards = carouselCards.filter((c) => c.title.trim());
  const firstKeyword = (keywords.split(",")[0] || "LINK").trim();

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
      className="flex flex-col items-center gap-4"
    >
      {/* Realistic Dark iPhone Bezel */}
      <div className="relative flex h-[568px] w-[282px] flex-col overflow-hidden rounded-[40px] border-[7px] border-[#3d3d40] bg-[#000000] text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        {/* Status bar + Dynamic Island */}
        <div className="flex shrink-0 items-center justify-between px-6 pb-1.5 pt-2.5 text-[10px] font-semibold">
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

        {/* STAGE 1: POST */}
        {view === "post" && (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Top bar */}
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
              <ChevronLeft className="h-4 w-4 opacity-80" aria-hidden="true" />
              <div className="text-center leading-tight">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-white/55">
                  {username}
                </p>
                <p className="text-[11px] font-semibold">
                  {triggerType === "STORY_REPLY" ? "Story" : "Posts"}
                </p>
              </div>
              <span className="w-4" aria-hidden="true" />
            </div>

            {/* Post header */}
            <div className="flex items-center justify-between px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-[10px] font-bold uppercase text-white">
                  {username.slice(0, 1)}
                </span>
                <span className="text-[11px] font-semibold">{username}</span>
              </div>
              <MoreHorizontal className="h-4 w-4 opacity-70" aria-hidden="true" />
            </div>

            {/* Media */}
            <div className="relative flex-1 overflow-hidden bg-[#161618]">
              {mediaThumbnail ? (
                <img
                  src={mediaThumbnail}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-5 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white">
                    {triggerType === "STORY_REPLY" ? (
                      <ImageIcon className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Film className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>
                  <p className="line-clamp-3 text-[11px] font-medium leading-snug text-white/85">
                    {mediaCaption || "All Posts & Reels"}
                  </p>
                </div>
              )}
            </div>

            {/* Actions + caption */}
            <div className="space-y-1.5 px-3 py-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setView("comments")}
                    aria-label="Open comments preview"
                    className="transition hover:opacity-75"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <Send className="h-4 w-4" aria-hidden="true" />
                </div>
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="line-clamp-2 text-[10px] leading-snug text-white/90">
                <strong className="font-semibold">{username}</strong>{" "}
                {mediaCaption ||
                  `Comment "${matchMode === "ANY" ? "anything" : firstKeyword}" and I'll DM you the link.`}
              </p>
              <button
                type="button"
                onClick={() => setView("comments")}
                className="text-[10px] text-white/45 hover:text-white/75"
              >
                View all comments
              </button>
            </div>

            {/* Bottom IG nav */}
            <div className="flex items-center justify-around border-t border-white/10 py-2.5 text-white/75">
              <Home className="h-4 w-4" aria-hidden="true" />
              <Search className="h-4 w-4" aria-hidden="true" />
              <PlusSquare className="h-4 w-4" aria-hidden="true" />
              <Film className="h-4 w-4" aria-hidden="true" />
              <User className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
        )}

        {/* STAGE 2: COMMENTS */}
        {view === "comments" && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-center border-b border-white/10 py-2.5">
              <p className="text-[12px] font-semibold">Comments</p>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3 text-[11px]">
              {entries.length === 0 ? (
                <div className="space-y-2.5">
                  <div className="flex gap-2">
                    <span className="mt-0.5 h-6 w-6 shrink-0 rounded-full bg-white/15" />
                    <div>
                      <p>
                        <strong className="font-semibold">test_follower</strong>{" "}
                        {matchMode === "ANY" ? "Love this!" : firstKeyword}
                      </p>
                      <p className="mt-0.5 text-[9px] text-white/40">Reply</p>
                    </div>
                  </div>
                  {publicReplyEnabled && triggerType === "COMMENT" && (
                    <div className="ml-8 flex gap-2 border-l border-white/15 pl-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-[8px] font-bold uppercase">
                        {username.slice(0, 1)}
                      </span>
                      <p className="text-white/90">
                        <strong className="font-semibold">{username}</strong>{" "}
                        {interpolate(firstPublicReply)}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                entries.map((entry) => (
                  <div key={entry.id} className="space-y-2">
                    <div className="flex gap-2">
                      <span className="mt-0.5 h-6 w-6 shrink-0 rounded-full bg-white/15" />
                      <p>
                        <strong className="font-semibold">test_follower</strong>{" "}
                        {entry.text}
                      </p>
                    </div>
                    {entry.matched ? (
                      <div className="ml-8 border-l border-white/15 pl-2.5 text-white/85">
                        <strong className="font-semibold">{username}</strong>{" "}
                        {publicReplyEnabled && triggerType === "COMMENT"
                          ? interpolate(firstPublicReply)
                          : "Matched — check DMs."}
                      </div>
                    ) : (
                      <p className="ml-8 text-[10px] text-[#fca5a5]">
                        No active keyword matched.
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-white/10 px-3 py-2.5"
            >
              <label htmlFor="sim-phone-comment" className="sr-only">
                Test comment
              </label>
              <input
                id="sim-phone-comment"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Add a comment..."
                className="h-8 min-w-0 flex-1 rounded-full border border-white/15 bg-[#1c1c1e] px-3 text-[11px] text-white placeholder:text-white/40 focus:border-[#0084ff] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send test comment"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0084ff] text-white disabled:opacity-40"
              >
                {sending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3 w-3" />
                )}
              </button>
            </form>
          </div>
        )}

        {/* STAGE 3: DM */}
        {view === "dm" && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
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

            <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3 text-[11px]">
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
              {messageFormat === "CAROUSEL" && validCards.length > 0 ? (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {validCards.slice(0, 3).map((card, idx) => (
                    <div
                      key={idx}
                      className="w-[180px] shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#262626]"
                    >
                      {card.imageUrl ? (
                        <img
                          src={card.imageUrl}
                          alt=""
                          className="h-20 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-16 items-center justify-center bg-[#1c1c1e] text-white/35">
                          <ImageIcon className="h-4 w-4" aria-hidden="true" />
                        </div>
                      )}
                      <div className="space-y-1 p-2.5">
                        <p className="truncate text-[10px] font-semibold">
                          {card.title}
                        </p>
                        {card.subtitle && (
                          <p className="line-clamp-2 text-[9px] text-white/60">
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
                  ))}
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

              {ctrPercent > 0 && (
                <p className="pt-1 text-center font-mono text-[9px] text-white/40">
                  Avg CTR: {ctrPercent}%
                </p>
              )}
            </div>

            {/* IG DM input bar */}
            <form
              onSubmit={handleSubmit}
              className="m-2.5 flex items-center gap-2 rounded-full bg-[#1c1c1e] px-2.5 py-1.5"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0084ff] text-white">
                <Send className="h-3 w-3" aria-hidden="true" />
              </span>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message..."
                aria-label="Test DM input"
                className="min-w-0 flex-1 bg-transparent text-[11px] text-white placeholder:text-white/45 focus:outline-none"
              />
              <Smile className="h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
            </form>
          </div>
        )}
      </div>

      {/* ManyChat signature placement: Post | Comments | DM segmented pill UNDER the phone */}
      <div
        role="tablist"
        aria-label="Preview stage"
        className="inline-flex rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-1"
      >
        {(
          [
            { value: "post", label: "Post" },
            { value: "comments", label: "Comments" },
            { value: "dm", label: "DM" },
          ] as const
        ).map((tab) => {
          const active = view === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setView(tab.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)] shadow-sm"
                  : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
