import Link from "next/link";
import type { SiteSettingsDto } from "@/lib/siteSettingsDefaults";

const SPEED_SECONDS: Record<Exclude<SiteSettingsDto["announcementSpeed"], "custom">, string> = {
  slow: "36s",
  normal: "22s",
  fast: "13s",
};

function getMarqueeDuration(site: SiteSettingsDto): string {
  if (site.announcementSpeed === "custom") {
    const sec = Math.min(120, Math.max(5, Math.round(Number(site.announcementSpeedSec) || 22)));
    return `${sec}s`;
  }
  return SPEED_SECONDS[site.announcementSpeed] || "22s";
}

export default function AnnouncementBanner({
  site,
  preview = false,
}: {
  site: SiteSettingsDto;
  preview?: boolean;
}) {
  if (!site.announcementEnabled) {
    if (!preview) return null;
    return (
      <p className="rounded-xl border border-dashed border-[var(--lg-glass-border)] py-3 text-center text-xs text-[var(--lg-text-muted)]">
        Announcement bar is hidden on the live site.
      </p>
    );
  }

  if (site.announcementMode === "marquee") {
    const duration = getMarqueeDuration(site);
    const items = Array.from({ length: 4 });

    const track = (
      <div
        className="cylrc-marquee-track flex w-max shrink-0 items-center"
        style={{ animationDuration: duration }}
      >
        {items.map((_, idx) => (
          <div
            key={idx}
            className="flex shrink-0 items-center gap-4 px-5 sm:gap-6 sm:px-7"
          >
            {site.announcementBadge && (
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#0f0f0f]"
                style={{ backgroundColor: site.announcementBadgeColor }}
              >
                {site.announcementBadge}
              </span>
            )}
            <span
              className="whitespace-nowrap font-display font-bold tracking-[-0.02em]"
              style={{
                fontSize: `${Math.min(32, Math.max(12, Number(site.announcementFontSize) || 16))}px`,
              }}
            >
              {site.announcementText}
            </span>
            {site.announcementSecondaryText && (
              <span className="whitespace-nowrap font-mono text-[11px] font-medium uppercase leading-tight tracking-[0.04em] opacity-85">
                {site.announcementSecondaryText}
              </span>
            )}
            {site.announcementCtaLabel && (
              <span
                className="shrink-0 whitespace-nowrap rounded-full px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.04em] text-[#0f0f0f]"
                style={{ backgroundColor: site.announcementBadgeColor }}
              >
                {site.announcementCtaLabel}
              </span>
            )}
          </div>
        ))}
      </div>
    );

    const inner = (
      <div
        className={`cylrc-marquee ${
          site.announcementHoverBehavior === "pause" ? "cylrc-marquee-pause" : ""
        } group relative flex min-h-[52px] w-full items-center overflow-hidden ${
          preview ? "rounded-xl" : ""
        }`}
        style={{
          backgroundColor: site.announcementBgColor,
          color: site.announcementTextColor,
          ...(site.announcementBgImageUrl
            ? {
                backgroundImage: `linear-gradient(rgba(0,0,0,0.52), rgba(0,0,0,0.52)), url("${site.announcementBgImageUrl}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : {}),
        }}
      >
        <div className="flex w-max items-center">{track}</div>
        <div className="flex w-max items-center" aria-hidden="true">
          {track}
        </div>
      </div>
    );

    if (preview) return inner;

    return (
      <Link
        href={site.announcementHref}
        className="block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#fff100]"
        aria-label={`${site.announcementText}${site.announcementCtaLabel ? ` — ${site.announcementCtaLabel}` : ""}`}
      >
        {inner}
      </Link>
    );
  }

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-2 px-3 py-2 text-center ${
        preview ? "rounded-xl" : ""
      }`}
      style={{
        backgroundColor: site.announcementBgColor,
        color: site.announcementTextColor,
      }}
    >
      {site.announcementBadge && (
        <span
          className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]"
          style={{ backgroundColor: site.announcementBadgeColor }}
        >
          {site.announcementBadge}
        </span>
      )}
      {preview ? (
        <span className="font-mono text-[11px] uppercase tracking-[0.03em] opacity-95">
          {site.announcementText}
        </span>
      ) : (
        <Link
          href={site.announcementHref}
          className="font-mono text-[11px] uppercase tracking-[0.03em] opacity-95 hover:opacity-100 hover:underline"
        >
          {site.announcementText}
        </Link>
      )}
      {site.announcementCtaLabel && (
        <span
          className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]"
          style={{ backgroundColor: site.announcementBadgeColor }}
        >
          {site.announcementCtaLabel}
        </span>
      )}
    </div>
  );
}
