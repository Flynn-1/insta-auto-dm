"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Github } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export default function SiteFooter() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const year = new Date().getFullYear();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="border-t border-white/[0.08] bg-[#090B0F] text-[#F5F7FA]">
      <div className="mx-auto max-w-[1240px] px-5 pb-10 pt-16 md:px-8 md:pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand + status + compact release updates form */}
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg"
            >
              <BrandLogo size={36} />
              <span className="font-display text-base font-semibold tracking-tight text-[#F5F7FA]">
                AutoDM Studio
              </span>
            </Link>
            <p className="mt-3 max-w-[36ch] text-sm leading-relaxed text-[#94A3B8]">
              Self-hosted Instagram Comment-to-DM automation powered by Meta&apos;s
              official Graph API, Next.js, and MySQL.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#CBD5E1]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#22C55E]"
              />
              API &amp; Webhooks Operational
            </div>

            <form onSubmit={handleSubscribe} className="mt-6 max-w-[340px]">
              <label
                htmlFor="footer-email"
                className="mb-1.5 block text-xs font-semibold text-[#E2E8F0]"
              >
                Release updates
              </label>
              <div className="flex gap-2">
                <input
                  id="footer-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (subscribed) setSubscribed(false);
                  }}
                  placeholder="you@yourdomain.com"
                  className="h-11 min-w-0 flex-1 rounded-lg border border-white/[0.12] bg-[#11141B] px-3 text-sm text-[#F5F7FA] placeholder:text-[#64748B] focus:border-[#38BDF8]"
                />
                <button
                  type="submit"
                  className="h-11 shrink-0 whitespace-nowrap rounded-lg bg-[#0369A1] px-4 text-sm font-semibold text-white transition hover:bg-[#0284C7] active:scale-[0.98]"
                >
                  Subscribe
                </button>
              </div>
              {subscribed && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-2 text-xs text-[#86EFAC]"
                >
                  Thanks — you&apos;re subscribed to release notes.
                </p>
              )}
            </form>
          </div>

          {/* 4 grouped link columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            <nav aria-label="Product links">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
                Product
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <a
                    href="#live-demo"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Live Demo
                  </a>
                </li>
                <li>
                  <a
                    href="#architecture"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Architecture
                  </a>
                </li>
                <li>
                  <a
                    href="#platform"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Platform
                  </a>
                </li>
              </ul>
            </nav>

            <nav aria-label="Developer links">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
                Developers
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <Link
                    href="/dashboard/setup"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Setup Guide
                  </Link>
                </li>
                <li>
                  <a
                    href="https://developers.facebook.com/docs/instagram-platform"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Meta Graph API
                  </a>
                </li>
                <li>
                  <Link
                    href="/dashboard/activity"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Webhook Logs
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Workspace links">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
                Workspace
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <Link
                    href="/login"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Reel Studio
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/activity"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Activity
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Legal links">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
                Legal
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <a
                    href="#platform"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="#platform"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Terms of Use
                  </a>
                </li>
                <li>
                  <a
                    href="https://developers.facebook.com/terms"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] items-center text-[#94A3B8] transition hover:text-[#F5F7FA]"
                  >
                    Meta Compliance
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        {/* Bottom legal bar */}
        <div className="mt-14 flex flex-col gap-4 border-t border-white/[0.08] pt-6 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>&copy; {year} AutoDM Studio</span>
            <span>Official Instagram API with Instagram Login</span>
          </div>
          <a
            href="https://github.com/Flynn-1"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub repository"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.1] bg-[#11141B] text-[#CBD5E1] transition hover:border-white/[0.2] hover:text-white"
          >
            <Github className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
