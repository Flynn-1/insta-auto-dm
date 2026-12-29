"use client";

import React, { useState } from "react";
import {
  Clock,
  Image as ImageIcon,
  Instagram,
  Minus,
  Plus,
  UserPlus,
  Zap,
} from "lucide-react";
import type { CarouselCardItem, MatchMode, TriggerType } from "./types";

interface FlowCanvasViewProps {
  name: string;
  triggerType: TriggerType;
  mediaId: string;
  mediaThumbnail?: string;
  matchMode: MatchMode;
  keywords: string;
  dmMessage: string;
  buttonTitle: string;
  buttonUrl: string;
  button2Title: string;
  messageFormat: "TEXT" | "CAROUSEL";
  carouselCards: CarouselCardItem[];
  requireFollow: boolean;
  followPromptMessage: string;
  followButtonLabel: string;
  followUpEnabled: boolean;
  followUpDelayHours: number;
  followUpMessage: string;
  sends: number;
  clicks: number;
  ctrPercent: number;
  onEditStep: () => void;
}

export default function FlowCanvasView({
  name,
  triggerType,
  mediaId,
  mediaThumbnail,
  matchMode,
  keywords,
  dmMessage,
  buttonTitle,
  buttonUrl,
  button2Title,
  messageFormat,
  carouselCards,
  requireFollow,
  followPromptMessage,
  followButtonLabel,
  followUpEnabled,
  followUpDelayHours,
  followUpMessage,
  sends,
  clicks,
  ctrPercent,
  onEditStep,
}: FlowCanvasViewProps) {
  const [zoom, setZoom] = useState(1);

  const kwList = keywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const validCards = carouselCards.filter((c) => c.title.trim());

  const triggerTitle =
    triggerType === "COMMENT"
      ? `User comments on ${mediaId === "ALL" ? "any Post or Reel" : "your Post or Reel"}`
      : triggerType === "STORY_REPLY"
        ? "User replies to your Story"
        : triggerType === "STORY_MENTION"
          ? "User mentions you in a Story"
          : "User sends a Direct Message";

  return (
    <div className="flex min-h-[calc(100vh-56px)] flex-1 flex-col lg:flex-row">
      {/* Left Key Metrics Rail (ManyChat Flow Builder style) */}
      <aside className="w-full shrink-0 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5 lg:w-[272px] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--lg-text-primary)]">
            Key metrics
          </h2>
          <span className="rounded bg-[var(--lg-surface-2)] px-2 py-0.5 text-[10px] font-medium text-[var(--lg-text-muted)]">
            All triggers
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <MetricTile label="Sends" value={`${sends}`} />
          <MetricTile label="Clicks" value={`${clicks}`} />
          <MetricTile label="CTR" value={sends > 0 ? `${ctrPercent}%` : "0%"} />
          <MetricTile label="Steps" value={`${requireFollow ? 3 : 2}`} />
        </div>

        <div className="mt-5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3.5 text-xs text-[var(--lg-text-muted)]">
          <p className="font-semibold text-[var(--lg-text-primary)]">
            Flow: {name || "Untitled"}
          </p>
          <p className="mt-1 leading-relaxed">
            Click any card on the canvas to switch back and edit its text,
            buttons, or trigger rules.
          </p>
        </div>
      </aside>

      {/* Right Dot-Grid Flow Canvas */}
      <div className="mc-dot-canvas relative flex min-h-[520px] flex-1 items-center justify-center overflow-auto p-6">
        <div
          style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
          className="flex items-start gap-8 transition-transform duration-150"
        >
          {/* Node 1: Trigger ("When...") */}
          <button
            type="button"
            onClick={onEditStep}
            className="w-[238px] shrink-0 rounded-xl border border-[#e5e5e5] bg-white p-3.5 text-left text-[#18181b] shadow-lg transition hover:ring-2 hover:ring-[#0084ff]"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525b]">
              <Zap className="h-3.5 w-3.5 text-[#18181b]" aria-hidden="true" />
              When...
            </div>

            <div className="mt-2.5 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] p-2.5">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white">
                  <Instagram className="h-3 w-3" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold leading-snug text-[#18181b]">
                    {triggerTitle}
                  </p>
                  <p className="mt-1 text-[10px] text-[#52525b]">
                    {matchMode === "ANY"
                      ? "Any text matches"
                      : kwList.length > 0
                        ? `${matchMode}: ${kwList.slice(0, 3).join(", ")}`
                        : "Keywords not set"}
                  </p>
                </div>
              </div>
              {mediaThumbnail && (
                <img
                  src={mediaThumbnail}
                  alt=""
                  className="mt-2 h-14 w-full rounded-md object-cover"
                />
              )}
            </div>

            <p className="mt-2.5 text-right text-[10px] font-semibold text-[#71717a]">
              Then →
            </p>
          </button>

          <BezierConnector />

          {/* Optional Node 2: Follow Gate */}
          {requireFollow && (
            <>
              <button
                type="button"
                onClick={onEditStep}
                className="w-[238px] shrink-0 rounded-xl border border-[#e5e5e5] bg-white p-3.5 text-left text-[#18181b] shadow-lg transition hover:ring-2 hover:ring-[#0084ff]"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1d4ed8]">
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Follow Gate Check
                </div>
                <p className="mt-2 line-clamp-3 rounded-lg bg-[#f4f4f5] p-2.5 text-[11px] leading-snug text-[#27272a]">
                  {followPromptMessage ||
                    "Please follow our page first so I can send the link."}
                </p>
                <div className="mt-2 rounded-md border border-[#d4d4d8] bg-white px-2.5 py-1.5 text-center text-[10px] font-semibold">
                  {followButtonLabel || "Yes, I followed!"}
                </div>
                <p className="mt-2 text-right text-[10px] font-semibold text-[#16a34a]">
                  If following →
                </p>
              </button>

              <BezierConnector />
            </>
          )}

          {/* Node 3: Send Message (Text+Buttons OR Carousel) */}
          <button
            type="button"
            onClick={onEditStep}
            className="w-[258px] shrink-0 rounded-xl border border-[#e5e5e5] bg-white p-3.5 text-left text-[#18181b] shadow-lg transition hover:ring-2 hover:ring-[#0084ff]"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#52525b]">
              <Instagram className="h-3.5 w-3.5 text-[#d62976]" aria-hidden="true" />
              Send Message
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1 border-y border-[#f0f0f0] py-2 text-center">
              <div>
                <p className="font-mono text-xs font-bold tabular-nums text-[#0084ff]">
                  {sends}
                </p>
                <p className="text-[9px] text-[#71717a]">Sent</p>
              </div>
              <div>
                <p className="font-mono text-xs font-bold tabular-nums text-[#18181b]">
                  {clicks}
                </p>
                <p className="text-[9px] text-[#71717a]">Clicked</p>
              </div>
              <div>
                <p className="font-mono text-xs font-bold tabular-nums text-[#16a34a]">
                  {ctrPercent}%
                </p>
                <p className="text-[9px] text-[#71717a]">CTR</p>
              </div>
            </div>

            {messageFormat === "CAROUSEL" && validCards.length > 0 ? (
              <div className="mt-2.5 space-y-2">
                <p className="text-[10px] font-semibold text-[#52525b]">
                  Carousel ({validCards.length} cards)
                </p>
                <div className="flex gap-1.5 overflow-hidden">
                  {validCards.slice(0, 3).map((card, i) => (
                    <div
                      key={i}
                      className="min-w-0 flex-1 overflow-hidden rounded-lg border border-[#e5e5e5] bg-[#fafafa]"
                    >
                      {card.imageUrl ? (
                        <img
                          src={card.imageUrl}
                          alt=""
                          className="h-10 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 items-center justify-center text-[#a1a1aa]">
                          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                      )}
                      <p className="truncate px-1.5 py-1 text-[9px] font-semibold">
                        {card.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-2.5 space-y-2">
                <p className="line-clamp-4 rounded-lg bg-[#f4f4f5] p-2.5 text-[11px] leading-snug text-[#27272a]">
                  {dmMessage || "Write your DM message."}
                </p>
                {buttonTitle && buttonUrl && (
                  <div className="flex items-center justify-between gap-1 rounded-md border border-[#d4d4d8] px-2.5 py-1.5 text-[10px] font-semibold">
                    <span className="truncate">{buttonTitle}</span>
                    <span className="shrink-0 rounded bg-[#e0f2fe] px-1.5 py-0.5 font-mono text-[9px] text-[#0369a1]">
                      CTR {ctrPercent}%
                    </span>
                  </div>
                )}
                {button2Title && (
                  <div className="rounded-md border border-[#d4d4d8] px-2.5 py-1.5 text-center text-[10px] font-semibold">
                    {button2Title}
                  </div>
                )}
              </div>
            )}
          </button>

          {/* Optional Node 4: +23h Follow-Up */}
          {followUpEnabled && (
            <>
              <BezierConnector />
              <button
                type="button"
                onClick={onEditStep}
                className="w-[220px] shrink-0 rounded-xl border border-dashed border-[#a1a1aa] bg-white p-3.5 text-left text-[#18181b] shadow-lg transition hover:ring-2 hover:ring-[#0084ff]"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#52525b]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  +{followUpDelayHours}h Follow-Up
                </div>
                <p className="mt-2 line-clamp-3 rounded-lg bg-[#f4f4f5] p-2.5 text-[11px] leading-snug text-[#27272a]">
                  {followUpMessage || "Checking in — did you grab the link?"}
                </p>
              </button>
            </>
          )}
        </div>

        {/* Zoom Controls */}
        <div className="absolute bottom-5 right-5 flex flex-col gap-1 rounded-xl border border-white/10 bg-[#262626] p-1 shadow-lg">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(2))))}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3">
      <p className="text-[11px] font-medium text-[var(--lg-text-muted)]">
        {label}
      </p>
      <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--lg-text-primary)]">
        {value}
      </p>
    </div>
  );
}

function BezierConnector() {
  return (
    <svg
      width="44"
      height="24"
      viewBox="0 0 44 24"
      fill="none"
      aria-hidden="true"
      className="mt-14 shrink-0 text-[#737373]"
    >
      <path
        d="M0 12 C16 12, 24 12, 38 12"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M34 6 L42 12 L34 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
