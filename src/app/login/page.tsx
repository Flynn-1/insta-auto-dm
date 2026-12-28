import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  return (
    <div className="grid min-h-[100svh] lg:grid-cols-2">
      {/* Left auth column */}
      <main className="flex flex-col justify-between bg-surface px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex h-8 items-center gap-2.5">
          <img
            src="/logo.png"
            alt="AutoDM Studio logo"
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 object-contain"
          />
          <span className="text-sm font-semibold tracking-tight text-ink">
            AutoDM Studio
          </span>
        </div>

        <div className="mx-auto my-12 w-full max-w-[380px] lg:my-0">
          <LoginForm />
        </div>

        <p className="text-xs text-muted">&copy; 2026 AutoDM Studio</p>
      </main>

      {/* Right dark contrast statement panel */}
      <aside className="subtle-grid-dark hidden bg-[#0F1115] px-12 py-8 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="flex h-8 items-center gap-2 text-xs font-medium text-[#A1A1AA]">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]"
          />
          <span>Official Meta Instagram API</span>
        </div>

        <div className="max-w-md">
          <h2 className="heading-balance text-[clamp(1.85rem,2.6vw,2.4rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-white">
            Reply to every Instagram comment and Story automatically.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#A1A1AA]">
            Connect your Instagram Business or Creator account once, set your
            keyword triggers, and deliver links straight to DMs.
          </p>

          <div className="mt-8 divide-y divide-white/[0.08] rounded-xl border border-white/10 bg-[#171A21] px-5">
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-[#A1A1AA]">Trigger</span>
              <span className="font-medium text-white">
                Comment contains &quot;LINK&quot;
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-[#A1A1AA]">Action</span>
              <span className="font-medium text-white">
                Send private DM with button link
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#A1A1AA]">
          Zero password sharing · Official Meta OAuth
        </p>
      </aside>
    </div>
  );
}
