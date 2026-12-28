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
        <div className="flex items-center gap-2.5">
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

        <p className="text-xs text-muted">
          Official Meta Instagram API · Protected session
        </p>
      </main>

      {/* Right calm statement panel */}
      <aside className="subtle-grid-bg hidden border-l border-black/[0.08] bg-[#F3F4F6] p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div>
          <span className="hairline-border inline-flex items-center rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted">
            Instagram Automation
          </span>
        </div>

        <div className="max-w-md">
          <div className="hairline-border card-elevation inline-flex rounded-2xl bg-surface p-3">
            <img
              src="/logo.png"
              alt=""
              width={56}
              height={56}
              aria-hidden="true"
              className="h-14 w-14 object-contain"
            />
          </div>

          <h2 className="heading-balance mt-6 text-[clamp(1.65rem,2.4vw,2.15rem)] font-semibold leading-[1.2] tracking-[-0.025em] text-ink">
            Reply to every Instagram comment and Story automatically.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            Connect your Instagram Business or Creator account once, set your
            keyword triggers, and deliver links straight to DMs.
          </p>

          <div className="hairline-border card-elevation mt-8 divide-y divide-black/[0.07] rounded-xl bg-surface px-4">
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-muted">Trigger</span>
              <span className="font-medium text-ink">
                Comment contains &quot;LINK&quot;
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-muted">Action</span>
              <span className="font-medium text-ink">
                Send private DM with button link
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted">
          Official Meta OAuth · Zero password sharing
        </p>
      </aside>
    </div>
  );
}
