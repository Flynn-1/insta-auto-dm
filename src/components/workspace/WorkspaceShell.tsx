"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Film,
  LogOut,
  Settings,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import type { AuthUser } from "./types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Reel Studio", shortLabel: "Studio", icon: Film },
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
    <div className="min-h-screen bg-canvas text-ink md:flex">
      <LiquidGlassFilter />
      {/* Desktop sidebar */}
      <aside className="hidden md:sticky md:top-0 md:z-10 md:flex md:h-screen md:w-[240px] md:shrink-0 md:flex-col md:justify-between md:border-r md:border-black/[0.09] md:bg-rail md:p-4">
        <div className="space-y-8">
          <Link
            href="/dashboard"
            className="flex min-h-[44px] items-center gap-2.5 rounded-[10px] px-2"
          >
            <BrandLogo size={36} />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold tracking-tight text-ink">
                AutoDM Studio
              </p>
              <p className="truncate text-xs text-muted">Meta API Console</p>
            </div>
          </Link>

          <nav aria-label="Workspace navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-[44px] items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition ${
                    active
                      ? "bg-surface text-ink shadow-sm"
                      : "text-muted hover:bg-surface-hover hover:text-ink"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-cobalt"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? "text-cobalt" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hairline rounded-xl bg-surface p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="hairline mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-canvas px-3 text-xs font-semibold text-ink transition hover:bg-surface-hover active:scale-[0.98] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col pb-[96px] md:pb-0">
        {/* Mobile header */}
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-black/[0.09] bg-canvas/95 px-4 backdrop-blur md:hidden">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-2"
          >
            <BrandLogo size={32} className="rounded-lg" />
            <span className="font-display text-sm font-semibold text-ink">
              AutoDM Studio
            </span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Sign out"
            className="hairline inline-flex h-10 w-10 items-center justify-center rounded-lg bg-surface text-ink"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>

      {/* Floating transparent edge-refracted Liquid Glass mobile bottom bar with jelly pill */}
      <nav
        aria-label="Mobile workspace navigation"
        style={{ bottom: "max(12px, env(safe-area-inset-bottom))" }}
        className="fixed inset-x-4 z-20 md:hidden"
      >
        <div className="lg-clear-glass mx-auto max-w-[400px] rounded-full p-1.5">
          <div className="relative grid grid-cols-3">
            {/* Shared sliding active pill translated via transform only */}
            <span
              aria-hidden="true"
              className="jelly-pill-track pointer-events-none absolute inset-y-0 left-0"
              style={{
                width: `${100 / NAV_ITEMS.length}%`,
                transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
              }}
            >
              <span
                key={bounceKey}
                className={`block h-full w-full rounded-full bg-surface shadow-sm ${
                  bounceKey > 0 ? "jelly-pill-squish" : ""
                }`}
              />
            </span>

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative z-10 flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                    active ? "text-cobalt" : "text-ink/80"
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
