"use client";

import React, { useState } from "react";
import { CheckCircle2, Film, Link2, Loader2, MessageCircle, Send } from "lucide-react";
import type { MatchMode, TriggerType } from "./types";

interface PhoneSimulatorProps {
  username: string;
  triggerType: TriggerType;
  mediaCaption: string;
  matchMode: MatchMode;
  keywords: string;
  dmMessage: string;
  buttonTitle: string;
  buttonUrl: string;
  publicReplyEnabled: boolean;
  publicReplyText: string;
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
  matchMode,
  keywords,
  dmMessage,
  buttonTitle,
  buttonUrl,
  publicReplyEnabled,
  publicReplyText,
  canSimulateLive,
  onSimulateComment,
}: PhoneSimulatorProps) {
  const [view, setView] = useState<"reel" | "dm">("reel");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [entries, setEntries] = useState<SimEntry[]>([]);

  const latestMatch = [...entries].reverse().find((e) => e.matched);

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
      if (result.matched) {
        setView("dm");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      aria-label="Interactive phone preview"
      className="hairline card-shadow rounded-[24px] bg-surface p-3"
    >
      <div className="overflow-hidden rounded-[14px] bg-canvas">
        <div
          role="tablist"
          aria-label="Simulator view"
          className="grid grid-cols-2 border-b border-black/[0.08] bg-rail p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === "reel"}
            onClick={() => setView("reel")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
              view === "reel"
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            {triggerType === "COMMENT"
              ? "Reel & comments"
              : triggerType === "STORY_REPLY"
                ? "Story reply"
                : "Incoming DM"}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "dm"}
            onClick={() => setView("dm")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
              view === "dm"
                ? "bg-surface text-ink shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            DM inbox
            {latestMatch && (
              <span className="h-2 w-2 rounded-full bg-mint" aria-hidden="true" />
            )}
          </button>
        </div>

        {view === "reel" ? (
          <div className="space-y-3.5 p-4">
            <div className="rounded-xl bg-ink p-4 text-canvas">
              <div className="flex items-center justify-between text-[11px] text-stone-300">
                <span className="font-semibold text-canvas">@{username}</span>
                <span className="font-mono uppercase">{triggerType}</span>
              </div>
              <p className="mt-5 font-display text-base font-semibold leading-snug">
                {mediaCaption || "All Instagram Posts & Reels"}
              </p>
              <p className="mt-2 text-xs text-stone-400">
                Trigger:{" "}
                {matchMode === "ANY"
                  ? "any text"
                  : `${matchMode.toLowerCase()} "${keywords || "link"}"`}
              </p>
            </div>

            <div className="space-y-2.5 text-xs" aria-live="polite">
              {entries.length === 0 ? (
                <p className="rounded-lg bg-rail/70 px-3 py-2.5 text-muted">
                  {canSimulateLive
                    ? "Type a comment below to run a real database test against your saved rules."
                    : "Save a rule or add a Demo Account to run live database tests."}
                </p>
              ) : (
                entries.map((entry) => (
                  <div key={entry.id} className="space-y-1">
                    <p className="text-ink">
                      <span className="font-semibold">@test_follower</span>{" "}
                      {entry.text}
                    </p>
                    {entry.matched ? (
                      <p className="pl-3 text-muted">
                        <span className="font-semibold text-ink">
                          @{username}
                        </span>{" "}
                        {publicReplyEnabled && triggerType === "COMMENT"
                          ? publicReplyText || "Sent to your DMs!"
                          : "Matched rule — DM dispatched."}
                      </p>
                    ) : (
                      <p className="pl-3 text-[#991B1B]">
                        No active saved rule matched this text.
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
                className="hairline h-11 min-w-0 flex-1 rounded-[10px] bg-surface px-3 text-sm text-ink placeholder:text-stone-400 focus:border-cobalt"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send test event"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-cobalt text-white transition hover:bg-cobalt-hover active:scale-[0.98] disabled:opacity-50"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4 p-4">
            <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
              <div className="flex items-center gap-2.5">
                <div
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-semibold uppercase text-canvas"
                >
                  {username.slice(0, 1)}
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink">@{username}</p>
                  <p className="text-[11px] text-muted">Automated reply</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2.5 py-1 text-[11px] font-semibold text-mint">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                {latestMatch?.status || "Preview"}
              </span>
            </div>

            {latestMatch && (
              <p className="text-xs text-muted">
                Fired by{" "}
                <span className="font-semibold text-ink">
                  &ldquo;{latestMatch.text}&rdquo;
                </span>
              </p>
            )}

            <div className="hairline max-w-[92%] rounded-2xl rounded-tl-sm bg-surface p-3.5 text-sm leading-relaxed text-ink shadow-sm">
              <p className="whitespace-pre-wrap">
                {dmMessage || "Write your DM message in Step 2."}
              </p>
              {buttonTitle && buttonUrl && (
                <div className="mt-3 flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-cobalt-soft px-3 text-xs font-semibold text-cobalt">
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="truncate">{buttonTitle}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setView("reel")}
              className="hairline inline-flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-surface px-4 text-xs font-semibold text-ink transition hover:bg-surface-hover"
            >
              Back to test input
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
