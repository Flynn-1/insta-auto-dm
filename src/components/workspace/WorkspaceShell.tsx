"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Film,
  LogOut,
  Settings,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import type { AuthUser } from "./types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Reel Studio", shortLabel: "Studio", icon: Film },
  {
    href: "/dashboard/basic",
    label: "Basic",
    shortLabel: "Basic",
    icon: SlidersHorizontal,
  },
  {
    href: "/dashboard/contacts",
    label: "Contacts",
    shortLabel: "Contacts",
    icon: Users,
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
    label: "Meta & Hostinger",
    shortLabel: "Setup",
    icon: Settings,
  },
];

// Keep the floating mobile bottom capsule at 5 touch-safe destinations (320px+).
const MOBILE_NAV_ITEMS = NAV_ITEMS.filter(
  (item) => item.href !== "/dashboard/analytics"
);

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

  const isRouteActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => isRouteActive(item.href))
  );
  const prevIndexRef = useRef(activeIndex);
  const [bounceKey, setBounceKey] = useState(0);

  useEffect(() => {
    if (prevIndexRef.current !== activeIndex) {
      prevIndexRef.current = activeIndex;
      setBounceKey((k) => k + 1);
    }
  }, [activeIndex]);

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

  return (
    <div className="lg-page min-h-screen md:flex">
      <LiquidGlassFilter />

      {/* Desktop sidebar — solid content-layer rail with vertical jelly active pill */}
      <aside className="hidden md:sticky md:top-0 md:z-10 md:flex md:h-screen md:w-[248px] md:shrink-0 md:flex-col md:justify-between md:border-r md:border-[var(--lg-glass-border)] md:bg-[var(--lg-surface)] md:p-4">
        <div className="space-y-8">
          <Link
            href="/dashboard"
            className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-2 text-[var(--lg-text-primary)]"
          >
            <BrandLogo size={36} />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold tracking-tight">
                AutoDM Studio
              </p>
              <p className="truncate text-xs text-[var(--lg-text-muted)]">
                Meta API Console
              </p>
            </div>
          </Link>

          <nav aria-label="Workspace navigation" className="relative space-y-1">
            {/* Shared vertical jelly sliding pill (44px row + 4px gap = 48px step) */}
            <span
              aria-hidden="true"
              className="jelly-pill-track pointer-events-none absolute left-0 right-0 top-0 h-[44px]"
              style={{
                transform: `translate3d(0, ${activeIndex * 48}px, 0)`,
              }}
            >
              <span
                key={bounceKey}
                className={`block h-full w-full rounded-xl bg-[var(--lg-surface-2)] ${
                  bounceKey > 0 ? "jelly-pill-squish" : ""
                }`}
              >
                <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-[var(--lg-accent-fill)]" />
              </span>
            </span>

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative z-10 flex h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                    active
                      ? "font-semibold text-[var(--lg-text-primary)]"
                      : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[var(--lg-accent-text)]" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--lg-text-primary)]">
              {user.name}
            </p>
            <p className="truncate text-xs text-[var(--lg-text-muted)]">
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition-opacity hover:opacity-80 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col pb-[100px] md:pb-0">
        {/* Mobile header */}
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 md:hidden">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-2 text-[var(--lg-text-primary)]"
          >
            <BrandLogo size={32} className="rounded-lg" />
            <span className="font-display text-sm font-semibold">
              AutoDM Studio
            </span>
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

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>

      {/* Floating transparent edge-refracted Liquid Glass mobile bottom capsule (5 tabs + jelly pill) */}
      <nav
        aria-label="Mobile workspace navigation"
        style={{ bottom: "max(12px, env(safe-area-inset-bottom))" }}
        className="fixed inset-x-3 z-20 md:hidden"
      >
        <div className="lg-clear-glass mx-auto max-w-[460px] rounded-full p-1.5">
          <div className="relative grid grid-cols-5">
            <span
              aria-hidden="true"
              className="jelly-pill-track pointer-events-none absolute inset-y-0 left-0"
              style={{
                width: `${100 / MOBILE_NAV_ITEMS.length}%`,
                transform: `translate3d(${Math.max(
                  0,
                  MOBILE_NAV_ITEMS.findIndex((item) => isRouteActive(item.href))
                ) * 100}%, 0, 0)`,
              }}
            >
              <span
                key={bounceKey}
                className={`block h-full w-full rounded-full bg-[var(--lg-surface)] shadow-sm ${
                  bounceKey > 0 ? "jelly-pill-squish" : ""
                }`}
              />
            </span>

            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative z-10 flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                    active
                      ? "text-[var(--lg-accent-text)]"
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
