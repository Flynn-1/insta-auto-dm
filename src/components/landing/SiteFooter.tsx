"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Instagram, Play, Youtube } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import FooterBrandMotion from "@/components/landing/FooterBrandMotion";

const FOOTER_COLUMNS = [
  {
    heading: "product",
    ariaLabel: "Product navigation",
    links: [
      { label: "Comment-to-DM", href: "/features/comment-to-dm" },
      { label: "Follow to DM", href: "/features/follow-gate" },
      { label: "Stories & Live", href: "/features/story-and-live-triggers" },
      { label: "Live Chat Inbox", href: "/features/live-chat-inbox" },
      { label: "Click Tracking", href: "/features/contacts-and-ctr-analytics" },
      { label: "Templates", href: "/templates" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    heading: "resources",
    ariaLabel: "Resources navigation",
    links: [
      { label: "How to start", href: "/docs/setup" },
      { label: "29 DM examples", href: "/templates" },
      { label: "Savings calculator", href: "/pricing#calculator" },
      { label: "ManyChat vs cylrcDM", href: "/compare/manychat-alternative" },
      { label: "What's new", href: "/changelog" },
    ],
  },
  {
    heading: "company",
    ariaLabel: "Company navigation",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "For Creators", href: "/creators" },
      { label: "For Agencies", href: "/agencies" },
      { label: "Privacy & security", href: "/security" },
    ],
    showSocials: true,
  },
  {
    heading: "Problems",
    ariaLabel: "Creator problems navigation",
    links: [
      { label: "Can't keep up", href: "/solutions/viral-reel-comment-overload" },
      { label: "Wrong link, wrong time", href: "/solutions/replace-link-in-bio" },
      { label: "Renting your audience", href: "/solutions/collect-emails-in-instagram-dms" },
      { label: "Viral but taxed", href: "/solutions/no-per-contact-viral-tax" },
    ],
  },
  {
    heading: "playbooks",
    ariaLabel: "Popular playbooks navigation",
    links: [
      { label: "Auto-DM links", href: "/templates/comment-link" },
      { label: "Follow first freebie", href: "/templates/follow-gate" },
      { label: "Story VIP coupons", href: "/templates/story-coupons" },
      { label: "Run a giveaway", href: "/templates/run-giveaway" },
      { label: "Product carousels", href: "/templates/affiliate-cards" },
    ],
  },
  {
    heading: "Other",
    ariaLabel: "Legal navigation",
    links: [
      { label: "Changelog", href: "/changelog" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
      { label: "Data deletion", href: "/data-deletion" },
    ],
  },
] as const;

export default function SiteFooter() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const year = new Date().getFullYear();

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || submitting) return;
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleaned, source: "footer" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusMsg({
          type: "err",
          text: data?.error || "Could not subscribe right now. Please try again.",
        });
        return;
      }
      setStatusMsg({
        type: "ok",
        text:
          data?.message ||
          "You're in! Watch your inbox for this week's DM playbook.",
      });
      setEmail("");
    } catch {
      setStatusMsg({
        type: "err",
        text: "Network error. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="cv-auto border-t border-white/20 bg-[#0f0f0f] pb-8 pt-12 text-white sm:py-16 md:py-20">
      <div className="mc-fluid">
        {/* Manychat-style Asymmetric 2-Column Top Grid (Tablet iPad + Desktop) */}
        <div className="grid gap-12 md:grid-cols-12 md:gap-10 lg:gap-16">
          {/* Left Half: Brand Lockup + 2x3 Uppercase Mono Link Matrix */}
          <div className="min-w-0 md:col-span-7 lg:col-span-6">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-3 text-white"
            >
              <BrandLogo size={36} className="rounded-full" />
              <span className="font-display text-2xl font-bold tracking-tight">
                cylrcDM
              </span>
            </Link>

            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 md:mt-14 lg:mt-16 lg:gap-x-8 lg:gap-y-12">
              {FOOTER_COLUMNS.map((col) => (
                <nav key={col.heading} aria-label={col.ariaLabel}>
                  <h3 className="font-mono text-xs font-normal uppercase tracking-[0.06em] text-white/55">
                    {col.heading}
                  </h3>
                  <ul className="mt-4 flex flex-col items-start space-y-2">
                    {col.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          className="mc-underline-link min-h-[32px] text-[13px] font-medium text-white/90 transition-colors hover:text-white"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>

                  {"showSocials" in col && col.showSocials && (
                    <div className="mt-5 flex items-center gap-2.5">
                      <a
                        href="https://www.instagram.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        className="kinetic-cta inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white hover:border-[#fff100] hover:bg-white/10 hover:text-[#fff100]"
                      >
                        <Instagram className="h-4 w-4" aria-hidden="true" />
                      </a>
                      <a
                        href="https://www.youtube.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="YouTube"
                        className="kinetic-cta inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white hover:border-[#fff100] hover:bg-white/10 hover:text-[#fff100]"
                      >
                        <Youtube className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </nav>
              ))}
            </div>
          </div>

          {/* Right Half: Manychat-style 16:9 Interactive Showcase Card + Newsletter + Right Copyright */}
          <div className="flex min-w-0 flex-col justify-between md:col-span-5 lg:col-span-6">
            <div>
              {/* 16:9 Visual Reel Showcase Card with Circular Hyper-Yellow Play/Try Badge */}
              <Link
                href="/#live-stage"
                className="group relative block min-h-[210px] w-full overflow-hidden rounded-[22px] border border-white/15 bg-[#18181b] p-5 sm:aspect-[16/9] sm:rounded-[24px] sm:p-7 lg:p-8"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 20% 80%, rgba(250, 12, 247, 0.35), transparent 55%), radial-gradient(circle at 82% 22%, rgba(0, 114, 87, 0.55), transparent 55%)",
                }}
              >
                <div className="flex h-full flex-col justify-between gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-white/15 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-white sm:text-[11px]">
                      Interactive Reel Demo
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase text-[#fff100] sm:text-xs">
                      Try Live Flow
                      <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="max-w-md pr-16 sm:pr-24">
                    <p className="font-display text-xl font-bold leading-tight text-white sm:text-2xl lg:text-3xl">
                      Watch a single Reel comment turn into a sale in real time.
                    </p>
                  </div>
                </div>

                {/* Manychat Signature Circular Hyper-Yellow Hover-Scale Action Circle */}
                <span
                  aria-hidden="true"
                  className="absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#fff100] pl-0.5 text-[#0f0f0f] shadow-xl transition-transform duration-300 group-hover:scale-110 sm:bottom-6 sm:right-6 sm:h-16 sm:w-16 lg:h-20 lg:w-20"
                >
                  <Play className="h-5 w-5 fill-current sm:h-6 sm:w-6 lg:h-7 lg:w-7" />
                </span>
              </Link>

              {/* CleanCreator Playbook Newsletter Form */}
              <form
                onSubmit={handleSubscribe}
                className="mt-6 rounded-[20px] border border-white/15 bg-white/[0.04] p-5"
              >
                <label
                  htmlFor="mc-footer-email"
                  className="block font-mono text-xs uppercase tracking-[0.05em] text-white/75"
                >
                  Weekly Instagram growth playbooks — straight to your inbox
                </label>
                <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    id="mc-footer-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (statusMsg) setStatusMsg(null);
                    }}
                    placeholder="Enter your email"
                    className="h-12 w-full min-w-0 shrink-0 rounded-full border border-white/20 bg-black/50 px-5 text-base text-white placeholder:text-white/45 focus:border-[#fff100] focus:outline-none sm:w-auto sm:flex-1 sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="kinetic-cta h-12 shrink-0 whitespace-nowrap rounded-full bg-white px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#0f0f0f] hover:bg-[#79ff72] disabled:opacity-60"
                  >
                    {submitting ? "Joining..." : "Join Free"}
                  </button>
                </div>
                {statusMsg && (
                  <p
                    role={statusMsg.type === "err" ? "alert" : "status"}
                    aria-live="polite"
                    className={`mt-2.5 font-mono text-xs ${
                      statusMsg.type === "ok" ? "text-[#79ff72]" : "text-[#fca5a5]"
                    }`}
                  >
                    {statusMsg.text}
                  </p>
                )}
              </form>
            </div>

            <FooterBrandMotion />

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 self-stretch font-mono text-xs uppercase tracking-[0.05em] text-white/55">
              <a
                href="mailto:support@cylrc.in"
                className="lowercase text-white/75 underline underline-offset-4 hover:text-[#fff100]"
              >
                support@cylrc.in
              </a>
              <p>&copy; {year}, cylrcDM Studio. Official Meta Partner API.</p>
            </div>
          </div>
        </div>

        {/* Iconic Giant Full-Width Hyper-Yellow Pill CTA */}
        <div className="mt-12 sm:mt-16 md:mt-20 lg:mt-24">
          <Link
            href="/login"
            className="kinetic-cta flex h-[70px] w-full items-center justify-center rounded-full bg-[#fff100] px-5 font-mono text-sm font-bold uppercase tracking-[0.04em] text-[#0f0f0f] hover:bg-[#f2e200] sm:h-[96px] sm:text-lg md:h-[112px] md:text-xl lg:h-[126px] lg:text-2xl"
          >
            <span className="kinetic-roll-mask">
              <span className="kinetic-roll-primary">
                <span>get started free</span>
              </span>
              <span className="kinetic-roll-clone" aria-hidden="true">
                <span>get started free</span>
              </span>
            </span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
