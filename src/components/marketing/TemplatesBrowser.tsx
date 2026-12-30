"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Search, UserPlus, Workflow, Zap } from "lucide-react";
import JellyTabs from "@/components/ui/JellyTabs";
import {
  AUTOMATION_TEMPLATES,
  TEMPLATE_GOALS,
  TEMPLATE_TRIGGERS,
  type TemplateGoal,
  type TemplateTriggerBucket,
} from "@/lib/templates";

type GoalFilter = "ALL" | TemplateGoal;
type TriggerFilter = "ALL" | TemplateTriggerBucket;

const CARD_PASTELS = ["#fff100", "#98e891", "#96dae2", "#d2b6de", "#e1e090"];

export default function TemplatesBrowser() {
  const [query, setQuery] = useState("");
  const [goal, setGoal] = useState<GoalFilter>("ALL");
  const [trigger, setTrigger] = useState<TriggerFilter>("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AUTOMATION_TEMPLATES.filter((tpl) => {
      if (goal !== "ALL" && !tpl.goals.includes(goal)) return false;
      if (trigger !== "ALL" && tpl.triggerBucket !== trigger) return false;
      if (!q) return true;
      return (
        tpl.title.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.keywords.toLowerCase().includes(q)
      );
    });
  }, [query, goal, trigger]);

  return (
    <div>
      {/* Search + Jelly Filter Controls */}
      <div className="space-y-4 rounded-[28px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-5 sm:p-6">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525252]"
            aria-hidden="true"
          />
          <label htmlFor="template-search-input" className="sr-only">
            Search 29 Instagram automation templates
          </label>
          <input
            id="template-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search templates (e.g. giveaway, follow, story, coupon, email)..."
            className="h-12 w-full rounded-full border border-[#0f0f0f]/15 bg-white pl-11 pr-5 text-base text-[#0f0f0f] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:outline-none sm:text-sm"
          />
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="overflow-x-auto no-scrollbar">
            <JellyTabs<GoalFilter>
              ariaLabel="Filter templates by goal"
              size="sm"
              variant="editorial"
              value={goal}
              onChange={setGoal}
              className="flex-nowrap !bg-white"
              items={[
                { value: "ALL", label: "All Goals" },
                ...TEMPLATE_GOALS.map((g) => ({
                  value: g.id,
                  label: g.label,
                })),
              ]}
            />
          </div>

          <div className="overflow-x-auto no-scrollbar">
            <JellyTabs<TriggerFilter>
              ariaLabel="Filter templates by trigger"
              size="sm"
              variant="editorial"
              value={trigger}
              onChange={setTrigger}
              className="flex-nowrap !bg-white"
              items={[
                { value: "ALL", label: "All Triggers" },
                ...TEMPLATE_TRIGGERS.map((t) => ({
                  value: t.id,
                  label: t.label,
                })),
              ]}
            />
          </div>
        </div>
      </div>

      <p className="mt-6 font-mono text-xs font-semibold uppercase text-[#525252]">
        Showing {filtered.length} of {AUTOMATION_TEMPLATES.length} ready-to-launch Instagram templates
      </p>

      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tpl, idx) => {
          const accent = CARD_PASTELS[idx % CARD_PASTELS.length];
          return (
            <Link
              key={tpl.id}
              href={`/templates/${tpl.id}`}
              className="group flex min-h-[228px] flex-col justify-between rounded-[26px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-6 transition hover:-translate-y-1 hover:border-[#0f0f0f] hover:bg-white hover:shadow-lg"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="rounded-full px-3 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]"
                    style={{ backgroundColor: accent }}
                  >
                    {tpl.triggerBucket.replace("_", " ")}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {tpl.requireFollow && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0f0f0f] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#79ff72]">
                        <UserPlus className="h-3 w-3" aria-hidden="true" />
                        Follow
                      </span>
                    )}
                    {tpl.followUpEnabled && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        23h
                      </span>
                    )}
                    {tpl.badges?.map((b) => (
                      <span
                        key={b}
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          b === "POPULAR"
                            ? "bg-[#fa0cf7] text-[#0f0f0f]"
                            : "bg-[#0f0f0f] text-white"
                        }`}
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                </div>

                <h2 className="mt-4 font-display text-xl font-bold leading-snug text-[#0f0f0f]">
                  {tpl.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#444444]">
                  {tpl.description}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#0f0f0f]/10 pt-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-[#525252]">
                  {tpl.mode === "quick" ? (
                    <>
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      Quick Setup
                    </>
                  ) : (
                    <>
                      <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
                      Flow Builder
                    </>
                  )}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase text-[#0f0f0f]">
                  Check it out
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
