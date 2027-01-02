import Link from "next/link";
import { ArrowRight } from "lucide-react";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import SiteNavbar from "@/components/landing/SiteNavbar";

export default function NotFound() {
  return (
    <div
      data-theme="light"
      className="mc-marketing-theme bg-blueprint-grid flex min-h-[100dvh] flex-col bg-[#f5f5f5] text-[#0f0f0f]"
    >
      <LiquidGlassFilter />
      <SiteNavbar />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 pb-16 pt-10 text-center sm:px-8">
        <h1 className="font-display text-[clamp(4.5rem,14vw,8.5rem)] font-bold leading-[0.9] tracking-[-0.05em] text-[#0f0f0f]">
          404
        </h1>

        <p className="mt-4 font-display text-2xl font-bold tracking-[-0.025em] text-[#0f0f0f] sm:text-3xl">
          This page missed the keyword trigger.
        </p>

        <p className="mt-3 max-w-md text-sm leading-relaxed text-[#525252] sm:text-base">
          The link you followed may have moved, expired, or never existed. Jump
          back to the homepage, open your studio, or browse ready-to-run DM
          templates.
        </p>

        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link
            href="/"
            className="kinetic-cta inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0f0f0f] px-7 font-mono text-xs font-bold uppercase tracking-[0.04em] text-white transition-colors hover:bg-[#fa0cf7] hover:text-[#0f0f0f]"
          >
            Back to Home
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/dashboard"
            className="kinetic-cta inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#fff100] px-7 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#0f0f0f] transition-colors hover:bg-[#f2e200]"
          >
            Open Studio
          </Link>
          <Link
            href="/templates"
            className="kinetic-cta inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-7 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#0f0f0f] transition-colors hover:border-[#0f0f0f]"
          >
            Templates
          </Link>
        </div>
      </main>
    </div>
  );
}
