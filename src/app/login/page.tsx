import { redirect } from "next/navigation";
import { Gauge, Lock, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";
import LoginShowcase from "@/components/LoginShowcase";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  return (
    <div className="grid min-h-[100svh] lg:grid-cols-12">
      {/* Left interactive SaaS showcase panel */}
      <aside className="flex flex-col justify-between bg-ink px-6 py-8 text-canvas sm:px-10 lg:col-span-6 lg:px-12 lg:py-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="AutoDM Studio logo"
              width={38}
              height={38}
              className="h-[38px] w-[38px] shrink-0 object-contain"
            />
            <span className="text-sm font-semibold tracking-tight text-canvas">
              AutoDM Studio
            </span>
          </div>
          <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#B8B2A6]">
            Official Meta API
          </span>
        </div>

        <div className="my-8 max-w-lg lg:my-6">
          <h1 className="heading-balance font-serif text-[clamp(2rem,3.8vw,3.15rem)] leading-[1.06] tracking-[-0.02em] text-canvas">
            Turn Reel comments into DMs in under a second.
          </h1>
          <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-[#B8B2A6]">
            Automatically deliver links, lead magnets, and offers whenever
            followers comment on a post, reply to a Story, or message a keyword.
          </p>

          <LoginShowcase />
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-5 text-xs text-[#B8B2A6]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#86EFAC]" aria-hidden="true" />
            Meta-approved OAuth
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-[#F08A68]" aria-hidden="true" />
            Zero password sharing
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Gauge className="h-3.5 w-3.5 text-[#B8B2A6]" aria-hidden="true" />
            Built-in rate-limit safety
          </span>
        </div>
      </aside>

      {/* Right auth form panel */}
      <main className="flex items-center justify-center bg-canvas px-6 py-12 sm:px-10 lg:col-span-6 lg:px-14">
        <div className="w-full max-w-[420px]">
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
