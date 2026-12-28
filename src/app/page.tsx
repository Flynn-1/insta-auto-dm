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

const PROOF_METRICS = [
  { value: "< 400 ms", label: "Webhook ack" },
  { value: "AES-256", label: "Token vault" },
  { value: "0%", label: "Per-DM fee" },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Webhook ingest",
    detail:
      "Meta posts signed comment, Story reply, and DM events to /api/webhook where X-Hub-Signature-256 is verified immediately.",
    icon: Webhook,
  },
  {
    step: "02",
    title: "Rule & dedup engine",
    detail:
      "Active MySQL rules match exact or partial keywords against the target Reel while unique event keys prevent duplicate replies.",
    icon: Database,
  },
  {
    step: "03",
    title: "Private reply & Cron retry",
    detail:
      "Sends your Private Reply and CTA link via Meta Graph API, while /api/cron/process retries spikes and refreshes 60-day tokens.",
    icon: RefreshCw,
  },
];

const PLATFORM_SPECS = [
  {
    title: "Official Instagram Login OAuth",
    detail:
      "Authenticate Creator or Business accounts directly through Meta with zero password sharing or risky browser automation.",
    icon: ShieldCheck,
  },
  {
    title: "Encrypted credential storage",
    detail:
      "Long-lived tokens are encrypted with AES-256-GCM before storage in MySQL and never exposed to client-side scripts.",
    icon: Lock,
  },
  {
    title: "Hostinger-native architecture",
    detail:
      "Runs cleanly as a single Next.js + MySQL app using scheduled Cron jobs — no Redis daemon or separate VPS required to launch.",
    icon: Zap,
  },
  {
    title: "Full data ownership",
    detail:
      "Every automation rule, contact record, delivery status, and raw webhook log stays inside your own database.",
    icon: Database,
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-[#090B0F] text-[#F5F7FA] selection:bg-[#38BDF8]/30 selection:text-white">
      <SiteNavbar isSignedIn={Boolean(user)} />

      <main>
        {/* Hero section */}
        <section
          id="live-demo"
          className="relative overflow-hidden border-b border-white/[0.08]"
        >
          <div
            aria-hidden="true"
            className="saas-grid-bg pointer-events-none absolute inset-0"
          />
          <div className="relative mx-auto max-w-[1240px] px-5 pb-16 pt-12 md:px-8 md:pb-24 md:pt-16">
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-6">
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#38BDF8]">
                  Meta Graph API v22 · Self-Hosted
                </p>
                <h1 className="heading-balance mt-4 font-display text-[clamp(2.35rem,4.8vw,3.8rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-[#F5F7FA]">
                  Automate every Instagram comment into a live DM.
                </h1>
                <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-[#94A3B8] sm:text-lg">
                  Ship Comment-to-DM, Story reply, and keyword flows on your own
                  Next.js + MySQL stack — zero platform taxes, official OAuth
                  security, and real-time webhook visibility.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    href={user ? "/dashboard" : "/login"}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#38BDF8] px-6 text-sm font-semibold text-[#090B0F] transition hover:bg-[#7DD3FC] active:scale-[0.98]"
                  >
                    {user ? "Open Reel Studio" : "Start free"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href="#architecture"
                    className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-xl border border-white/[0.14] bg-[#11141B] px-6 text-sm font-semibold text-[#F5F7FA] transition hover:bg-[#181C26] active:scale-[0.98]"
                  >
                    View architecture
                  </a>
                </div>

                {/* Hairline technical proof strip */}
                <dl className="mt-10 grid max-w-md grid-cols-3 divide-x divide-white/[0.1] border-y border-white/[0.1]">
                  {PROOF_METRICS.map((metric) => (
                    <div key={metric.label} className="px-3 py-3.5 first:pl-0">
                      <dt className="text-[11px] font-medium text-[#94A3B8]">
                        {metric.label}
                      </dt>
                      <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#F5F7FA] sm:text-base">
                        {metric.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="lg:col-span-6">
                <LandingHeroDemo />
              </div>
            </div>
          </div>
        </section>

        {/* Architecture pipeline */}
        <section
          id="architecture"
          className="border-b border-white/[0.08] bg-[#0D1017] py-16 md:py-24"
        >
          <div className="mx-auto max-w-[1240px] px-5 md:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#38BDF8]">
                Execution pipeline
              </p>
              <h2 className="heading-balance mt-3 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.14] tracking-[-0.02em] text-[#F5F7FA]">
                Built for viral spikes and clean observability.
              </h2>
            </div>

            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {PIPELINE_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.step}
                    className="rounded-2xl border border-white/[0.08] bg-[#11141B] p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#38BDF8]">
                        STEP {item.step}
                      </span>
                      <Icon
                        className="h-4 w-4 text-[#94A3B8]"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold tracking-tight text-[#F5F7FA]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                      {item.detail}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Platform spec ledger */}
        <section id="platform" className="py-16 md:py-24">
          <div className="mx-auto max-w-[1240px] px-5 md:px-8">
            <div className="grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#38BDF8]">
                  Infrastructure
                </p>
                <h2 className="heading-balance mt-3 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.14] tracking-[-0.02em] text-[#F5F7FA]">
                  SaaS polish with self-hosted control.
                </h2>
                <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-[#94A3B8]">
                  Deploy directly on Hostinger Unlimited with Git + SSH, secure
                  your webhooks with Meta HMAC verification, and manage every
                  automation from one workspace.
                </p>
                <div className="mt-7">
                  <Link
                    href={user ? "/dashboard" : "/login"}
                    className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0369A1] px-5 text-sm font-semibold text-white transition hover:bg-[#0284C7] active:scale-[0.98]"
                  >
                    {user ? "Open Dashboard" : "Create owner account"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="divide-y divide-white/[0.08] border-y border-white/[0.08] lg:col-span-7">
                {PLATFORM_SPECS.map((spec) => {
                  const Icon = spec.icon;
                  return (
                    <div key={spec.title} className="flex gap-4 py-5">
                      <Icon
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#38BDF8]"
                        aria-hidden="true"
                      />
                      <div>
                        <h3 className="text-sm font-semibold text-[#F5F7FA]">
                          {spec.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                          {spec.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
