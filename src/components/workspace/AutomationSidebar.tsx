"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
  Bot,
  ListOrdered,
  Megaphone,
  SlidersHorizontal,
  Sparkles,
  Workflow,
} from "lucide-react";
import JellyNav from "@/components/ui/JellyNav";

const AUTOMATION_SUBNAV = [
  { href: "/dashboard/automations", label: "My Automations", icon: Workflow },
  { href: "/dashboard/ai-copilot", label: "AI Co-Pilot", icon: Bot },
  { href: "/dashboard/basic", label: "Basic", icon: SlidersHorizontal },
  { href: "/dashboard/sequences", label: "Sequences", icon: ListOrdered },
  { href: "/dashboard/growth", label: "Growth Tools", icon: Sparkles },
  { href: "/dashboard/broadcasts", label: "Broadcasts", icon: Megaphone },
];

export default function AutomationSidebar() {
  const pathname = usePathname();
  const activeHref =
    AUTOMATION_SUBNAV.find((item) => pathname.startsWith(item.href))?.href ??
    "";

  return (
    <>
      {/* Floating Liquid Glass secondary sidebar (desktop) */}
      <aside
        aria-label="Automation sections"
        className="lg-clear-glass lg-squircle hidden lg:sticky lg:top-3 lg:my-3 lg:mr-1 lg:block lg:h-[calc(100dvh-24px)] lg:w-[212px] lg:shrink-0 lg:p-3.5"
      >
        <p className="mb-3 px-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
          Automation
        </p>
        <JellyNav
          orientation="vertical"
          ariaLabel="Automation sections"
          items={AUTOMATION_SUBNAV}
          activeHref={activeHref}
        />
      </aside>

      {/* Tablet/mobile recessed glass pill track */}
      <div className="px-4 pb-1 pt-4 lg:hidden">
        <div className="no-scrollbar mx-auto max-w-[680px] overflow-x-auto rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-1 shadow-[inset_0_1px_0_var(--lg-gloss-rim)]">
          <JellyNav
            orientation="horizontal"
            ariaLabel="Automation sections"
            items={AUTOMATION_SUBNAV}
            activeHref={activeHref}
            className="w-full justify-between"
          />
        </div>
      </div>
    </>
  );
}
