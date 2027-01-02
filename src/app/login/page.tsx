import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Film, MessageCircle, Send } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { buildPageMetadata } from "@/lib/seo";
import BrandLogo from "@/components/BrandLogo";
import LoginForm from "@/components/auth/LoginForm";
import { isDemoModeEnabled } from "@/lib/demoStore";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Log In or Get Started Free",
  description:
    "Sign in to cylrcDM Studio or create your free account to automate Instagram comments, Story replies, and Follow to DM flows.",
  path: "/login",
  noIndex: true,
});

const FLOW_STEPS = [
  {
    step: "01",
    badge: "#fff100",
    title: "Pick a Reel or Post",
    detail: "Choose any Reel from your visual grid or apply to all posts.",
    icon: Film,
  },
  {
    step: "02",
    badge: "#79ff72",
    title: "Customize your DM reply",
    detail: "Set keywords, optional Follow Check, and clickable buttons.",
    icon: MessageCircle,
  },
  {
    step: "03",
    badge: "#fa0cf7",
    title: "Convert followers 24/7",
    detail: "Watch links, coupons, and leads roll in while you create.",
    icon: Send,
  },
];

export default async function LoginPage() {
  const hdrs = await headers();
  const reqHost = (hdrs.get("x-forwarded-host") || hdrs.get("host") || "")
    .split(",")[0]
    .trim()
    .toLowerCase()
    .split(":")[0];

  const envAdminHost = (process.env.ADMIN_HOST || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();

  const isAdminHost =
    (process.env.APP_MODE || "").trim().toLowerCase() === "admin" ||
    (Boolean(envAdminHost) && reqHost === envAdminHost) ||
    reqHost.startsWith("staging-admin.");

  const redirectTo = isAdminHost ? "/admin" : "/dashboard";

  const user = await getCurrentUser();
  if (user) {
    redirect(redirectTo);
  }

  const envMarketingHost = (process.env.MARKETING_HOST || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();

  let marketingUrl = "/";
  if (envMarketingHost && envMarketingHost !== reqHost) {
    marketingUrl = `https://${envMarketingHost}`;
  } else if (reqHost.startsWith("dm.")) {
    marketingUrl = `https://${reqHost.slice(3)}`;
  } else if (reqHost.startsWith("staging-admin.")) {
    marketingUrl = `https://${reqHost.slice("staging-admin.".length)}`;
  }

  return (
    <div
      data-theme="light"
      className="bg-blueprint-grid flex min-h-[100dvh] flex-col bg-[#f5f5f5] text-[#0f0f0f] lg:grid lg:h-[100dvh] lg:grid-cols-12 lg:overflow-hidden"
    >
      {/* Right on desktop / First on mobile: Clean Auth Form */}
      <main className="flex flex-1 flex-col px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-10 lg:order-2 lg:col-span-6 lg:h-full lg:overflow-y-auto lg:px-12 lg:py-8 xl:px-14">
        <div className="flex shrink-0 items-center justify-between lg:hidden">
          <a
            href={marketingUrl}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full pr-2 text-[#0f0f0f]"
          >
            <BrandLogo size={28} priority className="rounded-full" />
            <span className="font-display text-base font-bold">cylrcDM</span>
          </a>
          <a
            href={marketingUrl}
            className="kinetic-cta inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-4 font-mono text-xs font-bold uppercase text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Home
          </a>
        </div>

        <div className="mx-auto flex w-full max-w-[450px] flex-1 items-start pb-6 pt-6 sm:pt-10 lg:my-auto lg:flex-none lg:items-center lg:py-4">
          <div className="w-full">
            <LoginForm
              demoEnabled={isDemoModeEnabled() && !isAdminHost}
              redirectTo={redirectTo}
            />
          </div>
        </div>
      </main>

      {/* Left Obsidian Editorial Statement Panel */}
      <aside className="bg-blueprint-grid-dark hidden bg-[#0f0f0f] text-white lg:order-1 lg:col-span-6 lg:flex lg:h-full lg:flex-col lg:justify-between lg:overflow-y-auto lg:px-12 lg:py-8 xl:px-14 xl:py-10">
        <div className="flex items-center justify-between gap-4">
          <a
            href={marketingUrl}
            className="inline-flex min-h-[44px] items-center gap-2.5 text-white transition hover:opacity-90"
          >
            <BrandLogo size={36} priority className="rounded-full" />
            <span className="font-display text-xl font-bold tracking-tight">
              cylrcDM
            </span>
          </a>
          <a
            href={marketingUrl}
            className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs uppercase text-white/75 transition hover:text-[#fff100]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to site
          </a>
        </div>

        <div className="max-w-lg">
          <span className="inline-flex rounded-full bg-[#fff100] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#0f0f0f]">
            Official Meta Partner API
          </span>
          <h1 className="heading-balance mt-5 font-display text-[clamp(2rem,4vw,3.4rem)] font-bold leading-[1.03] tracking-[-0.035em] text-white">
            Social smarter, not harder.
          </h1>
          <p className="mt-4 max-w-[48ch] text-[15px] leading-relaxed text-white/75">
            Connect your Instagram Creator or Business account in 60 seconds — unlimited contacts with zero surprise bills.
          </p>

          <ol className="mt-6 divide-y divide-white/15 border-y border-white/15 xl:mt-8">
            {FLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.step} className="flex items-start gap-4 py-3 xl:py-4">
                  <span
                    className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold text-[#0f0f0f]"
                    style={{ backgroundColor: item.badge }}
                  >
                    {item.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white">{item.title}</p>
                    <p className="mt-0.5 text-sm text-white/65">{item.detail}</p>
                  </div>
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#fff100]"
                    aria-hidden="true"
                  />
                </li>
              );
            })}
          </ol>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase text-white/55">
          <span>100% Meta Approved</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
          <span>Zero Password Sharing</span>
        </div>
      </aside>
    </div>
  );
}
