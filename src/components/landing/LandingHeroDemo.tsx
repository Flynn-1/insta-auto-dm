"use client";

import React, { useState } from "react";
import { CheckCircle2, CornerDownRight, Link2, Send, XCircle } from "lucide-react";

const QUICK_KEYWORDS = ["LINK", "GUIDE", "PRICING"];

interface EventRun {
  comment: string;
  keyword: string | null;
  matched: boolean;
  latencyMs: number;
}

export default function LandingHeroDemo() {
  const [draft, setDraft] = useState("");
  const [run, setRun] = useState<EventRun>({
    comment: "LINK please!",
    keyword: "link",
    matched: true,
    latencyMs: 142,
  });

  const executeTest = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    const hit = ["link", "guide", "pricing", "send"].find((kw) =>
      lower.includes(kw)
    );
    setRun({
      comment: clean,
      keyword: hit || null,
      matched: Boolean(hit),
      latencyMs: hit ? 118 + (clean.length % 49) : 64,
    });
    setDraft("");
  };

  return (
    <div className="mx-auto w-full max-w-[540px]">
      {/* Content layer: zero glass on outer card or rows */}
      <div className="lg-squircle lg-surface-card p-3">
        <div className="lg-squircle-inner overflow-hidden bg-[var(--lg-surface-2)]">
          {/* Reel visual banner with floating Glass Element #2 (capsule keyword bar) */}
          <div className="relative bg-[#111827] px-5 pb-16 pt-5 text-[#f5f5f7]">
            <div className="flex items-center justify-between gap-2 text-xs text-[#d1d5db]">
              <span className="font-semibold text-[#f5f5f7]">
                @studio_creator
              </span>
              <span className="font-mono tabular-nums text-[#a1a1aa]">
                POST /api/webhook · {run.latencyMs} ms
              </span>
            </div>

            <p className="mt-6 max-w-[30ch] font-display text-xl font-semibold leading-snug tracking-tight text-white">
              Comment &ldquo;LINK&rdquo; below to get the Notion Creator Kit in
              your DMs.
            </p>

            {/* Glass element #2: single floating capsule pill bar over the Reel */}
            <div
              role="group"
              aria-label="Quick keyword triggers"
              className="lg-capsule absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-1.5 px-2 py-1.5"
            >
              <span className="pl-2 text-[11px] font-medium text-[var(--lg-text-muted)]">
                Try trigger:
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {QUICK_KEYWORDS.map((kw) => {
                  const active = run.keyword === kw.toLowerCase();
                  return (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => executeTest(kw)}
                      className={`min-h-[34px] whitespace-nowrap rounded-full px-3 font-mono text-[11px] font-semibold transition-transform active:scale-95 ${
                        active
                          ? "bg-[var(--lg-accent-fill)] text-white"
                          : "text-[var(--lg-text-primary)] hover:opacity-75"
                      }`}
                    >
                      {kw}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive custom comment input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeTest(draft);
            }}
            className="flex items-center gap-2 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-3"
          >
            <label htmlFor="lg-hero-comment" className="sr-only">
              Type a test Instagram comment
            </label>
            <input
              id="lg-hero-comment"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Or type any comment..."
              className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-sm text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)]"
            />
            <button
              type="submit"
              aria-label="Send test comment"
              className="lg-prominent inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          {/* Clean content-layer output pane */}
          <div className="space-y-3 p-4" aria-live="polite">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-mono text-[var(--lg-text-muted)]">
                &ldquo;{run.comment}&rdquo;
              </span>
              {run.matched ? (
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: "var(--lg-positive-bg)",
                    color: "var(--lg-positive-text)",
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Sent
                </span>
              ) : (
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: "var(--lg-negative-bg)",
                    color: "var(--lg-negative-text)",
                  }}
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  No match
                </span>
              )}
            </div>

            {run.matched ? (
              <div className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-4">
                <p className="text-sm leading-relaxed text-[var(--lg-text-primary)]">
                  Hey! Thanks for commenting. Here is the resource you asked for:
                </p>
                <a
                  href="#how-it-works"
                  className="lg-prominent mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold"
                >
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Open Creator Kit
                </a>
                <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--lg-text-muted)]">
                  <CornerDownRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--lg-accent-text)]"
                    aria-hidden="true"
                  />
                  Public reply: &ldquo;Just sent it to your DMs!&rdquo;
                </p>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-4 text-xs leading-relaxed text-[var(--lg-text-muted)]">
                No active keyword rule matched that comment. Tap{" "}
                <strong className="text-[var(--lg-text-primary)]">LINK</strong>,{" "}
                <strong className="text-[var(--lg-text-primary)]">GUIDE</strong>,
                or{" "}
                <strong className="text-[var(--lg-text-primary)]">
                  PRICING
                </strong>{" "}
                on the capsule bar above.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
