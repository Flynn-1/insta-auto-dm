"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ArrowRight, Menu } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const NAV_LINKS = [
  { href: "#live-demo", label: "Live Demo" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#platform", label: "Platform" },
  { href: "/dashboard/setup", label: "Setup" },
];

export default function SiteNavbar({ isSignedIn }: { isSignedIn: boolean }) {
  const popoverRef = useRef<HTMLDivElement>(null);

  const closeMenu = () => {
    const el = popoverRef.current as (HTMLDivElement & { hidePopover?: () => void }) | null;
    if (el?.matches(":popover-open")) {
      el.hidePopover?.();
    }
  };

  return (
    <header className="sticky top-0 z-20 px-4 pt-3">
      {/* Glass element #1 (floating functional bar; no blur on nested children) */}
      <div className="lg-bar mx-auto flex h-[58px] max-w-[1160px] items-center justify-between gap-3 rounded-full pl-3 pr-2">
        <Link
          href="/"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-full pr-2 text-[var(--lg-text-primary)]"
        >
          <BrandLogo size={34} className="rounded-full" />
          <span className="whitespace-nowrap font-display text-[15px] font-semibold tracking-tight">
            AutoDM Studio
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-3.5 text-sm font-medium text-[var(--lg-text-secondary)] transition-opacity hover:opacity-75"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 md:flex">
          {!isSignedIn && (
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-3.5 text-sm font-medium text-[var(--lg-text-secondary)] transition-opacity hover:opacity-75"
            >
              Sign In
            </Link>
          )}
          <Link
            href={isSignedIn ? "/dashboard" : "/login"}
            className="lg-prominent inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-sm font-semibold"
          >
            {isSignedIn ? "Open Studio" : "Get Started"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Native HTML Popover trigger for mobile */}
        <button
          type="button"
          aria-label="Open navigation menu"
          {...({ popoverTarget: "lg-mobile-nav" } as React.ButtonHTMLAttributes<HTMLButtonElement>)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--lg-text-primary)] transition-opacity hover:opacity-75 md:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Native Popover mobile menu: built-in light-dismiss and Esc key */}
      <div
        ref={popoverRef}
        id="lg-mobile-nav"
        {...({ popover: "auto" } as React.HTMLAttributes<HTMLDivElement>)}
        className="lg-mobile-popover p-4 md:hidden"
      >
        <nav aria-label="Mobile navigation">
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={closeMenu}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-[var(--lg-text-primary)] transition-opacity hover:opacity-75"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-3 grid gap-2 border-t border-[var(--lg-glass-border)] pt-3">
            {!isSignedIn && (
              <Link
                href="/login"
                onClick={closeMenu}
                className="flex min-h-[44px] items-center justify-center rounded-full border border-[var(--lg-glass-border)] text-sm font-semibold text-[var(--lg-text-primary)]"
              >
                Sign In
              </Link>
            )}
            <Link
              href={isSignedIn ? "/dashboard" : "/login"}
              onClick={closeMenu}
              className="lg-prominent flex min-h-[44px] items-center justify-center gap-1.5 rounded-full text-sm font-semibold"
            >
              {isSignedIn ? "Open Studio" : "Get Started"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
