import Link from "next/link";
import { Send } from "lucide-react";

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-black/[0.09] bg-rail">
      <div className="mx-auto max-w-[1200px] px-6 pb-10 pt-16 md:px-8 md:pt-20">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2.5 text-ink"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-cobalt text-white">
                <Send className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-semibold tracking-tight">
                AutoDM Studio
              </span>
            </Link>
            <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-muted">
              Self-hosted Instagram Comment-to-DM automation built on Meta&apos;s
              official Graph API, Next.js, and MySQL.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <nav aria-label="Product navigation">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink">
                Product
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <a
                    href="#how-it-works"
                    className="inline-flex min-h-[38px] items-center text-muted transition hover:text-ink"
                  >
                    How it works
                  </a>
                </li>
                <li>
                  <a
                    href="#platform"
                    className="inline-flex min-h-[38px] items-center text-muted transition hover:text-ink"
                  >
                    Platform specs
                  </a>
                </li>
                <li>
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-[38px] items-center text-muted transition hover:text-ink"
                  >
                    Reel Studio
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Workspace navigation">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink">
                Workspace
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <Link
                    href="/login"
                    className="inline-flex min-h-[38px] items-center text-muted transition hover:text-ink"
                  >
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/activity"
                    className="inline-flex min-h-[38px] items-center text-muted transition hover:text-ink"
                  >
                    Activity & logs
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/setup"
                    className="inline-flex min-h-[38px] items-center text-muted transition hover:text-ink"
                  >
                    Hostinger setup
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Resources navigation">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink">
                Resources
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <a
                    href="https://developers.facebook.com/docs/instagram-platform"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] items-center text-muted transition hover:text-ink"
                  >
                    Meta Instagram API
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.instagram.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] items-center text-muted transition hover:text-ink"
                  >
                    Instagram Business
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-black/[0.09] pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {year} AutoDM Studio. Built for your own Hostinger server.</p>
          <p>Uses Official Instagram API with Instagram Login.</p>
        </div>
      </div>
    </footer>
  );
}
