"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Home,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  Workflow,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import JellyNav from "@/components/ui/JellyNav";
import { fetchCachedJson, peekCachedJson, invalidateCachedJson } from "@/lib/clientCache";
import AutomationSidebar from "./AutomationSidebar";
import { PAID_PLANS_ENABLED } from "@/lib/billingConfig";
import type { AuthUser } from "./types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", shortLabel: "Home", icon: Home },
  {
    href: "/dashboard/inbox",
    label: "Live Chat",
    shortLabel: "Inbox",
    icon: MessageSquare,
  },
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
  NAV_ITEMS[1], // Live Chat (Inbox)
  NAV_ITEMS[3], // Automation
  NAV_ITEMS[2], // Contacts
  NAV_ITEMS[6], // Settings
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
  const userCollapsedRef = useRef<boolean | null>(null);
  const [quotaUsed, setQuotaUsed] = useState<number>(
    () =>
      Number(
        peekCachedJson<{ stats?: { sentCount?: number } }>("/api/logs")?.stats
          ?.sentCount
      ) || 0
  );
  const quotaMax = 1000;

  useEffect(() => {
    fetchCachedJson<{ stats?: { sentCount?: number } }>("/api/logs", 30_000)
      .then((data) => {
        if (data?.stats?.sentCount != null) {
          setQuotaUsed(Number(data.stats.sentCount) || 0);
        }
      })
      .catch(() => undefined);
  }, []);

  const isStudioRoute = pathname.startsWith("/dashboard/studio");
  const isInboxRoute = pathname.startsWith("/dashboard/inbox");
  const isSettingsRoute = pathname.startsWith("/dashboard/setup");
  const showAutomationSubnav =
    pathname.startsWith("/dashboard/automations") ||
    pathname.startsWith("/dashboard/ai-copilot") ||
    pathname.startsWith("/dashboard/basic") ||
    pathname.startsWith("/dashboard/sequences") ||
    pathname.startsWith("/dashboard/growth") ||
    pathname.startsWith("/dashboard/broadcasts");

  const autoCollapseRoute = isStudioRoute || isInboxRoute;

  useEffect(() => {
    if (autoCollapseRoute) {
      setCollapsed(true);
      return;
    }
    if (userCollapsedRef.current !== null) {
      setCollapsed(userCollapsedRef.current);
      return;
    }
    if (typeof window !== "undefined") {
      setCollapsed(window.innerWidth < 1024);
    }
  }, [autoCollapseRoute]);

  const isRouteActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/dashboard/automations") {
      return showAutomationSubnav || isStudioRoute;
    }
    return pathname.startsWith(href);
  };

  const activeNavHref =
    NAV_ITEMS.find((item) => isRouteActive(item.href))?.href ?? "";

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      invalidateCachedJson();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const quotaPct = Math.min(100, Math.round((quotaUsed / quotaMax) * 100));

  return (
    <div
      data-theme="light"
      className={`lg-page lg-ambient min-h-[100dvh] md:flex ${
        isInboxRoute ? "md:h-[100dvh] md:overflow-hidden" : ""
      }`}
    >
      <LiquidGlassFilter />

      {/* Floating Liquid Glass capsule sidebar (tablet & desktop) */}
      <aside
        className={`lg-clear-glass lg-squircle hidden transition-[width] duration-200 md:sticky md:top-3 md:z-10 md:m-3 md:flex md:h-[calc(100dvh-24px)] md:shrink-0 md:flex-col md:justify-between ${
          collapsed ? "md:w-[76px] md:p-2.5" : "md:w-[244px] md:p-3.5"
        }`}
      >
        <div className="space-y-4">
          {/* Workspace Header */}
          <div
            className={`flex items-center ${
              collapsed ? "justify-center" : "px-1"
            }`}
          >
            <Link
              href="/dashboard"
              title="cylrcDM Studio"
              className="flex min-h-[42px] min-w-0 items-center gap-2.5 rounded-xl text-[var(--lg-text-primary)]"
            >
              <BrandLogo size={32} priority />
              {!collapsed && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-display text-sm font-bold tracking-tight">
                      cylrcDM
                    </p>
                    <span className="rounded-full bg-[#fff100] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#0f0f0f]">
                      Free
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[var(--lg-text-muted)]">
                    Creator Workspace
                  </p>
                </div>
              )}
            </Link>
          </div>

          {/* Primary Nav */}
          <JellyNav
            orientation="vertical"
            ariaLabel="Workspace navigation"
            items={NAV_ITEMS}
            activeHref={activeNavHref}
            collapsed={collapsed}
          />
        </div>

        {/* Bottom Collapse Toggle + Quota Meter + User */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur();
              setCollapsed((prev) => {
                const next = !prev;
                userCollapsedRef.current = next;
                return next;
              });
            }}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={
              collapsed
                ? "lg-jelly-btn mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/60 text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
                : "lg-jelly-btn flex min-h-[40px] w-full items-center gap-2.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/60 px-3.5 text-xs font-medium text-[var(--lg-text-secondary)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
            }
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>Collapse</span>
              </>
            )}
          </button>

          {collapsed ? (
            <Link
              href="/dashboard/setup"
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
              }}
              title={`Monthly DMs: ${quotaUsed} / ${quotaMax}`}
              aria-label={`Monthly DMs: ${quotaUsed} of ${quotaMax}. ${PAID_PLANS_ENABLED ? "Manage Plan & Setup" : "Account & Settings"}`}
              className="lg-jelly-btn lg-liquid-pill mx-auto flex h-11 w-11 items-center justify-center rounded-full"
            >
              <svg
                viewBox="0 0 36 36"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <circle
                  cx="18"
                  cy="18"
                  r="13"
                  fill="none"
                  stroke="var(--lg-glass-border)"
                  strokeWidth="4.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="13"
                  fill="none"
                  stroke="#79ff72"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  transform="rotate(-90 18 18)"
                  strokeDasharray={81.68}
                  strokeDashoffset={
                    81.68 *
                    (1 - Math.max(quotaUsed > 0 ? 0.06 : 0, quotaPct / 100))
                  }
                />
              </svg>
            </Link>
          ) : (
            <div className="rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[var(--lg-text-primary)]">
                  Monthly DMs
                </span>
                <span className="font-mono tabular-nums text-[var(--lg-text-muted)]">
                  {quotaUsed} / {quotaMax}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e5e5e5]">
                <div
                  className="h-full rounded-full bg-[#0f0f0f] transition-[width] duration-300"
                  style={{ width: `${Math.max(quotaUsed > 0 ? 4 : 0, quotaPct)}%` }}
                />
              </div>
              <Link
                href="/dashboard/setup"
                className="lg-prominent mt-2.5 inline-flex min-h-[38px] w-full items-center justify-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold"
              >
                {PAID_PLANS_ENABLED ? "Manage Plan & Setup" : "Account & Settings"}
              </Link>
            </div>
          )}

          <div
            className={`flex items-center rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] ${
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
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
                handleSignOut();
              }}
              disabled={signingOut}
              aria-label="Sign out"
              title="Sign out"
              className="lg-jelly-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)] transition hover:opacity-80 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col pb-[calc(92px+env(safe-area-inset-bottom))] md:pb-0">
        <header className="sticky top-1.5 z-20 px-2.5 pt-[max(0.375rem,env(safe-area-inset-top))] md:hidden">
          <div className="lg-clear-glass mx-auto flex h-[54px] max-w-[460px] items-center justify-between rounded-full pl-2.5 pr-2">
            <Link
              href="/dashboard"
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full pr-2 text-[var(--lg-text-primary)]"
            >
              <BrandLogo size={30} priority className="rounded-full" />
              <span className="font-display text-sm font-semibold">cylrcDM</span>
            </Link>
            <button
              type="button"
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
                handleSignOut();
              }}
              disabled={signingOut}
              aria-label="Sign out"
              className="lg-jelly-btn inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
          {showAutomationSubnav && <AutomationSidebar />}
          <main
            className={
              isInboxRoute
                ? "flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden"
                : isStudioRoute || isSettingsRoute
                  ? "flex w-full min-w-0 flex-1 flex-col"
                  : "w-full min-w-0 flex-1 px-4 py-5 sm:px-5 md:px-6 md:py-6 lg:px-7"
            }
          >
            {children}
          </main>
        </div>
      </div>

      {/* Floating mobile bottom capsule (5 touch-safe destinations) */}
      <div
        style={{ bottom: "max(12px, env(safe-area-inset-bottom))" }}
        className="fixed inset-x-3 z-20 md:hidden"
      >
        <div className="lg-clear-glass mx-auto max-w-[460px] rounded-full p-1.5">
          <JellyNav
            orientation="horizontal"
            compact
            ariaLabel="Mobile workspace navigation"
            items={MOBILE_NAV_ITEMS}
            activeHref={activeNavHref}
          />
        </div>
      </div>
    </div>
  );
}
