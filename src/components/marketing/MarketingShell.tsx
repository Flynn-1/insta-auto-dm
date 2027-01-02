import Link from "next/link";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import SiteNavbar from "@/components/landing/SiteNavbar";
import SiteFooter from "@/components/landing/SiteFooter";
import { serializeJsonLd } from "@/lib/seo";
import { getSiteSettings } from "@/lib/siteSettings";

interface MarketingShellProps {
  children: React.ReactNode;
  jsonLdNodes?: Record<string, unknown>[];
}

export default async function MarketingShell({
  children,
  jsonLdNodes,
}: MarketingShellProps) {
  const site = await getSiteSettings();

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

      {site.maintenanceEnabled && site.maintenanceMessage && (
        <div
          role="status"
          className="bg-[#fff100] px-4 py-2 text-center font-mono text-[11px] font-bold uppercase tracking-[0.03em] text-[#0f0f0f]"
        >
          {site.maintenanceMessage}
        </div>
      )}

      {site.announcementEnabled && (
        <div className="flex flex-wrap items-center justify-center gap-2 bg-[#0f0f0f] px-3 py-2 text-center text-white">
          {site.announcementBadge && (
            <span
              className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]"
              style={{ backgroundColor: site.announcementBadgeColor }}
            >
              {site.announcementBadge}
            </span>
          )}
          <Link
            href={site.announcementHref}
            className="font-mono text-[11px] uppercase tracking-[0.03em] text-white/90 hover:text-[#fff100]"
          >
            {site.announcementText}
          </Link>
        </div>
      )}

      <SiteNavbar />
      <main className="min-w-0">{children}</main>
      <SiteFooter />
    </div>
  );
}
