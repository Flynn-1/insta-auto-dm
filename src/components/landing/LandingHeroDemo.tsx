"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  CornerDownRight,
  Link2,
  MessageCircle,
  Send,
  XCircle,
} from "lucide-react";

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
    comment: "Send me the LINK please!",
    keyword: "link",
    matched: true,
    latencyMs: 138,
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
      latencyMs: hit ? 112 + (clean.length % 54) : 58,
    });
    setDraft("");
  };

  return (
    <div className="lg-squircle lg-stage-backdrop mx-auto w-full max-w-[1120px] p-4 shadow-2xl shadow-black/25 sm:p-6 md:p-8">
      {/* Two crisp content-layer panels over the studio lighting mesh */}
      <div className="grid gap-4 md:grid-cols-2 md:gap-5">
        {/* Left pane: Incoming Reel comment */}
        <section
          aria-label="Incoming Instagram comment"
          className="lg-squircle-inner flex flex-col justify-between bg-[var(--lg-surface)] p-5 text-[var(--lg-text-primary)] shadow-lg shadow-black/15"
        >
          <div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <MessageCircle
                  className="h-4 w-4 text-[var(--lg-accent-text)]"
                  aria-hidden="true"
                />
                Reel Comment Event
              </span>
              <span className="font-mono tabular-nums text-[var(--lg-text-muted)]">
                {run.latencyMs} ms
              </span>
            </div>

            <p className="mt-5 font-display text-lg font-semibold leading-snug tracking-tight">
              &ldquo;Comment LINK and I&apos;ll DM my free Notion Creator
              Kit.&rdquo;
            </p>
            <p className="mt-1.5 text-xs text-[var(--lg-text-muted)]">
              @studio_creator · POST /api/webhook
            </p>
          </div>

          <div className="mt-6 rounded-xl bg-[var(--lg-surface-2)] p-3.5 text-xs">
            <p className="text-[var(--lg-text-secondary)]">
              <span className="font-semibold text-[var(--lg-text-primary)]">
                @maya_designs
              </span>{" "}
              {run.comment}
            </p>
            <p className="mt-2 font-mono text-[11px] text-[var(--lg-text-muted)]">
              match:{" "}
              {run.matched ? (
                <span className="font-semibold text-[var(--lg-positive-text)]">
                  CONTAINS(&ldquo;{run.keyword}&rdquo;)
                </span>
              ) : (
                <span className="font-semibold text-[var(--lg-negative-text)]">
                  NO_MATCH
                </span>
              )}{" "}
              · dedup: OK
            </p>
          </div>
        </section>

        {/* Right pane: Dispatched Private Reply DM */}
        <section
          aria-label="Dispatched Private Reply"
          aria-live="polite"
          className="lg-squircle-inner flex flex-col justify-between bg-[var(--lg-surface)] p-5 text-[var(--lg-text-primary)] shadow-lg shadow-black/15"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold">Dispatched Private Reply</span>
            {run.matched ? (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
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
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--lg-negative-bg)",
                  color: "var(--lg-negative-text)",
                }}
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Skipped
              </span>
            )}
          </div>

          {run.matched ? (
            <div className="mt-5 space-y-3">
              <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                Hey! Thanks for commenting. Here is your Notion Creator Kit:
              </p>
              <a
                href="#how-it-works"
                className="lg-prominent inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold"
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                Open Creator Kit
              </a>
              <p className="flex items-center gap-1.5 text-xs text-[var(--lg-text-muted)]">
                <CornerDownRight
                  className="h-3.5 w-3.5 shrink-0 text-[var(--lg-accent-text)]"
                  aria-hidden="true"
                />
                Public reply: &ldquo;Just sent it to your DMs!&rdquo;
              </p>
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-[var(--lg-glass-border)] p-4 text-xs leading-relaxed text-[var(--lg-text-muted)]">
              No reply dispatched because &ldquo;{run.comment}&rdquo; did not
              contain a configured keyword. Try{" "}
              <strong className="text-[var(--lg-text-primary)]">LINK</strong>,{" "}
              <strong className="text-[var(--lg-text-primary)]">GUIDE</strong>,
              or{" "}
              <strong className="text-[var(--lg-text-primary)]">PRICING</strong>{" "}
              in the glass bar below.
            </p>
          )}
        </section>
      </div>

      {/* Glass element #2: transparent edge-refracted floating command capsule over the color mesh */}
      <div className="lg-clear-glass mt-6 flex flex-col gap-2.5 rounded-[28px] p-2 sm:flex-row sm:items-center sm:rounded-full">
        <div
          role="group"
          aria-label="Quick trigger keywords"
          className="flex shrink-0 flex-wrap items-center gap-1 px-1"
        >
          {QUICK_KEYWORDS.map((kw) => {
            const active = run.keyword === kw.toLowerCase();
            return (
              <button
                key={kw}
                type="button"
                onClick={() => executeTest(kw)}
                className={`lg-capsule-press min-h-[40px] whitespace-nowrap rounded-full px-3.5 font-mono text-xs font-semibold ${
                  active
                    ? "bg-[var(--lg-accent-fill)] text-white"
                    : "text-white hover:opacity-80"
                }`}
              >
                {kw}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeTest(draft);
          }}
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <label htmlFor="stage-glass-input" className="sr-only">
            Type a custom comment to simulate
          </label>
          <input
            id="stage-glass-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type any comment to test the live edge-refracted bar..."
            className="h-11 min-w-0 flex-1 rounded-full bg-white/15 px-4 text-sm text-white placeholder:text-white/75 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          />
          <button
            type="submit"
            aria-label="Run comment simulation"
            className="lg-prominent inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
