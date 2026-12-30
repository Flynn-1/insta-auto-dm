"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, UserPlus } from "lucide-react";
import JellyTabs from "@/components/ui/JellyTabs";
import InstagramDmPhonePreview from "./InstagramDmPhonePreview";
import type { ScenarioPreviewItem } from "@/lib/featuredScenarios";

export default function SeeItInActionStage({
  scenarios,
}: {
  scenarios: ScenarioPreviewItem[];
}) {
  const [selectedId, setSelectedId] = useState<string>(
    scenarios[0]?.id || "comment-link"
  );

  const tpl =
    scenarios.find((t) => t.id === selectedId) || scenarios[0];

  if (!tpl) return null;

  const sampleKeyword =
    tpl.keywords
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)[0] || "LINK";

  return (
    <section
      id="see-it-in-action"
      aria-labelledby="action-stage-heading"
      className="cv-auto mc-fluid py-16 md:py-24"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex rounded-full bg-[#f5f5f5] px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-wider text-[#0f0f0f]">
            See It In Action…
          </span>
          <h2
            id="action-stage-heading"
            className="heading-balance mt-3 font-display text-[clamp(2rem,3.8vw,3.2rem)] font-bold leading-[1.05] tracking-[-0.035em] text-[#0f0f0f]"
          >
            From simple welcome messages to automated sales funnels.
          </h2>
        </div>
        <Link
          href="/templates"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0f0f0f] underline decoration-2 underline-offset-4 hover:opacity-70"
        >
          <span>Explore all 29 templates</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-8 overflow-x-auto pb-2 no-scrollbar">
        <JellyTabs<string>
          ariaLabel="Interactive DM automation scenarios"
          variant="editorial"
          value={selectedId}
          onChange={setSelectedId}
          className="flex-nowrap"
          items={scenarios.map((s) => ({
            value: s.id,
            label: <span className="font-mono text-xs uppercase">{s.tabLabel}</span>,
          }))}
        />
      </div>

      <div className="mt-6 grid gap-6 rounded-[26px] border border-[#0f0f0f]/10 bg-[#f5f5f5] p-5 sm:rounded-[32px] sm:p-8 md:min-h-[544px] md:grid-cols-12 md:items-center lg:gap-10">
        {/* Left: Scenario Breakdown */}
        <div className="min-w-0 md:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#fff100] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#0f0f0f]">
              {tpl.triggerBucket.replace("_", " ")}
            </span>
            {tpl.requireFollow && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#79ff72] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#0f0f0f]">
                <UserPlus className="h-3 w-3" aria-hidden="true" />
                Follow Check
              </span>
            )}
            {tpl.followUpEnabled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#d2b6de] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#0f0f0f]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {tpl.followUpDelayHours || 23}h Follow-Up
              </span>
            )}
          </div>

          <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#0f0f0f] sm:text-3xl">
            {tpl.title}
          </h3>
          <p className="mt-3 text-base leading-relaxed text-[#333333]">
            {tpl.businessValue || tpl.description}
          </p>

          <dl className="mt-6 grid gap-3 rounded-2xl border border-[#0f0f0f]/10 bg-white p-4 text-xs">
            <div className="flex items-start justify-between gap-4">
              <dt className="font-mono uppercase text-[#666666]">
                Trigger Keywords
              </dt>
              <dd className="font-mono font-bold text-[#0f0f0f]">
                {tpl.keywords || "Any reply"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-t border-[#0f0f0f]/10 pt-2.5">
              <dt className="font-mono uppercase text-[#666666]">Setup Time</dt>
              <dd className="font-semibold text-[#007257]">Under 60 seconds</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/templates/${tpl.id}`}
              className="kinetic-cta inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-full bg-[#0f0f0f] px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-white transition-colors hover:bg-[#fa0cf7] hover:text-[#0f0f0f]"
            >
              <span className="kinetic-roll-mask">
                <span className="kinetic-roll-primary">
                  <span>Check It Out</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="kinetic-roll-clone" aria-hidden="true">
                  <span>Check It Out</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </span>
            </Link>
            <Link
              href={`/dashboard/studio?template=${encodeURIComponent(tpl.id)}&mode=${tpl.mode}`}
              rel="nofollow"
              className="kinetic-cta inline-flex min-h-[48px] items-center whitespace-nowrap rounded-full border border-[#0f0f0f]/20 bg-white px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100]"
            >
              Use Template Free
            </Link>
          </div>
        </div>

        {/* Right: Authentic Instagram Direct Conversation Chat Preview */}
        <div className="min-w-0 md:col-span-6">
          <div className="mx-auto max-w-[520px]">
            <InstagramDmPhonePreview
              accountHandle="alex.creates"
              followerName="alex.creates"
              incomingText={sampleKeyword}
              triggerType={tpl.triggerBucket}
              publicReply={tpl.publicReplyFirst}
              requireFollow={tpl.requireFollow}
              followPromptMessage={
                tpl.followPromptMessage ||
                "Hey {username}! Please follow our page first so I can send you the link, then tap the button below."
              }
              followButtonLabel={tpl.followButtonLabel || "Yes, I followed!"}
              dmMessage={tpl.dmMessage}
              buttonTitle={tpl.buttonTitle}
              carouselCards={tpl.carouselCards}
              ctaHref={`/dashboard/studio?template=${encodeURIComponent(tpl.id)}&mode=${tpl.mode}`}
              ctaRel="nofollow"
              followUpEnabled={Boolean(tpl.followUpEnabled)}
              followUpDelayHours={tpl.followUpDelayHours || 23}
              followUpMessage={
                tpl.followUpEnabled
                  ? "Hey {username}, just checking in — did you grab the link above?"
                  : undefined
              }
              avgCtrLabel="69%"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
