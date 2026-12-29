"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Film,
  Heart,
  Image as ImageIcon,
  Link2,
  Loader2,
  MessageCircle,
  Send,
} from "lucide-react";
import JellyTabs from "@/components/ui/JellyTabs";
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
  const [view, setView] = useState<"post" | "comments" | "dm">("post");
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
    text.replace(/\{username\}/gi, "@test_follower");

  const validCards = carouselCards.filter((c) => c.title.trim());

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
    <section
      aria-label="3-stage Instagram preview"
      className="lg-squircle-inner lg-surface-card overflow-hidden"
    >
      {/* 3-Stage Switcher: Post | Comments | DM */}
      <div className="border-b border-[var(--lg-glass-border)] p-3">
        <JellyTabs<"post" | "comments" | "dm">
          ariaLabel="Preview stage"
          value={view}
          onChange={setView}
          fullWidth
          size="sm"
          variant="light"
          items={[
            { value: "post", label: "Post" },
            { value: "comments", label: "Comments" },
            {
              value: "dm",
              label: (
                <>
                  DM
                  {latestMatch && (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: "var(--lg-positive-text)" }}
                      aria-hidden="true"
                    />
                  )}
                </>
              ),
            },
          ]}
        />
      </div>

      {/* Stage Content */}
      <div className="space-y-4 p-4">
        {/* Account bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--lg-accent-fill)] text-xs font-semibold uppercase text-white"
            >
              {username.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                @{username}
              </p>
              <p className="truncate text-[11px] text-[var(--lg-text-muted)]">
                {view === "post"
                  ? triggerType
                  : view === "comments"
                    ? "Comment thread"
                    : "Instagram Direct"}
              </p>
            </div>
          </div>

          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: "var(--lg-positive-bg)",
              color: "var(--lg-positive-text)",
            }}
          >
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            {view === "dm" ? latestMatch?.status || "Preview" : "Live mockup"}
          </span>
        </div>

        {/* STAGE 1: POST */}
        {view === "post" && (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]">
              {mediaThumbnail ? (
                <img
                  src={mediaThumbnail}
                  alt=""
                  className="aspect-[4/5] max-h-[240px] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] max-h-[210px] w-full flex-col items-center justify-center gap-2 p-5 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--lg-surface)] text-[var(--lg-accent-text)] shadow-sm">
                    {triggerType === "STORY_REPLY" ? (
                      <ImageIcon className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Film className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <p className="line-clamp-3 text-xs font-semibold leading-snug text-[var(--lg-text-primary)]">
                    {mediaCaption || "All Instagram Posts & Reels"}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between px-1 text-[var(--lg-text-muted)]">
              <div className="flex items-center gap-3">
                <Heart className="h-4 w-4" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setView("comments")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--lg-text-primary)] hover:underline"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Comment
                </button>
              </div>
              <span className="font-mono text-[10px]">
                {matchMode === "ANY"
                  ? "any text"
                  : `"${(keywords.split(",")[0] || "LINK").trim()}"`}
              </span>
            </div>

            <p className="px-1 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
              <strong className="text-[var(--lg-text-primary)]">
                @{username}
              </strong>{" "}
              {mediaCaption ||
                `Comment "${(keywords.split(",")[0] || "LINK").trim()}" below and I'll DM it to you.`}
            </p>
          </div>
        )}

        {/* STAGE 2: COMMENTS */}
        {view === "comments" && (
          <div className="space-y-3">
            <div className="space-y-2.5 rounded-2xl bg-[var(--lg-surface-2)] p-3.5 text-xs">
              {entries.length === 0 ? (
                <>
                  <p className="text-[var(--lg-text-primary)]">
                    <span className="font-semibold">@test_follower</span>{" "}
                    {(keywords.split(",")[0] || "LINK").trim()} please!
                  </p>
                  {publicReplyEnabled && triggerType === "COMMENT" && (
                    <div className="ml-4 border-l-2 border-[var(--lg-glass-border)] pl-3 text-[var(--lg-text-secondary)]">
                      <span className="font-semibold text-[var(--lg-text-primary)]">
                        @{username}
                      </span>{" "}
                      {interpolate(firstPublicReply)}
                    </div>
                  )}
                </>
              ) : (
                entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="space-y-1.5 rounded-xl bg-[var(--lg-surface)] p-2.5"
                  >
                    <p className="text-[var(--lg-text-primary)]">
                      <span className="font-semibold">@test_follower</span>{" "}
                      {entry.text}
                    </p>
                    {entry.matched ? (
                      <p className="ml-3 border-l-2 border-[var(--lg-glass-border)] pl-2.5 text-[var(--lg-text-muted)]">
                        <span className="font-semibold text-[var(--lg-text-primary)]">
                          @{username}
                        </span>{" "}
                        {publicReplyEnabled && triggerType === "COMMENT"
                          ? interpolate(firstPublicReply)
                          : "Matched — DM dispatched."}
                      </p>
                    ) : (
                      <p style={{ color: "var(--lg-negative-text)" }}>
                        No active rule matched this text.
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <label htmlFor="sim-phone-input" className="sr-only">
                Test comment or message
              </label>
              <input
                id="sim-phone-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  triggerType === "COMMENT"
                    ? "Type a test comment..."
                    : "Type a test message..."
                }
                className="h-10 min-w-0 flex-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)]"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send test event"
                className="lg-prominent inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-45"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </form>
          </div>
        )}

        {/* STAGE 3: DM (Follow Gate -> Main DM / Carousel -> 23h Follow-Up) */}
        {view === "dm" && (
          <div className="space-y-2.5">
            <div className="flex justify-end">
              <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[var(--lg-accent-fill)] px-3.5 py-2 text-xs text-white">
                {latestMatch?.text ||
                  (keywords.split(",")[0] || "LINK").trim()}
              </div>
            </div>

            {requireFollow && (
              <div className="max-w-[92%] rounded-2xl rounded-bl-sm bg-[var(--lg-surface-2)] p-3 text-xs leading-relaxed text-[var(--lg-text-primary)]">
                <p className="mb-1 font-mono text-[9px] font-semibold uppercase tracking-wide text-[var(--lg-accent-text)]">
                  Step 1 · Follow Gate
                </p>
                <p className="whitespace-pre-wrap">
                  {interpolate(
                    followPromptMessage ||
                      "Please follow our page first, then tap confirm."
                  )}
                </p>
                <div className="mt-2.5 flex min-h-[34px] items-center justify-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-[11px] font-semibold text-[var(--lg-text-primary)]">
                  {followButtonLabel || "Yes, I followed!"}
                </div>
              </div>
            )}

            {messageFormat === "CAROUSEL" && validCards.length > 0 ? (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {validCards.slice(0, 3).map((card, idx) => (
                  <div
                    key={idx}
                    className="w-[210px] shrink-0 overflow-hidden rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]"
                  >
                    {card.imageUrl ? (
                      <img
                        src={card.imageUrl}
                        alt=""
                        className="h-24 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-20 items-center justify-center bg-[var(--lg-surface)] text-[var(--lg-text-muted)]">
                        <ImageIcon className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                    <div className="space-y-1 p-3">
                      <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                        {card.title}
                      </p>
                      {card.subtitle && (
                        <p className="line-clamp-2 text-[11px] text-[var(--lg-text-muted)]">
                          {card.subtitle}
                        </p>
                      )}
                      {card.buttonTitle && (
                        <div className="mt-2 flex min-h-[32px] items-center justify-between gap-1 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2.5 text-[11px] font-semibold text-[var(--lg-accent-text)]">
                          <span className="truncate">{card.buttonTitle}</span>
                          <span className="shrink-0 font-mono text-[9px] text-[var(--lg-text-muted)]">
                            {ctrPercent}% CTR
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="max-w-[92%] rounded-2xl rounded-bl-sm bg-[var(--lg-surface-2)] p-3 text-xs leading-relaxed text-[var(--lg-text-primary)]">
                {requireFollow && (
                  <p
                    className="mb-1 font-mono text-[9px] font-semibold uppercase tracking-wide"
                    style={{ color: "var(--lg-positive-text)" }}
                  >
                    Step 2 · Unlocked DM
                  </p>
                )}
                <p className="whitespace-pre-wrap">
                  {interpolate(dmMessage || "Write your DM message.")}
                </p>
                {buttonTitle && buttonUrl && (
                  <div className="mt-2.5 flex min-h-[36px] items-center justify-between gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-[11px] font-semibold text-[var(--lg-accent-text)]">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{buttonTitle}</span>
                    </span>
                    <span className="shrink-0 rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--lg-text-muted)]">
                      {ctrPercent}% CTR
                    </span>
                  </div>
                )}
                {button2Title && button2Url && (
                  <div className="mt-1.5 flex min-h-[36px] items-center justify-between gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-[11px] font-semibold text-[var(--lg-accent-text)]">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <ExternalLink
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{button2Title}</span>
                    </span>
                    <span className="shrink-0 rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--lg-text-muted)]">
                      tracked
                    </span>
                  </div>
                )}
              </div>
            )}

            {followUpEnabled && followUpMessage.trim() && (
              <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-dashed border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-3 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                <p className="mb-1 font-mono text-[9px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                  +{followUpDelayHours}h Follow-Up Nudge
                </p>
                <p className="whitespace-pre-wrap">
                  {interpolate(followUpMessage)}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
