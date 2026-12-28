import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import LandingHeroDemo from "@/components/landing/LandingHeroDemo";
import SiteFooter from "@/components/landing/SiteFooter";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    num: "01",
    title: "Pick a Reel or Post",
    body: "Browse your connected Instagram media inside a visual grid and attach rules to one Reel, specific posts, Stories, or every incoming DM.",
  },
  {
    num: "02",
    title: "Build a 3-step flow",
    body: "Choose trigger keywords, craft your Private Reply with a clickable CTA button, and test it live inside the interactive phone simulator.",
  },
  {
    num: "03",
    title: "Meta delivers 24/7",
    body: "Signed webhooks hit your own Hostinger Node.js server, deduplicate repeated comments, and queue retries in MySQL via Cron.",
  },
];

const PLATFORM_POINTS = [
  {
    title: "Official Instagram Login OAuth",
    detail:
      "Connect Creator or Business accounts without sharing your Instagram password or risking browser-bot bans.",
    icon: ShieldCheck,
  },
  {
    title: "AES-256-GCM token encryption",
    detail:
      "Long-lived 60-day access tokens are encrypted before hitting MySQL and refreshed automatically by your cron endpoint.",
    icon: Lock,
  },
  {
    title: "MySQL retry queue (no daemon needed)",
    detail:
      "Built for Hostinger Unlimited plans using /api/cron/process — zero always-running Redis workers or VPS upgrades required.",
    icon: RefreshCw,
  },
  {
    title: "Zero per-DM platform fees",
    detail:
      "Own your automation rules, contact logs, and dashboard login with no monthly subscriber tiers eating your margin.",
    icon: CheckCircle2,
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Sticky navbar */}
      <header className="sticky top-0 z-10 border-b border-black/[0.08] bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 md:px-8">
          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-cobalt text-white">
              <Send className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-semibold tracking-tight text-ink">
              AutoDM Studio
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-6 text-sm font-medium text-muted md:flex"
          >
            <a
              href="#how-it-works"
              className="whitespace-nowrap transition hover:text-ink"
            >
              How it works
            </a>
            <a
              href="#platform"
              className="whitespace-nowrap transition hover:text-ink"
            >
              Platform
            </a>
            <Link
              href="/dashboard/setup"
              className="whitespace-nowrap transition hover:text-ink"
            >
              Setup guide
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {!user && (
              <Link
                href="/login"
                className="hidden min-h-[44px] items-center whitespace-nowrap rounded-[10px] px-3 text-sm font-medium text-ink transition hover:bg-rail sm:inline-flex"
              >
                Sign in
              </Link>
            )}
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-cobalt px-4 text-sm font-semibold text-white transition hover:bg-cobalt-hover active:scale-[0.98]"
            >
              {user ? "Open Studio" : "Get started"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Split 2-column hero sized for 1280x720 */}
        <section className="mx-auto max-w-[1200px] px-5 pb-16 pt-12 md:px-8 md:pb-24 md:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <p className="text-sm font-semibold text-cobalt">
                Self-hosted Instagram Auto-DM
              </p>
              <h1 className="heading-balance mt-3 font-display text-[clamp(2.35rem,5vw,3.9rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
                Reply to every Reel comment in under a second.
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-muted sm:text-lg">
                Pick a Reel, set your keyword trigger, and deliver links
                automatically through Meta&apos;s official API — running right
                on your own Hostinger hosting and MySQL database.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={user ? "/dashboard" : "/login"}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-[12px] bg-cobalt px-6 text-sm font-semibold text-white transition hover:bg-cobalt-hover active:scale-[0.98]"
                >
                  {user ? "Open Reel Studio" : "Launch your studio"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="hairline inline-flex min-h-[50px] items-center justify-center whitespace-nowrap rounded-[12px] bg-surface px-6 text-sm font-semibold text-ink transition hover:bg-surface-hover active:scale-[0.98]"
                >
                  See how it works
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <LandingHeroDemo />
            </div>
          </div>
        </section>

        {/* How it works — clean numbered editorial flow */}
        <section
          id="how-it-works"
          className="border-t border-black/[0.08] bg-surface py-16 md:py-24"
        >
          <div className="mx-auto max-w-[1200px] px-5 md:px-8">
            <div className="max-w-2xl">
              <h2 className="heading-balance font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
                Built around Reels, not messy flowchart builders.
              </h2>
              <p className="mt-3 text-base text-muted">
                Go from a new Reel to a live, tested DM automation in three
                focused steps.
              </p>
            </div>

            <ol className="mt-12 grid gap-10 border-t border-black/[0.08] pt-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((item) => (
                <li key={item.num} className="space-y-3">
                  <span className="font-mono text-xs font-medium tabular-nums text-cobalt">
                    STEP {item.num}
                  </span>
                  <h3 className="font-display text-xl font-semibold tracking-tight text-ink">
                    {item.title}
                  </h3>
                  <p className="max-w-[38ch] text-sm leading-relaxed text-muted">
                    {item.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Platform ledger */}
        <section id="platform" className="border-t border-black/[0.08] py-16 md:py-24">
          <div className="mx-auto max-w-[1200px] px-5 md:px-8">
            <div className="grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h2 className="heading-balance font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
                  Official API compliance on your own infrastructure.
                </h2>
                <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-muted">
                  Everything runs inside a single Next.js + MySQL app tuned for
                  shared Node.js hosting and Cron jobs — ready for your personal
                  account or future SaaS launch.
                </p>
                <div className="mt-7">
                  <Link
                    href={user ? "/dashboard" : "/login"}
                    className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-[10px] bg-ink px-5 text-sm font-semibold text-canvas transition hover:bg-stone-800 active:scale-[0.98]"
                  >
                    {user ? "Go to dashboard" : "Create owner account"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="divide-y divide-black/[0.09] border-y border-black/[0.09] lg:col-span-7">
                {PLATFORM_POINTS.map((point) => {
                  const Icon = point.icon;
                  return (
                    <div key={point.title} className="flex gap-4 py-5">
                      <Icon
                        className="mt-0.5 h-5 w-5 shrink-0 text-cobalt"
                        aria-hidden="true"
                      />
                      <div>
                        <h3 className="text-sm font-semibold text-ink">
                          {point.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          {point.detail}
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
