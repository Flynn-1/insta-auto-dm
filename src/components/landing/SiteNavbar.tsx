"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  Flame,
  LayoutGrid,
  Menu,
  MessageCircle,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const PRODUCT_ITEMS = [
  {
    href: "/features/comment-to-dm",
    label: "Comment-to-DM",
    desc: "Auto-send links & replies from every post or Reel",
    badge: "bg-[#fff100]",
    icon: MessageCircle,
  },
  {
    href: "/features/follow-gate",
    label: "Follow to DM",
    desc: "Reward followers first before unlocking your link",
    badge: "bg-[#79ff72]",
    icon: UserCheck,
  },
  {
    href: "/features/story-and-live-triggers",
    label: "Stories & IG Live",
    desc: "Convert Story replies and Live comments 24/7",
    badge: "bg-[#96dae2]",
    icon: Sparkles,
  },
  {
    href: "/features/contacts-and-ctr-analytics",
    label: "Click Tracking & Nudges",
    desc: "Measure link clicks and send 23h reminders",
    badge: "bg-[#d2b6de]",
    icon: BarChart3,
  },
  {
    href: "/features/live-chat-inbox",
    label: "Live Chat Inbox",
    desc: "Jump into DMs personally with 1-click bot pause",
    badge: "bg-[#e1e090]",
    icon: Users,
  },
];

const SOLUTION_PERSONAS = [
  { href: "/creators", label: "For Creators & Coaches" },
  { href: "/agencies", label: "For Agencies & Brands" },
  { href: "/compare/manychat-alternative", label: "Why Switch to cylrcDM" },
];

const SOLUTION_PROBLEMS = [
  { href: "/solutions/viral-reel-comment-overload", label: "Can't keep up with comments" },
  { href: "/solutions/replace-link-in-bio", label: "Wrong link, wrong time" },
  { href: "/solutions/collect-emails-in-instagram-dms", label: "Renting your audience" },
  { href: "/solutions/no-per-contact-viral-tax", label: "Viral but overcharged" },
];

const DIRECT_LINKS = [
  { href: "/templates", label: "Templates" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs/setup", label: "How To" },
];

type PopoverEl = HTMLDivElement & {
  hidePopover?: () => void;
};

export default function SiteNavbar({
  isSignedIn: initialSignedIn = false,
}: {
  isSignedIn?: boolean;
}) {
  const [signedIn, setSignedIn] = useState(initialSignedIn);
  const [popoverTop, setPopoverTop] = useState(86);
  const barRef = useRef<HTMLDivElement>(null);
  const prodPopRef = useRef<PopoverEl>(null);
  const solPopRef = useRef<PopoverEl>(null);
  const mobilePopRef = useRef<PopoverEl>(null);

  useEffect(() => {
    setSignedIn(initialSignedIn);
    if (initialSignedIn) return;
    let active = true;

    const checkSession = () => {
      fetch("/api/auth/me", { credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (active && data?.user) setSignedIn(true);
        })
        .catch(() => {});
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(checkSession, { timeout: 1200 });
      return () => {
        active = false;
        win.cancelIdleCallback?.(id);
      };
    }

    const timer = window.setTimeout(checkSession, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [initialSignedIn]);

  const syncPopoverTop = () => {
    const rect = barRef.current?.getBoundingClientRect();
    if (rect) {
      setPopoverTop(Math.round(rect.bottom + 10));
    }
  };

  const closeAll = () => {
    for (const ref of [prodPopRef, solPopRef, mobilePopRef]) {
      if (ref.current?.matches(":popover-open")) {
        ref.current.hidePopover?.();
      }
    }
  };

  return (
    <header className="sticky top-2.5 z-30 -mb-[68px] w-full px-3 pt-2.5 sm:top-3.5 sm:-mb-[76px] sm:px-6 lg:px-10 xl:px-14">
      {/* Frosted Liquid Glass Floating Capsule Bar spanning fluid viewport width */}
      <div
        ref={barRef}
        className="mc-frosted-nav mx-auto flex h-[56px] w-full max-w-[1840px] items-center justify-between gap-2 rounded-full pl-3.5 pr-2 sm:h-[62px] sm:pl-5 sm:pr-2.5"
      >
        <Link
          href="/"
          className="inline-flex min-h-[44px] min-w-0 shrink-0 items-center gap-2 rounded-full pr-1.5 text-[#0f0f0f] sm:gap-2.5 sm:pr-2"
        >
          <BrandLogo size={30} priority className="rounded-full sm:h-8 sm:w-8" />
          <span className="truncate font-display text-base font-bold tracking-tight sm:text-lg">
            cylrcDM
          </span>
        </Link>

        {/* Tablet (iPad >= 768px) & Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 md:flex lg:gap-1"
        >
          <button
            type="button"
            aria-haspopup="menu"
            onPointerDown={syncPopoverTop}
            onFocus={syncPopoverTop}
            {...({
              popoverTarget: "mc-nav-products",
            } as React.ButtonHTMLAttributes<HTMLButtonElement>)}
            className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold text-[#0f0f0f] transition-colors hover:bg-black/[0.07] lg:px-4 lg:text-sm"
          >
            <span>Products</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-haspopup="menu"
            onPointerDown={syncPopoverTop}
            onFocus={syncPopoverTop}
            {...({
              popoverTarget: "mc-nav-solutions",
            } as React.ButtonHTMLAttributes<HTMLButtonElement>)}
            className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold text-[#0f0f0f] transition-colors hover:bg-black/[0.07] lg:px-4 lg:text-sm"
          >
            <span>Solutions</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
          </button>

          {DIRECT_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              prefetch={true}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold text-[#0f0f0f] transition-colors hover:bg-black/[0.07] lg:px-4 lg:text-sm"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Tablet & Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-1.5 md:flex lg:gap-2">
          {!signedIn && (
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#0f0f0f] transition-colors hover:bg-black/[0.07] lg:px-4 lg:text-xs"
            >
              Log In
            </Link>
          )}
          <Link
            href={signedIn ? "/dashboard" : "/login"}
            className="kinetic-cta inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#0f0f0f] px-4 font-mono text-[11px] font-bold uppercase tracking-[0.04em] text-white hover:bg-[#fa0cf7] hover:text-[#0f0f0f] lg:px-6 lg:text-xs"
          >
            <span className="kinetic-roll-mask">
              <span className="kinetic-roll-primary">
                <span>{signedIn ? "Open Studio" : "Get Started"}</span>
              </span>
              <span className="kinetic-roll-clone" aria-hidden="true">
                <span>{signedIn ? "Open Studio" : "Get Started"}</span>
              </span>
            </span>
          </Link>
        </div>

        {/* Compact Mobile CTA + Menu Trigger (< 768px, >=44px touch targets) */}
        <div className="flex shrink-0 items-center gap-1.5 md:hidden">
          <Link
            href={signedIn ? "/dashboard" : "/login"}
            className="kinetic-cta inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#0f0f0f] px-4 font-mono text-[11px] font-bold uppercase tracking-[0.03em] text-white hover:bg-[#fa0cf7] hover:text-[#0f0f0f]"
          >
            {signedIn ? "Studio" : "Start"}
          </Link>
          <button
            type="button"
            aria-label="Open navigation menu"
            onPointerDown={syncPopoverTop}
            onFocus={syncPopoverTop}
            {...({
              popoverTarget: "mc-mobile-nav",
            } as React.ButtonHTMLAttributes<HTMLButtonElement>)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#0f0f0f] transition-colors hover:bg-black/[0.07] active:scale-95"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* High-Contrast Frosted Liquid Glass Products Mega-Popover */}
      <div
        ref={prodPopRef}
        id="mc-nav-products"
        style={{ top: `${popoverTop}px` }}
        {...({ popover: "auto" } as React.HTMLAttributes<HTMLDivElement>)}
        className="lg-mega-popover mc-frosted-popover p-4 sm:p-5"
      >
        <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
          {PRODUCT_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeAll}
                className="flex min-h-[68px] items-start gap-3.5 rounded-2xl border border-transparent p-3 transition hover:border-[#0f0f0f]/12 hover:bg-[#f5f5f5]"
              >
                <span
                  className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#0f0f0f]/10 text-[#0f0f0f] ${item.badge}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0f0f0f]">{item.label}</p>
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-[#333333]">
                    {item.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0f0f0f] px-4 py-3 text-white sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2.5 text-xs">
            <LayoutGrid className="h-4 w-4 shrink-0 text-[#fff100]" aria-hidden="true" />
            <span>
              Explore <strong>29 plug-and-play Instagram templates</strong>
            </span>
          </div>
          <Link
            href="/templates"
            onClick={closeAll}
            className="kinetic-cta inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[#fff100] px-4 font-mono text-[11px] font-bold uppercase text-[#0f0f0f] hover:bg-[#f2e200]"
          >
            <span>Browse All</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* High-Contrast Frosted Liquid Glass Solutions Mega-Popover */}
      <div
        ref={solPopRef}
        id="mc-nav-solutions"
        style={{ top: `${popoverTop}px` }}
        {...({ popover: "auto" } as React.HTMLAttributes<HTMLDivElement>)}
        className="lg-mega-popover mc-frosted-popover p-5 sm:p-6"
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#404040]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              By Role
            </p>
            <ul className="mt-3 space-y-1">
              {SOLUTION_PERSONAS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={closeAll}
                    className="flex min-h-[44px] items-center justify-between rounded-xl px-3 text-sm font-bold text-[#0f0f0f] transition hover:bg-[#f5f5f5]"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#0f0f0f]/65" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#404040]">
              <Flame className="h-3.5 w-3.5 text-[#d900d6]" aria-hidden="true" />
              Problems We Solve
            </p>
            <ul className="mt-3 space-y-1">
              {SOLUTION_PROBLEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={closeAll}
                    className="flex min-h-[44px] items-center justify-between rounded-xl px-3 text-sm font-semibold text-[#0f0f0f] transition hover:bg-[#f5f5f5]"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#0f0f0f]/65" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* High-Contrast Frosted Liquid Glass Mobile Drawer */}
      <div
        ref={mobilePopRef}
        id="mc-mobile-nav"
        style={{ top: `${popoverTop}px`, maxHeight: `calc(100dvh - ${popoverTop + 16}px)` }}
        {...({ popover: "auto" } as React.HTMLAttributes<HTMLDivElement>)}
        className="lg-mobile-popover mc-frosted-popover no-scrollbar !inset-x-3 overflow-y-auto p-4 md:hidden"
      >
        <div className="mb-3 flex items-center justify-between border-b border-[#0f0f0f]/10 pb-2.5">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0f0f0f]">
            Menu
          </span>
          <button
            type="button"
            onClick={closeAll}
            aria-label="Close navigation menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#f5f5f5] text-[#0f0f0f] transition hover:bg-[#e5e5e5] active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile navigation" className="space-y-4">
          <div>
            <p className="px-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#404040]">
              Products
            </p>
            <ul className="mt-1 space-y-0.5">
              {PRODUCT_ITEMS.map((link) => {
                const Icon = link.icon;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={closeAll}
                      className="flex min-h-[44px] items-center gap-3 rounded-xl px-2.5 text-sm font-bold text-[#0f0f0f] hover:bg-[#f5f5f5]"
                    >
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#0f0f0f] ${link.badge}`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{link.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="border-t border-[#0f0f0f]/10 pt-3">
            <p className="px-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#404040]">
              Explore
            </p>
            <ul className="mt-1 grid grid-cols-1 gap-0.5 min-[380px]:grid-cols-2">
              {[...SOLUTION_PERSONAS, ...DIRECT_LINKS].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={closeAll}
                    className="flex min-h-[44px] items-center rounded-xl px-2.5 text-sm font-semibold text-[#0f0f0f] hover:bg-[#f5f5f5]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-2 border-t border-[#0f0f0f]/10 pt-3">
            {!signedIn && (
              <Link
                href="/login"
                onClick={closeAll}
                className="kinetic-cta flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full border border-[#0f0f0f]/20 bg-[#f5f5f5] px-5 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#eaeaea]"
              >
                Log In
              </Link>
            )}
            <Link
              href={signedIn ? "/dashboard" : "/login"}
              onClick={closeAll}
              className="kinetic-cta flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full bg-[#fa0cf7] px-5 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#0f0f0f] transition-colors hover:bg-[#e108de]"
            >
              {signedIn ? "Open Studio" : "Get Started Free"}
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
