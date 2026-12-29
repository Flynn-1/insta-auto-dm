"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, CheckCircle2, Github, Plus } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const FOOTER_GROUPS = [
  {
    id: "product",
    heading: "Product",
    ariaLabel: "Product links",
    links: [
      { label: "Live Stage", href: "#live-stage", external: false },
      { label: "How It Works", href: "#how-it-works", external: false },
      { label: "Pricing", href: "#pricing", external: false },
      { label: "Reel Studio", href: "/dashboard", external: false },
    ],
  },
  {
    id: "capabilities",
    heading: "Capabilities",
    ariaLabel: "Capabilities links",
    links: [
      { label: "Comment-to-DM", href: "/dashboard/automations", external: false },
      { label: "Follow Gate", href: "/dashboard/studio", external: false },
      { label: "Contacts CRM", href: "/dashboard/contacts", external: false },
      { label: "Insights & CTR", href: "/dashboard/analytics", external: false },
    ],
  },
  {
    id: "developers",
    heading: "Developers",
    ariaLabel: "Developer links",
    links: [
      { label: "Setup Guide", href: "/dashboard/setup", external: false },
      { label: "Webhook Logs", href: "/dashboard/activity", external: false },
      { label: "FAQ", href: "#faq", external: false },
      {
        label: "Meta Graph API",
        href: "https://developers.facebook.com/docs/instagram-platform",
        external: true,
      },
    ],
  },
  {
    id: "legal",
    heading: "Legal",
    ariaLabel: "Legal links",
    links: [
      { label: "Privacy Policy", href: "#platform", external: false },
      { label: "Terms of Use", href: "#platform", external: false },
      {
        label: "Meta Compliance",
        href: "https://developers.facebook.com/terms",
        external: true,
      },
    ],
  },
] as const;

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
    <footer className="mt-8 w-full text-[var(--lg-text-primary)]">
      {/* Band 1: Full-width edge-to-edge Liquid Glass CTA Strip */}
      <section
        aria-label="Get started"
        className="lg-clear-glass w-full border-x-0 border-y border-[var(--lg-glass-border)]"
      >
        <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-5 py-10 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-14 lg:py-14">
          <div className="max-w-2xl">
            <p className="inline-flex items-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--lg-accent-text)]">
              Meta Graph API v22
            </p>
            <h2 className="heading-balance mt-4 font-display text-[clamp(2rem,4.4vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-[var(--lg-text-primary)]">
              Own every conversation.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--lg-text-secondary)] sm:text-base">
              Automate comments, Story replies, and DMs with zero per-DM fees.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <Link
              href="/login"
              className="lg-prominent inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-7 text-sm font-semibold"
            >
              Start Free
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard/setup"
              className="lg-jelly-btn inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-7 text-sm font-semibold text-[var(--lg-text-primary)] hover:opacity-85"
            >
              Explore Setup
            </Link>
          </div>
        </div>
      </section>

      {/* Band 2: Full-width Directory & Brand Surface */}
      <div className="w-full bg-[var(--lg-surface)]/55">
        <div className="mx-auto max-w-[1600px] px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-12 sm:px-8 lg:px-14 lg:pb-12 lg:pt-16">
          <div className="grid gap-10 lg:grid-cols-12 xl:gap-16">
            {/* Brand + Tagline + Status + Newsletter */}
            <div className="lg:col-span-4">
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full pr-2"
              >
                <BrandLogo size={36} />
                <span className="font-display text-base font-semibold tracking-tight text-[var(--lg-text-primary)]">
                  AutoDM Studio
                </span>
              </Link>

              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                Reel-first Instagram automation built for creators and agencies.
              </p>

              <p className="mt-4 flex w-fit items-center gap-2 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--lg-text-secondary)]">
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: "var(--lg-positive-text)" }}
                  aria-hidden="true"
                />
                <span>Webhooks &amp; API Operational</span>
              </p>

              <form onSubmit={handleSubscribe} className="mt-6 max-w-md">
                <label
                  htmlFor="footer-email"
                  className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-primary)]"
                >
                  Release Updates
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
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
                    className="h-11 min-w-0 flex-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-base text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)] sm:text-sm"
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
                    className="mt-2 text-xs font-medium"
                    style={{ color: "var(--lg-positive-text)" }}
                  >
                    Subscribed to release notes.
                  </p>
                )}
              </form>
            </div>

            {/* 4-column directory on tablet/desktop, accordions on mobile */}
            <div className="lg:col-span-8">
              <div className="divide-y divide-[var(--lg-glass-border)] border-y border-[var(--lg-glass-border)] sm:hidden">
                {FOOTER_GROUPS.map((group, idx) => (
                  <details
                    key={group.id}
                    open={idx === 0}
                    className="group py-1"
                  >
                    <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-sm font-semibold text-[var(--lg-text-primary)]">
                      <span>{group.heading}</span>
                      <Plus
                        className="h-4 w-4 text-[var(--lg-text-muted)] transition-transform duration-200 group-open:rotate-45"
                        aria-hidden="true"
                      />
                    </summary>
                    <nav aria-label={group.ariaLabel} className="pb-3 pt-0.5">
                      <ul className="space-y-0.5 text-sm">
                        {group.links.map((link) => (
                          <li key={link.label}>
                            <FooterLinkItem link={link} mobile />
                          </li>
                        ))}
                      </ul>
                    </nav>
                  </details>
                ))}
              </div>

              <div className="hidden sm:grid sm:grid-cols-2 sm:gap-8 md:grid-cols-4">
                {FOOTER_GROUPS.map((group) => (
                  <nav key={group.id} aria-label={group.ariaLabel}>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--lg-text-primary)]">
                      {group.heading}
                    </h3>
                    <ul className="mt-4 space-y-1 text-sm">
                      {group.links.map((link) => (
                        <li key={link.label}>
                          <FooterLinkItem link={link} />
                        </li>
                      ))}
                    </ul>
                  </nav>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Architectural Bar */}
          <div className="mt-12 flex flex-col gap-4 border-t border-[var(--lg-glass-border)] pt-6 text-xs text-[var(--lg-text-muted)] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span>&copy; {year} AutoDM Studio</span>
              <span className="rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--lg-text-secondary)]">
                Official Meta Instagram API
              </span>
              <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                Self-Hosted · Node.js + MySQL
              </span>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://github.com/Flynn-1"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub profile"
                className="lg-jelly-btn inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)] hover:opacity-80"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="lg-jelly-btn inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] hover:opacity-80"
              >
                <span>Top</span>
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterLinkItem({
  link,
  mobile = false,
}: {
  link: { label: string; href: string; external: boolean };
  mobile?: boolean;
}) {
  const cls = `inline-flex items-center text-[var(--lg-text-muted)] transition-opacity hover:opacity-75 ${
    mobile ? "min-h-[42px] w-full" : "min-h-[36px]"
  }`;

  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noreferrer" className={cls}>
        {link.label}
      </a>
    );
  }
  if (link.href.startsWith("#")) {
    return (
      <a href={link.href} className={cls}>
        {link.label}
      </a>
    );
  }
  return (
    <Link href={link.href} className={cls}>
      {link.label}
    </Link>
  );
}
