"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListOrdered, SlidersHorizontal, Workflow } from "lucide-react";

const AUTOMATION_SUBNAV = [
  { href: "/dashboard/automations", label: "My Automations", icon: Workflow },
  { href: "/dashboard/basic", label: "Basic", icon: SlidersHorizontal },
  { href: "/dashboard/sequences", label: "Sequences", icon: ListOrdered },
];

export default function AutomationSidebar() {
  const pathname = usePathname();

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
        <nav className="space-y-1">
          {AUTOMATION_SUBNAV.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`lg-jelly-btn flex min-h-[42px] items-center gap-3 rounded-full px-3.5 text-[13px] transition-colors ${
                  active
                    ? "lg-liquid-pill font-semibold text-[var(--lg-front-btn-text)]"
                    : "font-medium text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-2)]/60 hover:text-[var(--lg-text-primary)]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[var(--lg-accent-text)]" : ""
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Tablet/mobile horizontal strip */}
      <nav
        aria-label="Automation sections"
        className="flex gap-1.5 overflow-x-auto border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 py-2 lg:hidden"
      >
        {AUTOMATION_SUBNAV.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`lg-jelly-btn inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "lg-liquid-pill text-[var(--lg-front-btn-text)]"
                  : "text-[var(--lg-text-secondary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
