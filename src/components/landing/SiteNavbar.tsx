"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const NAV_LINKS = [
  { href: "#live-demo", label: "Live Demo" },
  { href: "#architecture", label: "Architecture" },
  { href: "#platform", label: "Platform" },
  { href: "/dashboard/setup", label: "Setup" },
];

export default function SiteNavbar({ isSignedIn }: { isSignedIn: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header className="nav-glass sticky top-0 z-20 border-b border-white/[0.08] bg-[#090B0F]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-4 px-5 md:h-16 md:px-8">
        <Link
          href="/"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-lg"
        >
          <BrandLogo size={34} />
          <span className="whitespace-nowrap font-display text-[15px] font-semibold tracking-tight text-[#F5F7FA]">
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
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-medium text-[#94A3B8] transition hover:bg-white/[0.05] hover:text-[#F5F7FA]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          {!isSignedIn && (
            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium text-[#94A3B8] transition hover:text-[#F5F7FA]"
            >
              Sign in
            </Link>
          )}
          <Link
            href={isSignedIn ? "/dashboard" : "/login"}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#38BDF8] px-4 text-sm font-semibold text-[#090B0F] transition hover:bg-[#7DD3FC] active:scale-[0.98]"
          >
            {isSignedIn ? "Open Studio" : "Start free"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-[#11141B] text-[#F5F7FA] transition hover:bg-[#181C26] md:hidden"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile slide-down drawer */}
      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="border-t border-white/[0.08] bg-[#090B0F] px-5 pb-5 pt-3 md:hidden"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#CBD5E1] transition hover:bg-white/[0.06] hover:text-[#F5F7FA]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-4 grid gap-2 border-t border-white/[0.08] pt-4">
            {!isSignedIn && (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-lg border border-white/[0.12] bg-[#11141B] text-sm font-semibold text-[#F5F7FA]"
              >
                Sign in
              </Link>
            )}
            <Link
              href={isSignedIn ? "/dashboard" : "/login"}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#38BDF8] text-sm font-semibold text-[#090B0F]"
            >
              {isSignedIn ? "Open Studio" : "Start free"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
