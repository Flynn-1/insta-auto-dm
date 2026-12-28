import Link from "next/link";
import {
  ArrowRight,
  Database,
  Lock,
  RefreshCw,
  ShieldCheck,
  Webhook,
  Zap,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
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
      "Connect Creator or Business accounts directly through Meta with zero password sharing or risky browser automation.",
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
      "Runs cleanly as a single Next.js + MySQL app using scheduled Cron jobs — no Redis daemon or separate VPS required.",
    icon: Zap,
  },
  {
    title: "Complete Data Ownership",
    detail:
      "Every automation rule, contact record, delivery status, and webhook log lives inside your own database.",
    icon: Database,
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="lg-page lg-ambient min-h-screen">
      <SiteNavbar isSignedIn={Boolean(user)} />

      <main>
        {/* Hero section: clean content layer + 1 floating keyword capsule */}
        <section
          id="live-demo"
          className="mx-auto max-w-[1160px] px-5 pb-20 pt-14 md:px-8 md:pb-24 md:pt-20"
        >
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-[var(--lg-accent-text)]">
                Official Meta Instagram API
              </p>
              <h1 className="heading-balance mt-3 font-display text-[clamp(2.4rem,5vw,4rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--lg-text-primary)]">
                Turn Reel comments into instant DMs.
              </h1>
              <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-[var(--lg-text-secondary)] sm:text-lg">
                Automate Comment-to-DM, Story replies, and keyword flows on your
                own Next.js + MySQL stack — zero per-message fees, automatic
                light and dark mode, and official OAuth security.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href={user ? "/dashboard" : "/login"}
                  className="lg-prominent inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-semibold"
                >
                  {user ? "Open Studio" : "Get Started"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full px-4 text-sm font-semibold text-[var(--lg-text-primary)] transition-opacity hover:opacity-75"
                >
                  How It Works
                </a>
              </div>

              {/* Single typographic telemetry line per Liquid Glass web guidance */}
              <p className="mt-10 border-t border-[var(--lg-glass-border)] pt-5 font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
                &lt; 400 ms webhook ack · AES-256 token vault · 0% per-DM fee
              </p>
            </div>

            <div className="lg:col-span-6">
              <LandingHeroDemo />
            </div>
          </div>
        </section>

        {/* How It Works: clean grouped content-layer squircle surface (no glass) */}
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

        {/* Platform specs: calm 2-column content layer */}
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
              <div className="mt-7">
                <Link
                  href={user ? "/dashboard" : "/login"}
                  className="lg-prominent inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-semibold"
                >
                  {user ? "Open Dashboard" : "Create Owner Account"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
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
      </main>

      <SiteFooter />
    </div>
  );
}
