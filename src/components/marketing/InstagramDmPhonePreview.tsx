"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  Image as ImageIcon,
  Link2,
  Mic,
  Phone,
  Send,
  Smile,
  Sticker,
  Video,
} from "lucide-react";
import type { CarouselCardItem } from "@/components/workspace/types";

export interface InstagramDmPhonePreviewProps {
  /** Header handle inside Instagram Direct (e.g. "alex.creates") */
  accountHandle?: string;
  /** Sample follower name used to interpolate {username} */
  followerName?: string;
  /** Incoming comment or DM text from follower */
  incomingText?: string;
  /** Trigger type label ("COMMENT" | "STORY_REPLY" | "DM") */
  triggerType?: string;
  /** Optional Reel/Post caption context */
  postCaption?: string;
  /** Optional public comment auto-reply */
  publicReply?: string;
  /** Whether Follow Gate is enabled */
  requireFollow?: boolean;
  /** Whether the Follow Gate button has been tapped */
  followUnlocked?: boolean;
  /** Callback when visitor taps the Follow Gate button inside the chat */
  onUnlockFollow?: () => void;
  followPromptMessage?: string;
  followButtonLabel?: string;
  /** Main automated DM body */
  dmMessage: string;
  buttonTitle?: string;
  button2Title?: string;
  ctaHref?: string;
  ctaRel?: string;
  carouselCards?: CarouselCardItem[];
  /** Optional +23h follow-up nudge bubble */
  followUpEnabled?: boolean;
  followUpDelayHours?: number;
  followUpMessage?: string;
  /** Optional Avg CTR footer stat inside thread (e.g. "69%") */
  avgCtrLabel?: string;
  /** Optional interactive message input handler inside the Message... bar */
  onSendMessage?: (text: string) => void;
  showStageTabs?: boolean;
  stageTabsVariant?: "dark" | "editorial";
  compact?: boolean;
  className?: string;
}

export default function InstagramDmPhonePreview({
  accountHandle = "alex.creates",
  followerName = "alex.creates",
  incomingText,
  publicReply,
  requireFollow = false,
  followUnlocked = true,
  onUnlockFollow,
  followPromptMessage = "Hey {username}! Please follow our page first so I can send you the link, then tap the button below.",
  followButtonLabel = "Yes, I followed!",
  dmMessage,
  buttonTitle,
  button2Title,
  ctaHref = "/login",
  ctaRel,
  carouselCards = [],
  followUpEnabled = false,
  followUpDelayHours = 23,
  followUpMessage,
  avgCtrLabel,
  onSendMessage,
  compact = false,
  className = "",
}: InstagramDmPhonePreviewProps) {
  const [draft, setDraft] = useState("");

  const cleanHandle = accountHandle.replace(/^@/, "");
  const cleanFollower = followerName.replace(/^@/, "");
  const avatarInitial = (cleanHandle[0] || "A").toUpperCase();

  const interpolate = (raw: string) =>
    raw.replace(/\{username\}/gi, cleanFollower);

  const validCards = carouselCards.filter((c) => c.title?.trim());

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage?.(trimmed);
    setDraft("");
  };

  return (
    <div
      aria-label="Instagram Direct conversation preview"
      className={`flex w-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-white/15 bg-[#050507] text-left text-white shadow-[0_24px_56px_rgba(15,15,15,0.34)] sm:rounded-[26px] ${
        compact ? "h-[410px]" : "h-[468px] sm:h-[496px]"
      } ${className}`}
    >
      {/* Pinned Top: Authentic Instagram Direct Conversation Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5 sm:py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <ChevronLeft
            className="h-4 w-4 shrink-0 text-white/80"
            aria-hidden="true"
          />
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-xs font-bold uppercase text-white">
            {avatarInitial}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-bold text-white sm:text-[13px]">
              {cleanHandle}
            </p>
            <p className="truncate text-[10.5px] text-white/50">
              Instagram Direct · Active now
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-white/80">
          <Phone className="h-4 w-4" aria-hidden="true" />
          <Video className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      {/* Fixed-Height Internal Scrolling Chat Viewport (Zero Page CLS!) */}
      <div className="no-scrollbar min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3.5 text-xs sm:px-5 sm:py-4 sm:text-[12.5px]">
        {/* Incoming follower comment/DM trigger */}
        {incomingText && (
          <div className="flex justify-end">
            <div className="max-w-[82%] break-words rounded-2xl rounded-br-sm bg-[#7c3aed] px-3.5 py-1.5 text-xs font-medium text-white">
              {incomingText}
            </div>
          </div>
        )}

        {/* Step 1: Follow Gate DM Bubble + Follower Purple Tap Bubble */}
        {requireFollow && (
          <>
            <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-[#262626] p-3 leading-snug text-white">
              <p className="whitespace-pre-wrap">
                {interpolate(followPromptMessage)}
              </p>
              {onUnlockFollow && !followUnlocked ? (
                <button
                  type="button"
                  onClick={onUnlockFollow}
                  className="mt-2 flex min-h-[36px] w-full items-center justify-center rounded-xl bg-[#3a3a3c] px-3 py-1.5 text-center text-xs font-semibold text-white transition-colors hover:bg-[#4a4a4d]"
                >
                  {followButtonLabel}
                </button>
              ) : (
                <div className="mt-2 rounded-xl bg-[#3a3a3c] px-3 py-1.5 text-center text-xs font-semibold text-white">
                  {followButtonLabel}
                </div>
              )}
            </div>

            {followUnlocked && (
              <div className="flex justify-end">
                <div className="rounded-2xl rounded-br-sm bg-[#7c3aed] px-3.5 py-1.5 text-xs font-semibold text-white">
                  {followButtonLabel}
                </div>
              </div>
            )}
          </>
        )}

        {/* Step 2: Unlocked Automated DM Bubble or Swipeable Carousel */}
        {(!requireFollow || followUnlocked) && (
          <>
            {validCards.length > 0 ? (
              <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                {validCards.slice(0, 3).map((card, idx) => (
                  <div
                    key={idx}
                    className="w-[190px] shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#262626]"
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
                      <div className="flex h-14 items-center justify-center bg-[#1c1c1e] text-white/35">
                        <ImageIcon className="h-4 w-4" aria-hidden="true" />
                      </div>
                    )}
                    <div className="space-y-1 p-2.5">
                      <p className="truncate text-xs font-semibold text-white">
                        {card.title}
                      </p>
                      {card.subtitle && (
                        <p className="line-clamp-2 text-[11px] text-white/60">
                          {card.subtitle}
                        </p>
                      )}
                      {card.buttonTitle && (
                        <Link
                          href={ctaHref}
                          rel={ctaRel}
                          className="mt-1.5 block rounded-xl bg-[#3a3a3c] px-2.5 py-1.5 text-center text-[11px] font-semibold text-white transition-colors hover:bg-[#4a4a4d]"
                        >
                          {card.buttonTitle}
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-[#262626] p-3 leading-snug text-white">
                <p className="whitespace-pre-wrap">
                  {interpolate(dmMessage)}
                </p>
                {buttonTitle && (
                  <Link
                    href={ctaHref}
                    rel={ctaRel}
                    className="mt-2 flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl bg-[#3a3a3c] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#4a4a4d]"
                  >
                    <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{buttonTitle}</span>
                  </Link>
                )}
                {button2Title && (
                  <Link
                    href={ctaHref}
                    rel={ctaRel}
                    className="mt-1.5 flex min-h-[36px] items-center justify-center rounded-xl bg-[#3a3a3c] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#4a4a4d]"
                  >
                    <span className="truncate">{button2Title}</span>
                  </Link>
                )}
              </div>
            )}

            {/* Optional +23H FOLLOW-UP Dashed Bubble */}
            {followUpEnabled && followUpMessage && (
              <div className="max-w-[88%] rounded-2xl rounded-bl-sm border border-dashed border-white/20 bg-[#161618] p-2.5 text-[11.5px] leading-snug text-white/85">
                <p className="mb-0.5 font-mono text-[9px] font-semibold uppercase tracking-wide text-white/45">
                  +{followUpDelayHours}H FOLLOW-UP
                </p>
                <p className="whitespace-pre-wrap">
                  {interpolate(followUpMessage)}
                </p>
              </div>
            )}

            {(avgCtrLabel || publicReply) && (
              <p className="pt-0.5 text-center font-mono text-[10px] text-white/45">
                {avgCtrLabel
                  ? `Avg CTR: ${avgCtrLabel}`
                  : `Auto-replied on post: "${publicReply}"`}
              </p>
            )}
          </>
        )}
      </div>

      {/* Pinned Bottom: Authentic Instagram Direct Message Bar */}
      {onSendMessage ? (
        <form
          onSubmit={handleFormSubmit}
          className="mx-3.5 mb-3 mt-1 flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-full border border-white/10 bg-[#222327] py-1.5 pl-3 pr-1.5 sm:mx-4 sm:mb-3.5"
        >
          <Smile
            className="h-[18px] w-[18px] shrink-0 text-white/90"
            aria-hidden="true"
          />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message..."
            aria-label="Test Instagram DM message"
            className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-white/50 focus:outline-none"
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
      ) : (
        <div
          aria-hidden="true"
          className="mx-3.5 mb-3 mt-1 flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-full border border-white/10 bg-[#222327] px-3 py-2 sm:mx-4 sm:mb-3.5"
        >
          <Smile className="h-[18px] w-[18px] shrink-0 text-white/90" />
          <span className="min-w-0 flex-1 text-xs text-white/50">
            Message...
          </span>
          <div className="flex shrink-0 items-center gap-2.5 text-white/90">
            <Mic className="h-4 w-4" />
            <ImageIcon className="h-4 w-4" />
            <Sticker className="h-4 w-4" />
          </div>
        </div>
      )}
    </div>
  );
}
