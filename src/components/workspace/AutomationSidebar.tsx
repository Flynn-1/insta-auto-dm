"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ListOrdered, SlidersHorizontal, Workflow } from "lucide-react";
import JellyNav from "@/components/ui/JellyNav";

const AUTOMATION_SUBNAV = [
  { href: "/dashboard/automations", label: "My Automations", icon: Workflow },
  { href: "/dashboard/basic", label: "Basic", icon: SlidersHorizontal },
  { href: "/dashboard/sequences", label: "Sequences", icon: ListOrdered },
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
        className="lg-clear-glass lg-squircle hidden lg:sticky lg:top-3 lg:my-3 lg:mr-1 lg:block lg:h-[calc(100vh-24px)] lg:w-[212px] lg:shrink-0 lg:p-3.5"
      >
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
          Automation
        </p>
        <JellyNav
          orientation="vertical"
          ariaLabel="Automation sections"
          items={AUTOMATION_SUBNAV}
          activeHref={activeHref}
        />
      </aside>

      {/* Tablet/mobile floating Liquid Glass capsule */}
      <div className="px-3 pt-3 lg:hidden">
        <div className="lg-clear-glass mx-auto max-w-[460px] overflow-x-auto rounded-full p-1">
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
