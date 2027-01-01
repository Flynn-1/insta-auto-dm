"use client";

import React, { useState } from "react";
import { ArrowDown, Send, Sparkles, UserCheck } from "lucide-react";
import JellySwitch from "@/components/ui/JellySwitch";
import JellyTabs from "@/components/ui/JellyTabs";
import InstagramDmPhonePreview from "@/components/marketing/InstagramDmPhonePreview";

interface PresetScenario {
  keyword: string;
  reelHook: string;
  publicReply: string;
  dmText: string;
  ctaText: string;
  ctaSecondary?: string;
  followUpText: string;
  badgeColor: string;
}

const SCENARIOS: Record<string, PresetScenario> = {
  LINK: {
    keyword: "LINK",
    reelHook: "Comment LINK and I'll DM you my free Creator Kit!",
    publicReply: "Just sent it to your DMs! ✨",
    dmText:
      "Hey {username}! Thanks for commenting. Here is your free 2026 Creator Kit:",
    ctaText: "Download Kit",
    ctaSecondary: "Watch Walkthrough",
    followUpText:
      "Hey {username}, just checking in — did you grab the Creator Kit link above?",
    badgeColor: "#fff100",
  },
  RECIPE: {
    keyword: "RECIPE",
    reelHook: "Comment RECIPE for the 15-minute high-protein pasta PDF!",
    publicReply: "Sent! Enjoy making it tonight 🍝",
    dmText:
      "Hey {username}! Here is the full recipe card + grocery list in one place:",
    ctaText: "Open Recipe Card",
    ctaSecondary: "Save Grocery List",
    followUpText:
      "Hey {username}, did you try the pasta recipe yet? Tap above if you missed it!",
    badgeColor: "#79ff72",
  },
  VIP: {
    keyword: "VIP",
    reelHook: "Comment VIP for early access + a secret 25% code!",
    publicReply: "You're on the list! Check your DMs 🔥",
    dmText:
      "Hey {username}! Welcome to early access — use VIP25 at checkout before midnight:",
    ctaText: "Shop 25% Off Now",
    followUpText:
      "Hey {username}, heads up — your VIP25 code expires tonight at midnight!",
    badgeColor: "#fa0cf7",
  },
};

const QUICK_KEYS = ["LINK", "RECIPE", "VIP"];

export default function LandingHeroDemo() {
  const [selectedKey, setSelectedKey] = useState<string>("LINK");
  const [customInput, setCustomInput] = useState("");
  const [submittedComment, setSubmittedComment] = useState(
    "Send me the LINK please!"
  );
  const [followGateOn, setFollowGateOn] = useState(true);
  const [isFollowingSimulated, setIsFollowingSimulated] = useState(true);

  const activeScenario = SCENARIOS[selectedKey] || SCENARIOS.LINK;

  const pickPreset = (kw: string) => {
    setSelectedKey(kw);
    setSubmittedComment(`${kw} please! 🙌`);
    setIsFollowingSimulated(true);
  };

  const applyNewComment = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const upper = trimmed.toUpperCase();
    const matched = QUICK_KEYS.find((k) => upper.includes(k));
    if (matched) setSelectedKey(matched);
    setSubmittedComment(trimmed);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyNewComment(customInput);
    setCustomInput("");
  };

  return (
    <div className="mx-auto w-full max-w-[1680px] rounded-[24px] border border-white/15 bg-[#161618] p-3.5 text-white shadow-2xl sm:rounded-[28px] sm:p-6 md:p-8 lg:p-9">
      <div className="grid gap-5 md:grid-cols-12 md:items-stretch lg:gap-8">
        {/* Left: Interactive Visual Automation Flow Builder */}
        <div className="flex min-w-0 flex-col justify-between rounded-[20px] border border-white/10 bg-[#1f1f23] p-4 sm:rounded-[22px] sm:p-6 md:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#fff100]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Interactive Flow Playground
              </span>
              <span className="rounded-full bg-[#79ff72]/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#79ff72]">
                Live Preview
              </span>
            </div>

            {/* Flow Step 1: Trigger Keyword */}
            <div className="mt-5 rounded-2xl border border-white/12 bg-[#141416] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-white/60">
                  1 · When someone comments
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]"
                  style={{ backgroundColor: activeScenario.badgeColor }}
                >
                  Keyword: {activeScenario.keyword}
                </span>
              </div>
              <p className="mt-2 font-display text-base font-semibold text-white">
                &ldquo;{activeScenario.reelHook}&rdquo;
              </p>

              <div className="mt-3.5">
                <JellyTabs<string>
                  ariaLabel="Choose a sample keyword trigger"
                  value={selectedKey}
                  onChange={pickPreset}
                  size="sm"
                  variant="dark"
                  items={QUICK_KEYS.map((kw) => ({
                    value: kw,
                    label: <span className="font-mono font-bold">{kw}</span>,
                  }))}
                />
              </div>
            </div>

            <div
              className="my-2 flex justify-center text-white/35"
              aria-hidden="true"
            >
              <ArrowDown className="h-4 w-4" />
            </div>

            {/* Flow Step 2: Optional Follow Gate Switch */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/12 bg-[#141416] px-4 py-3.5">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#79ff72]/15 text-[#79ff72]">
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    Ask to follow first
                  </p>
                  <p className="text-xs text-white/60">
                    Only unlock the link once they follow you
                  </p>
                </div>
              </div>

              <JellySwitch
                checked={followGateOn}
                ariaLabel="Toggle ask to follow first"
                variant="dark"
                onChange={(next) => {
                  setFollowGateOn(next);
                  setIsFollowingSimulated(true);
                }}
              />
            </div>
          </div>

          {/* Interactive Test Comment Form */}
          <form onSubmit={handleCommentSubmit} className="mt-5 pt-2">
            <label
              htmlFor="hero-comment-input"
              className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-white/65"
            >
              Test it yourself — type a comment below:
            </label>
            <div className="flex items-center gap-2">
              <input
                id="hero-comment-input"
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder={`Try "${activeScenario.keyword}"...`}
                className="h-11 min-w-0 flex-1 rounded-full border border-white/20 bg-black/50 px-4 text-base text-white placeholder:text-white/45 focus:border-[#fff100] focus:outline-none sm:h-12 sm:px-5 sm:text-sm"
              />
              <button
                type="submit"
                aria-label="Send test comment"
                className="kinetic-cta inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#fff100] px-4 font-mono text-xs font-bold uppercase text-[#0f0f0f] hover:bg-[#f2e200] sm:h-12 sm:gap-2 sm:px-5"
              >
                <span>Send</span>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>

        {/* Right: Authentic Instagram Direct Conversation Chat Preview */}
        <div aria-live="polite" className="min-w-0 md:col-span-5">
          <InstagramDmPhonePreview
            accountHandle="alex.creates"
            followerName="alex.creates"
            incomingText={submittedComment}
            postCaption={activeScenario.reelHook}
            publicReply={activeScenario.publicReply}
            requireFollow={followGateOn}
            followUnlocked={isFollowingSimulated}
            onUnlockFollow={() => setIsFollowingSimulated(true)}
            followButtonLabel="Yes, I followed!"
            dmMessage={activeScenario.dmText}
            buttonTitle={activeScenario.ctaText}
            button2Title={activeScenario.ctaSecondary}
            followUpEnabled={true}
            followUpDelayHours={23}
            followUpMessage={activeScenario.followUpText}
            avgCtrLabel="69%"
            onSendMessage={applyNewComment}
          />
        </div>
      </div>
    </div>
  );
}
