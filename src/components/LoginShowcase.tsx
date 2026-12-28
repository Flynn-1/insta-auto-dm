"use client";

import React, { useState } from "react";
import { CornerDownRight, ExternalLink, MessageCircle } from "lucide-react";

type ScenarioId = "reel" | "story" | "dm";

interface Scenario {
  id: ScenarioId;
  tabLabel: string;
  context: string;
  keyword: string;
  senderHandle: string;
  senderInitials: string;
  incomingText: string;
  publicReply?: string;
  publicReplyTime?: string;
  dmText: string;
  ctaLabel: string;
  ctaDomain: string;
  deliveryTime: string;
  sentToday: string;
  conversionLabel: string;
}

const SCENARIOS: Scenario[] = [
  {
    id: "reel",
    tabLabel: "Reel Comment",
    context: 'REEL · "My 2026 Creator Kit"',
    keyword: "LINK",
    senderHandle: "@maya.studio",
    senderInitials: "MS",
    incomingText: "LINK please! Need this template",
    publicReply: "Just sent it to your DMs!",
    publicReplyTime: "0.4s",
    dmText: "Hey Maya! Here's the free Creator Kit you asked for:",
    ctaLabel: "Download Creator Kit",
    ctaDomain: "cylrc.com/kit",
    deliveryTime: "0.4s",
    sentToday: "142 sent today",
    conversionLabel: "68% link CTR",
  },
  {
    id: "story",
    tabLabel: "Story Reply",
    context: 'STORY · "Weekend Flash Drop"',
    keyword: "SAVE",
    senderHandle: "@dev.karthik",
    senderInitials: "DK",
    incomingText: "SAVE",
    dmText: "You're in! Use code SAVE20 at checkout before midnight:",
    ctaLabel: "Claim 20% Off",
    ctaDomain: "cylrc.com/offer",
    deliveryTime: "0.3s",
    sentToday: "89 sent today",
    conversionLabel: "54% link CTR",
  },
  {
    id: "dm",
    tabLabel: "DM Keyword",
    context: "INBOX · Direct Message",
    keyword: "PRICING",
    senderHandle: "@nina.designs",
    senderInitials: "ND",
    incomingText: "Hey, can you share your pricing?",
    dmText: "Thanks for reaching out! Here's our current packages & booking link:",
    ctaLabel: "View Packages",
    ctaDomain: "cylrc.com/pricing",
    deliveryTime: "0.3s",
    sentToday: "36 sent today",
    conversionLabel: "41% booked",
  },
];

export default function LoginShowcase() {
  const [activeId, setActiveId] = useState<ScenarioId>("reel");
  const scenario = SCENARIOS.find((s) => s.id === activeId) ?? SCENARIOS[0];

  return (
    <div className="mt-6">
      {/* Scenario selector */}
      <div
        role="tablist"
        aria-label="Automation use-case preview"
        className="mb-4 inline-flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#221F1B] p-1"
      >
        {SCENARIOS.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(item.id)}
              className={`min-h-[38px] whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F08A68] active:scale-[0.98] ${
                isActive
                  ? "bg-[#F7F5F0] text-[#181613]"
                  : "text-[#B8B2A6] hover:text-[#F7F5F0]"
              }`}
            >
              {item.tabLabel}
            </button>
          );
        })}
      </div>

      {/* Trigger card */}
      <div className="rounded-2xl border border-white/10 bg-[#221F1B] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#B8B2A6]">
            {scenario.context}
          </span>
          <span className="inline-flex items-center rounded-full border border-[#F08A68]/30 bg-[#F08A68]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#F08A68]">
            Keyword: &quot;{scenario.keyword}&quot;
          </span>
        </div>

        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#2B2722] text-[11px] font-semibold text-[#F7F5F0]"
          >
            {scenario.senderInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#F7F5F0]">
                {scenario.senderHandle}
              </span>
              <span className="text-[11px] text-[#B8B2A6]">just now</span>
            </div>
            <p className="mt-1 text-sm text-[#F7F5F0]">
              &quot;{scenario.incomingText}&quot;
            </p>
          </div>
        </div>

        {scenario.publicReply && (
          <div className="ml-8 mt-3 flex items-center gap-2 rounded-lg border border-white/[0.06] bg-[#2B2722]/70 px-3 py-2">
            <CornerDownRight
              className="h-3.5 w-3.5 shrink-0 text-[#F08A68]"
              aria-hidden="true"
            />
            <span className="truncate text-xs text-[#F7F5F0]">
              <strong className="font-semibold">@yourbrand:</strong>{" "}
              {scenario.publicReply}
            </span>
            <span className="ml-auto shrink-0 font-mono text-[11px] tabular-nums text-[#B8B2A6]">
              {scenario.publicReplyTime}
            </span>
          </div>
        )}
      </div>

      {/* Flow connector */}
      <div className="flex flex-col items-center">
        <div aria-hidden="true" className="h-4 w-px bg-white/15" />
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#221F1B] px-3 py-1 text-[11px] font-medium text-[#B8B2A6]">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#86EFAC]"
          />
          <span>Matched rule · Sent via Meta API</span>
        </div>
        <div aria-hidden="true" className="h-4 w-px bg-white/15" />
      </div>

      {/* Delivered DM card */}
      <div className="rounded-2xl border border-white/10 bg-[#221F1B] p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageCircle
              className="h-3.5 w-3.5 text-[#F08A68]"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold text-[#F7F5F0]">
              @yourbrand
            </span>
            <span className="text-[11px] text-[#B8B2A6]">Instagram DM</span>
          </div>
          <span className="font-mono text-[11px] font-medium text-[#86EFAC]">
            Delivered
          </span>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#2B2722] p-3.5">
          <p className="text-sm leading-relaxed text-[#F7F5F0]">
            {scenario.dmText}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-[#B93D17] px-3.5 py-2.5 text-white">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">
                {scenario.ctaLabel}
              </p>
              <p className="truncate font-mono text-[11px] text-white/80">
                {scenario.ctaDomain}
              </p>
            </div>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums text-[#B8B2A6]">
          <span className="text-[#86EFAC]">
            Delivered in {scenario.deliveryTime}
          </span>
          <span aria-hidden="true">·</span>
          <span>{scenario.sentToday}</span>
          <span aria-hidden="true">·</span>
          <span>{scenario.conversionLabel}</span>
        </div>
      </div>
    </div>
  );
}
