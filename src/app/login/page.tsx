import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Film, MessageCircle, Send } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import BrandLogo from "@/components/BrandLogo";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import LoginForm from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

const FLOW_STEPS = [
  {
    step: "01",
    title: "Select a Reel or Post",
    detail: "Pick any Reel directly from your visual grid or target all posts.",
    icon: Film,
  },
  {
    step: "02",
    title: "Compose your DM flow",
    detail: "Set trigger keywords, Follow Gate check, reply text, and CTA buttons.",
    icon: MessageCircle,
  },
  {
    step: "03",
    title: "Deliver via Meta API",
    detail: "Signed webhooks trigger instant Private Replies on your own server.",
    icon: Send,
  },
];

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="lg-page lg-ambient flex min-h-[100dvh] flex-col lg:grid lg:grid-cols-12">
      <LiquidGlassFilter />

      {/* Mobile-first: Sign In form appears immediately on phones */}
      <main className="flex flex-1 flex-col px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-10 lg:order-2 lg:col-span-6 lg:justify-center lg:px-14 lg:py-12">
        <div className="flex shrink-0 items-center justify-between lg:hidden">
          <Link
            href="/"
            className="inline-flex min-h-[36px] items-center gap-2 rounded-full pr-2 text-[var(--lg-text-primary)]"
          >
            <BrandLogo size={26} />
            <span className="font-display text-sm font-semibold">
              AutoDM Studio
            </span>
          </Link>
          <Link
            href="/"
            className="lg-jelly-btn inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[350px] flex-1 items-center py-3 sm:max-w-[430px] sm:py-4">
          <div className="w-full">
            <LoginForm />
          </div>
        </div>
      </main>

      {/* Atmospheric Statement Panel (desktop only) */}
      <aside className="hidden bg-[#0f0f13] text-[#f5f7fc] lg:order-1 lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:border-r lg:border-[var(--lg-glass-border)] lg:px-14 lg:py-12">
        <div className="hidden items-center justify-between gap-4 lg:flex">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg text-[#f5f7fc] transition hover:opacity-90"
          >
            <BrandLogo size={36} />
            <span className="font-display text-base font-semibold tracking-tight">
              AutoDM Studio
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Link>
        </div>

        <div className="my-4 max-w-lg lg:my-0">
          <h1 className="heading-balance font-display text-[clamp(1.75rem,4vw,3.15rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-white">
            Your Reel-first studio for instant Instagram DMs.
          </h1>
          <p className="mt-4 max-w-[50ch] text-[15px] leading-relaxed text-slate-300">
            Self-hosted on Node.js and MySQL. Connect your Instagram Creator or
            Business account with official OAuth and zero per-contact fees.
          </p>

          <ol className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {FLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.step} className="flex items-start gap-4 py-4">
                  <span className="mt-0.5 font-mono text-xs tabular-nums text-slate-400">
                    {item.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-400">
                      {item.detail}
                    </p>
                  </div>
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#5cb8ff]"
                    aria-hidden="true"
                  />
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-slate-400 lg:mt-0">
          <span>Official Meta OAuth</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
          <span>Zero password sharing</span>
        </div>
      </aside>
    </div>
  );
}
