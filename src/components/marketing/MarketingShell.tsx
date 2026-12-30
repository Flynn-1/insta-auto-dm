import Link from "next/link";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import SiteNavbar from "@/components/landing/SiteNavbar";
import SiteFooter from "@/components/landing/SiteFooter";
import { serializeJsonLd } from "@/lib/seo";

interface MarketingShellProps {
  children: React.ReactNode;
  jsonLdNodes?: Record<string, unknown>[];
}

export default function MarketingShell({
  children,
  jsonLdNodes,
}: MarketingShellProps) {
  return (
    <div data-theme="light" className="mc-marketing-theme min-h-[100dvh]">
      {jsonLdNodes && jsonLdNodes.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(jsonLdNodes),
          }}
        />
      )}
      <LiquidGlassFilter />

      {/* Top announcement scrolls naturally so sticky frosted navbar floats cleanly over content */}
      <div className="flex flex-wrap items-center justify-center gap-2 bg-[#0f0f0f] px-3 py-2 text-center text-white">
        <span className="rounded-full bg-[#79ff72] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]">
          New
        </span>
        <Link
          href="/templates"
          className="font-mono text-[11px] uppercase tracking-[0.03em] text-white/90 hover:text-[#fff100]"
        >
          29 Ready-to-Run Instagram DM Playbooks — Launch Free →
        </Link>
      </div>

      <SiteNavbar />
      <main className="min-w-0">{children}</main>
      <SiteFooter />
    </div>
  );
}
