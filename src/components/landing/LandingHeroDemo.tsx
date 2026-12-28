"use client";

import React, { useState } from "react";
import { CheckCircle2, Film, Link2, MessageCircle, Send } from "lucide-react";

interface DemoEntry {
  id: string;
  user: string;
  text: string;
  matched: boolean;
}

const QUICK_CHIPS = ["LINK", "GUIDE", "Send it please"];

export default function LandingHeroDemo() {
  const [view, setView] = useState<"reel" | "dm">("reel");
  const [draft, setDraft] = useState("");
  const [entries, setEntries] = useState<DemoEntry[]>([
    {
      id: "seed-1",
      user: "maya_designs",
      text: "LINK please!",
      matched: true,
    },
  ]);

  const submitComment = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    const matched =
      lower.includes("link") ||
      lower.includes("guide") ||
      lower.includes("send");

    setEntries((prev) => [
      ...prev.slice(-2),
      {
        id: `${Date.now()}`,
        user: "you_preview",
        text: clean,
        matched,
      },
    ]);
    setDraft("");
    if (matched) {
      setView("dm");
    }
  };

  const latestMatch = [...entries].reverse().find((e) => e.matched);

  return (
    <div className="hairline card-shadow mx-auto w-full max-w-[390px] rounded-[24px] bg-surface p-3">
      {/* Inner concentric radius: 24 - 12 = 12px */}
      <div className="overflow-hidden rounded-[14px] bg-canvas">
        {/* Top segmented view switcher */}
        <div
          role="tablist"
          aria-label="Preview view"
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
            Reel comments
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
            DM delivered
            {latestMatch && (
              <span className="h-2 w-2 rounded-full bg-mint" aria-hidden="true" />
            )}
          </button>
        </div>

        {view === "reel" ? (
          <div className="space-y-3 p-4">
            {/* Reel frame preview */}
            <div className="relative overflow-hidden rounded-xl bg-ink p-4 text-canvas">
              <div className="flex items-center justify-between text-[11px] text-stone-300">
                <span className="font-semibold text-canvas">@studio_creator</span>
                <span className="font-mono uppercase">Reel</span>
              </div>
              <p className="mt-6 font-display text-lg font-semibold leading-snug">
                Comment &ldquo;LINK&rdquo; for my free Notion Creator Kit.
              </p>
              <p className="mt-1.5 text-xs text-stone-400">
                Rule active: contains link, guide, send
              </p>
            </div>

            {/* Live comment thread */}
            <ul className="space-y-2.5 text-xs" aria-live="polite">
              {entries.map((entry) => (
                <li key={entry.id} className="space-y-1">
                  <p className="text-ink">
                    <span className="font-semibold">@{entry.user}</span>{" "}
                    {entry.text}
                  </p>
                  {entry.matched ? (
                    <p className="pl-3 text-muted">
                      <span className="font-semibold text-ink">
                        @studio_creator
                      </span>{" "}
                      Just sent it to your DMs!
                    </p>
                  ) : (
                    <p className="pl-3 text-muted">
                      No rule keyword matched.
                    </p>
                  )}
                </li>
              ))}
            </ul>

            {/* Quick chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => submitComment(chip)}
                  className="hairline min-h-[34px] rounded-full bg-surface px-3 text-xs font-medium text-ink transition hover:bg-surface-hover active:scale-[0.98]"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Interactive comment input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitComment(draft);
              }}
              className="flex items-center gap-2 pt-1"
            >
              <label htmlFor="hero-demo-comment" className="sr-only">
                Test comment
              </label>
              <input
                id="hero-demo-comment"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a comment..."
                className="hairline h-11 min-w-0 flex-1 rounded-[10px] bg-surface px-3 text-sm text-ink placeholder:text-stone-400 focus:border-cobalt"
              />
              <button
                type="submit"
                aria-label="Send test comment"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-cobalt text-white transition hover:bg-cobalt-hover active:scale-[0.98]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4 p-4">
            <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
              <div className="flex items-center gap-2.5">
                <div
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-canvas"
                >
                  S
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink">
                    @studio_creator
                  </p>
                  <p className="text-[11px] text-muted">Automated reply</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2.5 py-1 text-[11px] font-semibold text-mint">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Sent
              </span>
            </div>

            {latestMatch && (
              <p className="text-xs text-muted">
                Triggered by{" "}
                <span className="font-semibold text-ink">
                  @{latestMatch.user}
                </span>{" "}
                commenting &ldquo;{latestMatch.text}&rdquo;
              </p>
            )}

            <div className="hairline max-w-[92%] rounded-2xl rounded-tl-sm bg-surface p-3.5 text-sm leading-relaxed text-ink shadow-sm">
              <p>
                Hey! Thanks for commenting. Here is your Notion Creator Kit:
              </p>
              <a
                href="#how-it-works"
                className="mt-3 flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-cobalt-soft px-3 text-xs font-semibold text-cobalt transition hover:opacity-90"
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                Open Creator Kit
              </a>
            </div>

            <button
              type="button"
              onClick={() => setView("reel")}
              className="hairline inline-flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-surface px-4 text-xs font-semibold text-ink transition hover:bg-surface-hover"
            >
              Try another comment
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
