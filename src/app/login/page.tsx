import { redirect } from "next/navigation";
import { ArrowRight, MessageSquareText, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";

const FLOW_STEPS = [
  {
    index: "01",
    title: "Comment or reply arrives",
    detail: "Meta sends a signed webhook for your Reel, Post, Story, or DM.",
    icon: MessageSquareText,
  },
  {
    index: "02",
    title: "Rule engine matches keyword",
    detail: "Checks your active MySQL rules with automatic event deduplication.",
    icon: ShieldCheck,
  },
  {
    index: "03",
    title: "Private reply is dispatched",
    detail: "Delivers your message and CTA link via the official Instagram API.",
    icon: ArrowRight,
  },
];

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  return (
    <div className="grid min-h-[100svh] lg:grid-cols-12">
      {/* Left editorial panel */}
      <aside className="flex flex-col justify-between bg-ink px-6 py-10 text-canvas sm:px-10 lg:col-span-6 lg:px-14 lg:py-14">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="AutoDM Studio logo"
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-[10px] bg-black object-cover ring-1 ring-white/15"
          />
          <div>
            <p className="text-sm font-semibold tracking-tight text-canvas">
              AutoDM Studio
            </p>
            <p className="text-xs text-stone-400">Official Meta API Workspace</p>
          </div>
        </div>

        <div className="my-12 max-w-lg lg:my-0">
          <h1 className="heading-balance font-serif text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1.06] tracking-[-0.02em] text-canvas">
            Turn every comment into a direct conversation.
          </h1>
          <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-stone-300">
            Manage Comment-to-DM triggers, Story replies, and encrypted Meta
            OAuth tokens from one calm workspace designed for Hostinger Node.js
            and MySQL.
          </p>

          <ol className="mt-10 divide-y divide-white/10 border-y border-white/10">
            {FLOW_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.index}
                  className="flex items-start gap-4 py-4"
                >
                  <span className="mt-0.5 font-mono text-xs tabular-nums text-stone-400">
                    {step.index}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-canvas">
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-sm text-stone-400">
                      {step.detail}
                    </p>
                  </div>
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#E5734E]"
                    aria-hidden="true"
                  />
                </li>
              );
            })}
          </ol>
        </div>

        <p className="text-xs text-stone-400">
          No password sharing with Instagram. OAuth tokens stay encrypted with
          AES-256-GCM.
        </p>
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
