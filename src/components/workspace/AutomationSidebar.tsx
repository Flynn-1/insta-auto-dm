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
      {/* Desktop vertical secondary sidebar (ManyChat /cms pattern) */}
      <aside
        aria-label="Automation sections"
        className="hidden w-[204px] shrink-0 border-r border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-3 lg:block"
      >
        <p className="mb-2.5 px-2.5 text-xs font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
          Automation
        </p>
        <nav className="space-y-0.5">
          {AUTOMATION_SUBNAV.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-[var(--lg-surface-2)] font-semibold text-[var(--lg-text-primary)]"
                    : "text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)]/60 hover:text-[var(--lg-text-primary)]"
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
        className="flex gap-1 overflow-x-auto border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 py-2 lg:hidden"
      >
        {AUTOMATION_SUBNAV.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                  : "text-[var(--lg-text-muted)]"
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
