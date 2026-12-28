import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Film, MessageCircle, Send } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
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
    title: "Compose a 3-step flow",
    detail: "Set trigger keywords, your DM reply, CTA button, and public note.",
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
    <div className="grid min-h-[100svh] lg:grid-cols-12">
      <aside className="flex flex-col justify-between bg-ink px-6 py-8 text-canvas sm:px-10 lg:col-span-6 lg:px-14 lg:py-12">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg text-canvas transition hover:opacity-90"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-cobalt text-white">
              <Send className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-semibold tracking-tight">
              AutoDM Studio
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-stone-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Link>
        </div>

        <div className="my-12 max-w-lg lg:my-0">
          <h1 className="heading-balance font-display text-[clamp(2rem,4.2vw,3.35rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-canvas">
            Your Reel-first studio for instant Instagram DMs.
          </h1>
          <p className="mt-4 max-w-[50ch] text-[15px] leading-relaxed text-stone-300">
            Self-hosted on Node.js and MySQL. Connect your Instagram Creator or
            Business account with official OAuth and zero per-message fees.
          </p>

          <ol className="mt-9 divide-y divide-white/10 border-y border-white/10">
            {FLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.step} className="flex items-start gap-4 py-4">
                  <span className="mt-0.5 font-mono text-xs tabular-nums text-stone-400">
                    {item.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-canvas">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-sm text-stone-400">
                      {item.detail}
                    </p>
                  </div>
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#93C5FD]"
                    aria-hidden="true"
                  />
                </li>
              );
            })}
          </ol>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400">
          <span>AES-256-GCM encrypted tokens</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
          <span>Official Meta Graph API</span>
        </div>
      </aside>

      <main className="flex items-center justify-center bg-canvas px-6 py-12 sm:px-10 lg:col-span-6 lg:px-14">
        <div className="w-full max-w-[420px]">
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
