"use client";

import React, { useState } from "react";
import { CheckCircle2, CornerDownRight, Link2, Send, Terminal } from "lucide-react";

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
    <div className="relative mx-auto w-full max-w-[540px]">
      {/* Subtle single focal radial tint behind console */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[32px]"
        style={{
          background:
            "radial-gradient(60% 60% at 50% 45%, rgba(56, 189, 248, 0.14), transparent 72%)",
        }}
      />

      <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#11141B] shadow-2xl shadow-black/50">
        {/* Console window bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#181C26] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <Terminal className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
            <code className="font-mono-code truncate font-medium text-[#F5F7FA]">
              POST /api/webhook
            </code>
          </div>
          <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums">
            <span className="rounded-md bg-[#15803D]/20 px-2 py-0.5 font-semibold text-[#86EFAC]">
              200 OK
            </span>
            <span className="text-[#94A3B8]">{run.latencyMs} ms</span>
          </div>
        </div>

        {/* Pane 1: Incoming comment & rule evaluation */}
        <div className="space-y-4 border-b border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#F5F7FA]">
              1. Incoming comment trigger
            </span>
            <span className="font-mono text-[11px] text-[#94A3B8]">
              Reel · @studio_creator
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_KEYWORDS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => executeTest(kw)}
                className="min-h-[34px] rounded-lg border border-white/[0.1] bg-[#181C26] px-3 font-mono text-xs font-medium text-[#E2E8F0] transition hover:border-[#38BDF8]/50 hover:text-white active:scale-[0.98]"
              >
                {kw}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeTest(draft);
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor="saas-hero-comment" className="sr-only">
              Type a test Instagram comment
            </label>
            <input
              id="saas-hero-comment"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Try any comment (e.g. Send the link!)"
              className="h-11 min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-[#090B0F] px-3.5 text-sm text-[#F5F7FA] placeholder:text-[#64748B] focus:border-[#38BDF8]"
            />
            <button
              type="submit"
              aria-label="Run webhook simulation"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8] text-[#090B0F] transition hover:bg-[#7DD3FC] active:scale-[0.98]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          {/* Event trace readout */}
          <div className="rounded-xl border border-white/[0.07] bg-[#090B0F] px-3.5 py-3 font-mono text-[11px] leading-relaxed">
            <p className="text-[#94A3B8]">
              comment:{" "}
              <span className="text-[#F5F7FA]">&ldquo;{run.comment}&rdquo;</span>
            </p>
            <p className="mt-1 text-[#94A3B8]">
              event: <span className="text-[#E2E8F0]">comments</span> · match:{" "}
              {run.matched ? (
                <span className="text-[#86EFAC]">
                  CONTAINS(&ldquo;{run.keyword}&rdquo;)
                </span>
              ) : (
                <span className="text-[#FCA5A5]">NO_MATCH</span>
              )}{" "}
              · dedup: <span className="text-[#38BDF8]">OK</span>
            </p>
          </div>
        </div>

        {/* Pane 2: Dispatched Instagram DM */}
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#F5F7FA]">
              2. Private reply dispatched
            </span>
            {run.matched ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                SENT
              </span>
            ) : (
              <span className="rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-semibold text-[#94A3B8]">
                SKIPPED
              </span>
            )}
          </div>

          {run.matched ? (
            <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#181C26] p-4">
              <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                <span className="font-semibold text-[#F5F7FA]">
                  @studio_creator
                </span>
                <span>→</span>
                <span>@test_follower</span>
              </div>
              <p className="text-sm leading-relaxed text-[#E2E8F0]">
                Hey! Thanks for commenting. Here is the resource you requested:
              </p>
              <a
                href="#architecture"
                className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#0369A1] px-3 text-xs font-semibold text-white transition hover:bg-[#0284C7]"
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                Open Creator Kit
              </a>
              <p className="flex items-center gap-1.5 pt-1 text-[11px] text-[#94A3B8]">
                <CornerDownRight className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                Public comment reply: &ldquo;Just sent it to your DMs!&rdquo;
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#090B0F] p-4 text-xs text-[#94A3B8]">
              No DM sent because &ldquo;{run.comment}&rdquo; did not match any
              keyword. Try clicking <strong className="text-[#F5F7FA]">LINK</strong>,{" "}
              <strong className="text-[#F5F7FA]">GUIDE</strong>, or{" "}
              <strong className="text-[#F5F7FA]">PRICING</strong> above.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
