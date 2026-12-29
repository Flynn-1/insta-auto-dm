import Link from "next/link";
import {
  ArrowRight,
  Check,
  Database,
  Lock,
  RefreshCw,
  ShieldCheck,
  Webhook,
  X,
  Zap,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import SiteNavbar from "@/components/landing/SiteNavbar";
import LandingHeroDemo from "@/components/landing/LandingHeroDemo";
import SiteFooter from "@/components/landing/SiteFooter";

export const dynamic = "force-dynamic";

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Webhook Ingest",
    detail:
      "Meta delivers signed comment, Story reply, and DM payloads to /api/webhook, where X-Hub-Signature-256 is verified immediately.",
    icon: Webhook,
  },
  {
    step: "02",
    title: "Rule Matching & Deduplication",
    detail:
      "Active MySQL rules match exact or partial keywords against the target Reel while unique event keys prevent duplicate replies.",
    icon: Database,
  },
  {
    step: "03",
    title: "Private Reply & Cron Retry",
    detail:
      "Sends your Private Reply and CTA button via Meta Graph API, while /api/cron/process retries spikes and refreshes 60-day tokens.",
    icon: RefreshCw,
  },
];

const PLATFORM_SPECS = [
  {
    title: "Official Instagram Login OAuth",
    detail:
      "Connect Creator or Business accounts directly through Meta with zero password sharing or browser-bot risk.",
    icon: ShieldCheck,
  },
  {
    title: "AES-256-GCM Token Vault",
    detail:
      "Long-lived tokens are encrypted before storage in MySQL and never exposed to client-side scripts.",
    icon: Lock,
  },
  {
    title: "Hostinger Cron Architecture",
    detail:
      "Runs cleanly as a single Next.js + MySQL app using scheduled Cron jobs — no Redis daemon or VPS required.",
    icon: Zap,
  },
  {
    title: "Complete Data Ownership",
    detail:
      "Every automation rule, contact record, delivery status, and webhook log lives inside your own database.",
    icon: Database,
  },
];

const BEFORE_ITEMS = [
  "Copy-pasting the same link 200+ times after every Reel",
  "Losing hot leads while you sleep or film the next video",
  "Sending followers to a slow link-in-bio where 80% drop off",
  "Spam comments and external links cluttering viral posts",
];

const AFTER_ITEMS = [
  "Instant private DM + CTA link button under 1 second",
  "Follow Gate verifies followers before unlocking your freebie",
  "Typo-safe fuzzy keywords catch \"lnk\", \"linkk\", and casual replies",
  "Spam links and blocked phrases auto-hidden via Meta API",
];

const PRICING_TIERS = [
  {
    name: "Starter",
    price: "$0",
    cadence: "forever",
    note: "Unlimited comment-to-DM on your own account.",
    features: [
      "1 Instagram account",
      "Comment, Story & DM triggers",
      "Typo-safe fuzzy matching",
      "Self-hosted on your server",
    ],
    cta: "Start Free",
    featured: false,
  },
  {
    name: "Creator",
    price: "$9",
    cadence: "/ month",
    note: "Flat-rate pricing — zero contact-quota spikes when a Reel goes viral.",
    features: [
      "Up to 3 Instagram accounts",
      "Follow Gate & 23h follow-up nudge",
      "Carousel cards & tracked link CTR",
      "Auto-hide spam comment moderation",
    ],
    cta: "Get Creator",
    featured: true,
  },
  {
    name: "Agency",
    price: "$24",
    cadence: "/ month",
    note: "Built for teams managing multiple client accounts.",
    features: [
      "Up to 15 Instagram accounts",
      "Folders, roles & shared templates",
      "Webhook CRM sync & CSV export",
      "Priority onboarding support",
    ],
    cta: "Get Agency",
    featured: false,
  },
];

const FAQS = [
  {
    q: "Is my Instagram account safe from bans?",
    a: "Yes. Every trigger, private reply, Follow Gate check, and comment moderation action runs exclusively on the official Meta Instagram Graph API v22 using OAuth — zero password sharing, zero browser scraping, and built-in 750 DMs/hour rate-limit protection.",
  },
  {
    q: "How is this different from ManyChat?",
    a: "ManyChat bills by active contacts, which can spike after a single viral Reel (its free tier caps at 25 active contacts). AutoDM Studio keeps pricing flat and predictable — and can also be self-hosted on standard Node.js + MySQL hosting.",
  },
  {
    q: "Does Follow Gate work automatically?",
    a: "Yes. When enabled on a rule, followers get an opening DM with a confirmation button. On tap, the backend queries Meta's is_user_follow_business field — reminding non-followers until they follow, and unlocking your links the moment they do.",
  },
  {
    q: "Do I need a personal or Creator/Business Instagram account?",
    a: "Meta's official API requires a free Instagram Creator or Business account. Switching takes under a minute in Instagram settings.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="lg-page lg-ambient min-h-screen">
      <LiquidGlassFilter />
      <SiteNavbar isSignedIn={Boolean(user)} />

      <main>
        {/* Centered Flagship Hero */}
        <section className="mx-auto max-w-[820px] px-5 pb-12 pt-16 text-center md:px-8 md:pb-16 md:pt-24">
          <p className="inline-flex items-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 py-1.5 font-mono text-xs font-medium text-[var(--lg-accent-text)]">
            Meta Graph API v22 · Self-Hosted
          </p>

          <h1 className="heading-balance mt-6 font-display text-[clamp(2.75rem,6vw,4.75rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-[var(--lg-text-primary)]">
            Comments in. Conversations out.
          </h1>

          <p className="mx-auto mt-5 max-w-[50ch] text-base leading-relaxed text-[var(--lg-text-secondary)] sm:text-lg">
            Automate Instagram Comment-to-DM, Story replies, and keyword
            triggers on your own Next.js and MySQL server — zero per-DM fees.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={user ? "/dashboard" : "/login"}
              className="lg-prominent inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-7 text-sm font-semibold"
            >
              {user ? "Open Studio" : "Start Free"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#live-stage"
              className="lg-jelly-btn inline-flex min-h-[50px] items-center justify-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-6 text-sm font-semibold text-[var(--lg-text-primary)] transition-opacity hover:opacity-80"
            >
              Try the stage below
            </a>
          </div>

          <p className="mt-8 font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
            &lt; 400 ms webhook ack · AES-256 token vault · 0% per-DM fee
          </p>
        </section>

        {/* Full-Width Interactive Glass Stage */}
        <section
          id="live-stage"
          className="mx-auto max-w-[1160px] px-4 pb-20 md:px-8 md:pb-28"
        >
          <LandingHeroDemo />
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="mx-auto max-w-[1160px] px-5 pb-20 md:px-8 md:pb-24"
        >
          <div className="lg-squircle lg-surface-card p-6 sm:p-10">
            <div className="max-w-2xl">
              <h2 className="heading-balance font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--lg-text-primary)]">
                How It Works
              </h2>
              <p className="mt-2.5 text-base text-[var(--lg-text-secondary)]">
                A quiet, reliable pipeline built for viral comment bursts on
                standard Node.js and MySQL hosting.
              </p>
            </div>

            <ol className="mt-10 divide-y divide-[var(--lg-glass-border)] border-t border-[var(--lg-glass-border)]">
              {PIPELINE_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.step}
                    className="grid gap-3 py-6 sm:grid-cols-12 sm:items-start sm:gap-6"
                  >
                    <div className="flex items-center gap-3 sm:col-span-4">
                      <span className="font-mono text-xs font-semibold tabular-nums text-[var(--lg-accent-text)]">
                        {item.step}
                      </span>
                      <Icon
                        className="h-4 w-4 shrink-0 text-[var(--lg-text-muted)]"
                        aria-hidden="true"
                      />
                      <h3 className="font-display text-base font-semibold tracking-tight text-[var(--lg-text-primary)]">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)] sm:col-span-8">
                      {item.detail}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Platform specs */}
        <section
          id="platform"
          className="mx-auto max-w-[1160px] px-5 pb-24 md:px-8"
        >
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="heading-balance font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--lg-text-primary)]">
                Built for Clarity &amp; Control
              </h2>
              <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-[var(--lg-text-secondary)]">
                Deploy directly on Hostinger Unlimited with Git and SSH, secure
                webhooks with HMAC verification, and follow the user&apos;s OS
                light or dark appearance automatically.
              </p>
            </div>

            <div className="divide-y divide-[var(--lg-glass-border)] border-y border-[var(--lg-glass-border)] lg:col-span-7">
              {PLATFORM_SPECS.map((spec) => {
                const Icon = spec.icon;
                return (
                  <div key={spec.title} className="flex gap-4 py-5">
                    <Icon
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--lg-accent-text)]"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                        {spec.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                        {spec.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Inbox Before vs After */}
        <section
          id="before-after"
          className="mx-auto max-w-[1160px] px-5 pb-20 md:px-8 md:pb-24"
        >
          <div className="mb-8 max-w-2xl">
            <h2 className="heading-balance font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--lg-text-primary)]">
              Your inbox: before &amp; after
            </h2>
            <p className="mt-2 text-base text-[var(--lg-text-secondary)]">
              Stop pasting links manually after every viral Reel.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="lg-squircle-inner border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                Before · Manual DMs
              </p>
              <ul className="mt-4 space-y-3">
                {BEFORE_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[var(--lg-text-secondary)]"
                  >
                    <X
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-negative-text)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg-squircle-inner lg-surface-card p-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--lg-accent-text)]">
                After · Automated Flow
              </p>
              <ul className="mt-4 space-y-3">
                {AFTER_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[var(--lg-text-primary)]"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0"
                      style={{ color: "var(--lg-positive-text)" }}
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Transparent Flat-Rate Pricing */}
        <section
          id="pricing"
          className="mx-auto max-w-[1160px] px-5 pb-20 md:px-8 md:pb-24"
        >
          <div className="mb-8 max-w-2xl">
            <h2 className="heading-balance font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--lg-text-primary)]">
              Flat-rate pricing. No viral tax.
            </h2>
            <p className="mt-2 text-base text-[var(--lg-text-secondary)]">
              No surprise bills when a Reel blows up overnight.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`lg-squircle-inner flex flex-col justify-between p-6 ${
                  tier.featured
                    ? "lg-surface-card ring-2 ring-[var(--lg-accent-fill)]"
                    : "border border-[var(--lg-glass-border)] bg-[var(--lg-surface)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[var(--lg-text-primary)]">
                      {tier.name}
                    </h3>
                    {tier.featured && (
                      <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="mt-3 flex items-baseline gap-1.5">
                    <span className="font-display text-3xl font-semibold tabular-nums text-[var(--lg-text-primary)]">
                      {tier.price}
                    </span>
                    <span className="text-xs text-[var(--lg-text-muted)]">
                      {tier.cadence}
                    </span>
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                    {tier.note}
                  </p>
                  <ul className="mt-5 space-y-2.5 border-t border-[var(--lg-glass-border)] pt-4">
                    {tier.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-[var(--lg-text-primary)]"
                      >
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                          style={{ color: "var(--lg-positive-text)" }}
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={user ? "/dashboard" : "/login"}
                  className={`lg-jelly-btn mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-full px-4 text-xs font-semibold transition ${
                    tier.featured
                      ? "lg-prominent"
                      : "border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)] hover:opacity-80"
                  }`}
                >
                  {tier.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Objection-Handling FAQ */}
        <section
          id="faq"
          className="mx-auto max-w-[820px] px-5 pb-24 md:px-8"
        >
          <h2 className="heading-balance text-center font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--lg-text-primary)]">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 divide-y divide-[var(--lg-glass-border)] border-y border-[var(--lg-glass-border)]">
            {FAQS.map((item, idx) => (
              <details
                key={item.q}
                open={idx === 0}
                className="group py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[var(--lg-text-primary)]">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-base text-[var(--lg-text-muted)] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
