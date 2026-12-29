"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Film,
  Link2,
  Loader2,
  MessageCircle,
  Send,
} from "lucide-react";
import JellyTabs from "@/components/ui/JellyTabs";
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
      className="lg-squircle-inner lg-surface-card overflow-hidden"
    >
      {/* Clean iOS-style top switcher */}
      <div className="border-b border-[var(--lg-glass-border)] p-3">
        <JellyTabs<"reel" | "dm">
          ariaLabel="Simulator view"
          value={view}
          onChange={setView}
          fullWidth
          size="sm"
          variant="light"
          items={[
            {
              value: "reel",
              label: (
                <>
                  <Film className="h-3.5 w-3.5" aria-hidden="true" />
                  {triggerType === "COMMENT"
                    ? "Reel & comments"
                    : triggerType === "STORY_REPLY"
                      ? "Story reply"
                      : "Incoming DM"}
                </>
              ),
            },
            {
              value: "dm",
              label: (
                <>
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  DM inbox
                  {latestMatch && (
                    <span
                      className="h-2 w-2 rounded-full"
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

      {/* Chat / comment canvas */}
      <div className="space-y-4 p-4">
        {/* Account header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--lg-accent-fill)] text-xs font-semibold uppercase text-white"
            >
              {username.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--lg-text-primary)]">
                @{username}
              </p>
              <p className="truncate text-xs text-[var(--lg-text-muted)]">
                {view === "reel" ? triggerType : "Automated reply"}
              </p>
            </div>
          </div>

          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: "var(--lg-positive-bg)",
              color: "var(--lg-positive-text)",
            }}
          >
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            {view === "dm" ? latestMatch?.status || "Preview" : "Ready"}
          </span>
        </div>

        {view === "reel" ? (
          <>
            <div className="rounded-2xl bg-[var(--lg-surface-2)] p-4">
              <p className="text-sm font-semibold leading-snug text-[var(--lg-text-primary)]">
                {mediaCaption || "All Instagram Posts & Reels"}
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-[var(--lg-text-muted)]">
                trigger:{" "}
                {matchMode === "ANY"
                  ? "any text"
                  : `${matchMode.toLowerCase()} "${keywords || "link"}"`}
              </p>
            </div>

            <div className="space-y-2.5 text-xs" aria-live="polite">
              {entries.length === 0 ? (
                <p className="px-1 text-[var(--lg-text-muted)]">
                  {canSimulateLive
                    ? "Type a comment below to run a live test against your saved rules."
                    : "Save a rule or add a Demo Account to run live database tests."}
                </p>
              ) : (
                entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="space-y-1.5 rounded-xl border border-[var(--lg-glass-border)] p-3"
                  >
                    <p className="text-[var(--lg-text-primary)]">
                      <span className="font-semibold">@test_follower</span>{" "}
                      {entry.text}
                    </p>
                    {entry.matched ? (
                      <p className="text-[var(--lg-text-muted)]">
                        <span className="font-semibold text-[var(--lg-text-primary)]">
                          @{username}
                        </span>{" "}
                        {publicReplyEnabled && triggerType === "COMMENT"
                          ? publicReplyText || "Sent to your DMs!"
                          : "Rule matched — DM dispatched."}
                      </p>
                    ) : (
                      <p style={{ color: "var(--lg-negative-text)" }}>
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
                className="h-11 min-w-0 flex-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-sm text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)]"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send test event"
                className="lg-prominent inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-45"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </form>
          </>
        ) : (
          <div className="space-y-3">
            {/* Simulated incoming message bubble */}
            <div className="flex justify-end">
              <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[var(--lg-accent-fill)] px-3.5 py-2.5 text-sm text-white">
                {latestMatch?.text || (keywords.split(",")[0] || "LINK").trim()}
              </div>
            </div>

            {/* Automated reply bubble */}
            <div className="max-w-[90%] rounded-2xl rounded-bl-sm bg-[var(--lg-surface-2)] p-3.5 text-sm leading-relaxed text-[var(--lg-text-primary)]">
              <p className="whitespace-pre-wrap">
                {dmMessage || "Write your DM message in Step 2."}
              </p>
              {buttonTitle && buttonUrl && (
                <div className="mt-3 flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-accent-text)]">
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="truncate">{buttonTitle}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setView("reel")}
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] transition-opacity hover:opacity-80"
            >
              Back to test input
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
