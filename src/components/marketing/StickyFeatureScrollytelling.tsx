"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import InstagramDmPhonePreview from "./InstagramDmPhonePreview";

interface ScrollyChapter {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  metric: string;
  href: string;
  ctaLabel: string;
  surfaceColor: string;
  reelCaption: string;
  incomingUser: string;
  incomingText: string;
  dmIntro: string;
  dmButton: string;
  dmButton2?: string;
  requireFollow?: boolean;
  followUpMessage?: string;
  avgCtrLabel?: string;
}

const CHAPTERS: ScrollyChapter[] = [
  {
    id: "comment-dm",
    eyebrow: "01 · COMMENT TO DM",
    title: "Turn comments into conversations that sell",
    description:
      "Every time someone drops your keyword on a Reel or post, cylrcDM replies publicly in the comments and slides your exact link straight into their inbox.",
    metric: "3x–5x more clicks than 'link in bio'",
    href: "/features/comment-to-dm",
    ctaLabel: "Explore Comment-to-DM",
    surfaceColor: "#fff100",
    reelCaption: "Comment KIT for my 2026 Creator Kit!",
    incomingUser: "sara.creates",
    incomingText: "KIT please! Need this setup 🙌",
    dmIntro:
      "Hey {username}! Thanks for commenting. Here is your free 2026 Creator Kit:",
    dmButton: "Download Kit",
    dmButton2: "Watch Walkthrough",
    avgCtrLabel: "69%",
  },
  {
    id: "follow-gate",
    eyebrow: "02 · FOLLOW TO DM",
    title: "Grow real followers from every viral Reel",
    description:
      "Stop giving away freebies to lurkers who scroll away. Politely ask commenters to follow your account first, and unlock your link the second they tap Follow.",
    metric: "Up to 3.4x faster follower growth",
    href: "/features/follow-gate",
    ctaLabel: "Explore Follow to DM",
    surfaceColor: "#98e891",
    reelCaption: "Comment PRESET — followers get my LUT pack free!",
    incomingUser: "leo.frames",
    incomingText: "PRESET 🔥",
    requireFollow: true,
    dmIntro:
      "Hey {username}! Thanks for following — here is your direct download for the LUT pack:",
    dmButton: "Unlock Free LUT Pack",
    avgCtrLabel: "74%",
  },
  {
    id: "story-live",
    eyebrow: "03 · STORIES & IG LIVE",
    title: "Engage followers instantly while you're offline",
    description:
      "Turn Story replies and fast-moving Instagram Live comments into instant VIP discount codes, booking links, and visual product carousels — 24/7.",
    metric: "Zero missed leads while you sleep",
    href: "/features/story-and-live-triggers",
    ctaLabel: "Explore Stories & Live",
    surfaceColor: "#96dae2",
    reelCaption: "Story Reply · 24h Flash Drop",
    incomingUser: "nina.studio",
    incomingText: "VIP",
    dmIntro:
      "Hey {username}! You caught the 24h Story drop — use code VIP25 at checkout:",
    dmButton: "Claim 25% VIP Offer",
    avgCtrLabel: "62%",
  },
  {
    id: "ctr-crm",
    eyebrow: "04 · CLICK TRACKING & FOLLOW-UPS",
    title: "Personal conversations; profitable conversations",
    description:
      "See which Reels actually drive clicks, collect emails right inside the chat, and automatically send a friendly 23-hour reminder to anyone who forgot to tap.",
    metric: "+28% extra clicks recovered automatically",
    href: "/features/contacts-and-ctr-analytics",
    ctaLabel: "Explore Click Tracking",
    surfaceColor: "#d2b6de",
    reelCaption: "Smart 23-Hour Reminder",
    incomingUser: "alex.creates",
    incomingText: "GUIDE",
    dmIntro:
      "Hey {username}! Thanks for commenting. Here is your Growth Guide:",
    dmButton: "Open Growth Guide",
    followUpMessage:
      "Hey {username}, just checking in — did you grab the Growth Guide link above?",
    avgCtrLabel: "69%",
  },
];

export default function StickyFeatureScrollytelling() {
  const [activeIdx, setActiveIdx] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const nodes = stepRefs.current.filter(Boolean) as HTMLDivElement[];
    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-chapter-idx"));
            if (!Number.isNaN(idx)) setActiveIdx(idx);
          }
        }
      },
      {
        rootMargin: "-35% 0px -45% 0px",
        threshold: 0.1,
      }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  const current = CHAPTERS[activeIdx] || CHAPTERS[0];

  return (
    <section
      aria-labelledby="scrolly-heading"
      className="bg-blueprint-grid relative border-y border-[#0f0f0f]/15 py-16 transition-colors duration-500 md:py-24"
      style={{ backgroundColor: current.surfaceColor }}
    >
      <div className="mc-fluid">
        <div className="max-w-2xl">
          <span className="inline-flex rounded-full bg-[#0f0f0f] px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-wider text-white">
            Scale Up Your Best Conversations
          </span>
          <h2
            id="scrolly-heading"
            className="heading-balance mt-4 font-display text-[clamp(2.1rem,4.2vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.035em] text-[#0f0f0f]"
          >
            Put Instagram growth on autopilot.
          </h2>
        </div>

        {/* Desktop 2-column scrollytelling */}
        <div className="mt-12 hidden md:grid md:grid-cols-12 md:gap-10 lg:gap-14">
          <div className="space-y-20 py-4 md:col-span-6">
            {CHAPTERS.map((ch, idx) => {
              const isActive = idx === activeIdx;
              return (
                <div
                  key={ch.id}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  data-chapter-idx={idx}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`cursor-pointer rounded-[28px] p-8 transition-opacity duration-300 ${
                    isActive
                      ? "bg-white text-[#0f0f0f] shadow-[0_18px_45px_rgba(15,15,15,0.12)] opacity-100"
                      : "bg-white/60 text-[#0f0f0f] opacity-65 hover:opacity-95"
                  }`}
                >
                  <span className="inline-flex rounded-full bg-[#0f0f0f] px-3 py-1 font-mono text-[11px] font-bold uppercase text-white">
                    {ch.eyebrow}
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-bold leading-tight tracking-tight text-[#0f0f0f] lg:text-[28px]">
                    {ch.title}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-[#333333]">
                    {ch.description}
                  </p>
                  <p className="mt-4 inline-block rounded-full bg-[#f5f5f5] px-3.5 py-1 font-mono text-xs font-semibold text-[#0f0f0f]">
                    {ch.metric}
                  </p>
                  <div className="mt-5">
                    <Link
                      href={ch.href}
                      className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0f0f0f] underline decoration-2 underline-offset-4 hover:opacity-75"
                    >
                      <span>{ch.ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="md:col-span-6">
            <div className="sticky top-28 mx-auto max-w-[520px]">
              <InstagramDmPhonePreview
                accountHandle={current.incomingUser}
                followerName={current.incomingUser}
                incomingText={current.incomingText}
                triggerType={current.id === "story-live" ? "STORY_REPLY" : "COMMENT"}
                postCaption={current.reelCaption}
                requireFollow={Boolean(current.requireFollow)}
                dmMessage={current.dmIntro}
                buttonTitle={current.dmButton}
                button2Title={current.dmButton2}
                followUpEnabled={Boolean(current.followUpMessage)}
                followUpDelayHours={23}
                followUpMessage={current.followUpMessage}
                avgCtrLabel={current.avgCtrLabel}
              />
            </div>
          </div>
        </div>

        {/* Mobile stacked color cards */}
        <div className="mt-8 grid gap-5 md:hidden">
          {CHAPTERS.map((ch) => (
            <article
              key={ch.id}
              className="rounded-[26px] border border-[#0f0f0f]/12 bg-white p-5 text-[#0f0f0f] shadow-lg sm:p-6"
            >
              <span
                className="inline-flex rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#0f0f0f]"
                style={{ backgroundColor: ch.surfaceColor }}
              >
                {ch.eyebrow}
              </span>
              <h3 className="mt-3 font-display text-2xl font-bold leading-snug text-[#0f0f0f]">
                {ch.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#333333]">
                {ch.description}
              </p>

              <div className="mt-5">
                <InstagramDmPhonePreview
                  accountHandle={ch.incomingUser}
                  followerName={ch.incomingUser}
                  incomingText={ch.incomingText}
                  postCaption={ch.reelCaption}
                  requireFollow={Boolean(ch.requireFollow)}
                  dmMessage={ch.dmIntro}
                  buttonTitle={ch.dmButton}
                  button2Title={ch.dmButton2}
                  followUpEnabled={Boolean(ch.followUpMessage)}
                  followUpDelayHours={23}
                  followUpMessage={ch.followUpMessage}
                  avgCtrLabel={ch.avgCtrLabel}
                  compact={true}
                />
              </div>

              <Link
                href={ch.href}
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#0f0f0f] underline underline-offset-4"
              >
                <span>{ch.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
