"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Github } from "lucide-react";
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
    <footer className="border-t border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)]">
      <div className="mx-auto max-w-[1160px] px-5 pb-10 pt-16 md:px-8 md:pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full"
            >
              <BrandLogo size={36} className="rounded-full" />
              <span className="font-display text-base font-semibold tracking-tight">
                AutoDM Studio
              </span>
            </Link>
            <p className="mt-3 max-w-[36ch] text-sm leading-relaxed text-[var(--lg-text-secondary)]">
              Self-hosted Instagram Comment-to-DM automation built on Meta&apos;s
              official Graph API, Next.js, and MySQL.
            </p>

            <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[var(--lg-text-secondary)]">
              <CheckCircle2
                className="h-4 w-4 text-[var(--lg-positive-text)]"
                aria-hidden="true"
              />
              Webhooks &amp; API Operational
            </p>

            <form onSubmit={handleSubscribe} className="mt-6 max-w-[340px]">
              <label
                htmlFor="footer-email"
                className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-primary)]"
              >
                Release Updates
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
                  className="h-11 min-w-0 flex-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-sm text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)]"
                />
                <button
                  type="submit"
                  className="lg-prominent h-11 shrink-0 whitespace-nowrap rounded-full px-5 text-sm font-semibold"
                >
                  Subscribe
                </button>
              </div>
              {subscribed && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-2 text-xs font-medium text-[var(--lg-positive-text)]"
                >
                  Subscribed to release notes.
                </p>
              )}
            </form>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            <nav aria-label="Product links">
              <h2 className="text-xs font-semibold text-[var(--lg-text-primary)]">
                Product
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <a
                    href="#live-demo"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Live Demo
                  </a>
                </li>
                <li>
                  <a
                    href="#how-it-works"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    How It Works
                  </a>
                </li>
                <li>
                  <a
                    href="#platform"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Platform
                  </a>
                </li>
              </ul>
            </nav>

            <nav aria-label="Developer links">
              <h2 className="text-xs font-semibold text-[var(--lg-text-primary)]">
                Developers
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <Link
                    href="/dashboard/setup"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Setup Guide
                  </Link>
                </li>
                <li>
                  <a
                    href="https://developers.facebook.com/docs/instagram-platform"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Meta Graph API
                  </a>
                </li>
                <li>
                  <Link
                    href="/dashboard/activity"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Webhook Logs
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Workspace links">
              <h2 className="text-xs font-semibold text-[var(--lg-text-primary)]">
                Workspace
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <Link
                    href="/login"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Reel Studio
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/activity"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Activity
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Legal links">
              <h2 className="text-xs font-semibold text-[var(--lg-text-primary)]">
                Legal
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <a
                    href="#platform"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="#platform"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Terms of Use
                  </a>
                </li>
                <li>
                  <a
                    href="https://developers.facebook.com/terms"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75"
                  >
                    Meta Compliance
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-[var(--lg-glass-border)] pt-6 text-xs text-[var(--lg-text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>&copy; {year} AutoDM Studio</span>
            <span>Official Instagram API with Instagram Login</span>
          </div>
          <a
            href="https://github.com/Flynn-1"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub profile"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--lg-glass-border)] text-[var(--lg-text-primary)] transition-opacity hover:opacity-75"
          >
            <Github className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
