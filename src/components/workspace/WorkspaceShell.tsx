"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Home,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  Workflow,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import AutomationSidebar from "./AutomationSidebar";
import type { AuthUser } from "./types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", shortLabel: "Home", icon: Home },
  {
    href: "/dashboard/contacts",
    label: "Contacts",
    shortLabel: "Contacts",
    icon: Users,
  },
  {
    href: "/dashboard/automations",
    label: "Automation",
    shortLabel: "Flows",
    icon: Workflow,
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    shortLabel: "Stats",
    icon: BarChart3,
  },
  {
    href: "/dashboard/activity",
    label: "Activity & Logs",
    shortLabel: "Activity",
    icon: Activity,
  },
  {
    href: "/dashboard/setup",
    label: "Settings",
    shortLabel: "Settings",
    icon: Settings,
  },
];

// Keep mobile bottom capsule to 5 touch-safe items (320px+).
const MOBILE_NAV_ITEMS = [
  NAV_ITEMS[0], // Home
  NAV_ITEMS[2], // Automation
  NAV_ITEMS[1], // Contacts
  NAV_ITEMS[4], // Activity
  NAV_ITEMS[5], // Settings
];

export default function WorkspaceShell({
  user,
  children,
}: {
  user: AuthUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [quotaUsed, setQuotaUsed] = useState<number>(0);
  const quotaMax = 1000;

  useEffect(() => {
    fetch("/api/logs")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.stats?.sentCount != null) {
          setQuotaUsed(Number(data.stats.sentCount) || 0);
        }
      })
      .catch(() => undefined);
  }, [pathname]);

  const isStudioRoute = pathname.startsWith("/dashboard/studio");
  const isSettingsRoute = pathname.startsWith("/dashboard/setup");
  const showAutomationSubnav =
    pathname.startsWith("/dashboard/automations") ||
    pathname.startsWith("/dashboard/basic") ||
    pathname.startsWith("/dashboard/sequences");

  useEffect(() => {
    if (isStudioRoute || isSettingsRoute) {
      setCollapsed(true);
    }
  }, [isStudioRoute, isSettingsRoute]);

  const isRouteActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/dashboard/automations") {
      return showAutomationSubnav || isStudioRoute;
    }
    return pathname.startsWith(href);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const quotaPct = Math.min(100, Math.round((quotaUsed / quotaMax) * 100));

  return (
    <div className="lg-page min-h-screen md:flex">
      <LiquidGlassFilter />

      {/* ManyChat-style collapsible left sidebar */}
      <aside
        className={`hidden transition-[width] duration-200 md:sticky md:top-0 md:z-10 md:flex md:h-screen md:shrink-0 md:flex-col md:justify-between md:border-r md:border-[var(--lg-glass-border)] md:bg-[var(--lg-surface)] ${
          collapsed ? "md:w-[72px] md:p-2.5" : "md:w-[248px] md:p-3.5"
        }`}
      >
        <div className="space-y-4">
          {/* Workspace Header */}
          <div
            className={`flex items-center ${
              collapsed ? "justify-center" : "justify-between gap-2 px-1"
            }`}
          >
            <Link
              href="/dashboard"
              title="AutoDM Studio"
              className="flex min-h-[42px] min-w-0 items-center gap-2.5 rounded-xl text-[var(--lg-text-primary)]"
            >
              <BrandLogo size={32} />
              {!collapsed && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-display text-sm font-semibold tracking-tight">
                      AutoDM
                    </p>
                    <span className="rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[var(--lg-text-muted)]">
                      Free
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[var(--lg-text-muted)]">
                    Creator Workspace
                  </p>
                </div>
              )}
            </Link>

            {!collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse navigation"
                title="Collapse sidebar"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand navigation"
              title="Expand sidebar"
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {/* Primary Nav */}
          <nav aria-label="Workspace navigation" className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-[40px] items-center rounded-xl text-[13px] font-medium transition-colors ${
                    collapsed ? "justify-center px-0" : "gap-3 px-3"
                  } ${
                    active
                      ? "bg-[var(--lg-surface-2)] font-semibold text-[var(--lg-text-primary)]"
                      : "text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)]/60 hover:text-[var(--lg-text-primary)]"
                  }`}
                >
                  {active && !collapsed && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[var(--lg-accent-fill)]"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[var(--lg-accent-text)]" : ""
                    }`}
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Quota Meter + User */}
        <div className="space-y-2.5">
          {!collapsed && (
            <div className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[var(--lg-text-primary)]">
                  Monthly DMs
                </span>
                <span className="font-mono tabular-nums text-[var(--lg-text-muted)]">
                  {quotaUsed} / {quotaMax}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--lg-surface)]">
                <div
                  className="h-full rounded-full bg-[var(--lg-accent-fill)] transition-[width] duration-300"
                  style={{ width: `${Math.max(quotaUsed > 0 ? 4 : 0, quotaPct)}%` }}
                />
              </div>
              <Link
                href="/dashboard/setup"
                className="mt-2.5 inline-flex min-h-[32px] w-full items-center justify-center rounded-lg bg-[var(--lg-accent-fill)] px-2.5 text-[11px] font-semibold text-white transition hover:opacity-90"
              >
                Manage Plan &amp; Setup
              </Link>
            </div>
          )}

          <div
            className={`flex items-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] ${
              collapsed ? "justify-center p-2" : "justify-between gap-2 p-2.5"
            }`}
          >
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                  {user.name}
                </p>
                <p className="truncate text-[10px] text-[var(--lg-text-muted)]">
                  {user.email}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)] transition hover:opacity-80 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col pb-[96px] md:pb-0">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 md:hidden">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-2 text-[var(--lg-text-primary)]"
          >
            <BrandLogo size={30} className="rounded-lg" />
            <span className="font-display text-sm font-semibold">AutoDM</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Sign out"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
          {showAutomationSubnav && <AutomationSidebar />}
          <main
            className={
              isStudioRoute || isSettingsRoute
                ? "flex w-full min-w-0 flex-1 flex-col"
                : "mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-7"
            }
          >
            {children}
          </main>
        </div>
      </div>

      {/* Floating mobile bottom capsule (5 touch-safe destinations) */}
      <nav
        aria-label="Mobile workspace navigation"
        style={{ bottom: "max(12px, env(safe-area-inset-bottom))" }}
        className="fixed inset-x-3 z-20 md:hidden"
      >
        <div className="lg-clear-glass mx-auto max-w-[460px] rounded-full p-1.5">
          <div className="grid grid-cols-5">
            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                    active
                      ? "bg-[var(--lg-surface)] text-[var(--lg-accent-text)] shadow-sm"
                      : "text-[var(--lg-text-primary)]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.shortLabel}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
