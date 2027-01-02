import { prisma } from "./prisma";
import {
  DEFAULT_SITE_SETTINGS,
  SITE_SETTINGS_STORAGE_KEY,
  sanitizeHexColor,
  sanitizeImageUrl,
  sanitizeSiteHref,
  type AnnouncementHoverBehavior,
  type AnnouncementMode,
  type AnnouncementSpeed,
  type SiteSettingsDto,
} from "./siteSettingsDefaults";

export async function getSiteSettings(): Promise<SiteSettingsDto> {
  try {
    const row = await prisma.siteSetting.findUnique({
      where: { key: SITE_SETTINGS_STORAGE_KEY },
      select: { value: true },
    });
    if (!row?.value) return { ...DEFAULT_SITE_SETTINGS };

    const parsed = JSON.parse(row.value) as Partial<SiteSettingsDto>;
    const mode: AnnouncementMode =
      parsed.announcementMode === "marquee" ? "marquee" : "static";
    const speed: AnnouncementSpeed =
      parsed.announcementSpeed === "slow" ||
      parsed.announcementSpeed === "fast" ||
      parsed.announcementSpeed === "custom"
        ? parsed.announcementSpeed
        : "normal";
    const rawSec = Number(parsed.announcementSpeedSec);
    const speedSec = Number.isFinite(rawSec)
      ? Math.min(120, Math.max(5, Math.round(rawSec)))
      : DEFAULT_SITE_SETTINGS.announcementSpeedSec;
    const rawFontSize = Number(parsed.announcementFontSize);
    const fontSize = Number.isFinite(rawFontSize)
      ? Math.min(32, Math.max(12, Math.round(rawFontSize)))
      : DEFAULT_SITE_SETTINGS.announcementFontSize;
    const hoverBehavior: AnnouncementHoverBehavior =
      parsed.announcementHoverBehavior === "pause" ? "pause" : "continue";

    return {
      announcementEnabled:
        typeof parsed.announcementEnabled === "boolean"
          ? parsed.announcementEnabled
          : DEFAULT_SITE_SETTINGS.announcementEnabled,
      announcementMode: mode,
      announcementBadge:
        typeof parsed.announcementBadge === "string"
          ? parsed.announcementBadge.slice(0, 24)
          : DEFAULT_SITE_SETTINGS.announcementBadge,
      announcementBadgeColor: sanitizeHexColor(
        parsed.announcementBadgeColor,
        DEFAULT_SITE_SETTINGS.announcementBadgeColor
      ),
      announcementBgColor: sanitizeHexColor(
        parsed.announcementBgColor,
        DEFAULT_SITE_SETTINGS.announcementBgColor
      ),
      announcementTextColor: sanitizeHexColor(
        parsed.announcementTextColor,
        DEFAULT_SITE_SETTINGS.announcementTextColor
      ),
      announcementText:
        typeof parsed.announcementText === "string" &&
        parsed.announcementText.trim()
          ? parsed.announcementText.slice(0, 160)
          : DEFAULT_SITE_SETTINGS.announcementText,
      announcementSecondaryText:
        typeof parsed.announcementSecondaryText === "string"
          ? parsed.announcementSecondaryText.slice(0, 48)
          : "",
      announcementCtaLabel:
        typeof parsed.announcementCtaLabel === "string"
          ? parsed.announcementCtaLabel.slice(0, 32)
          : "",
      announcementHref: sanitizeSiteHref(
        parsed.announcementHref,
        DEFAULT_SITE_SETTINGS.announcementHref
      ),
      announcementBgImageUrl: sanitizeImageUrl(parsed.announcementBgImageUrl),
      announcementSpeed: speed,
      announcementSpeedSec: speedSec,
      announcementFontSize: fontSize,
      announcementHoverBehavior: hoverBehavior,
      maintenanceEnabled:
        typeof parsed.maintenanceEnabled === "boolean"
          ? parsed.maintenanceEnabled
          : DEFAULT_SITE_SETTINGS.maintenanceEnabled,
      maintenanceMessage:
        typeof parsed.maintenanceMessage === "string"
          ? parsed.maintenanceMessage.slice(0, 240)
          : DEFAULT_SITE_SETTINGS.maintenanceMessage,
      allowSignups:
        typeof parsed.allowSignups === "boolean"
          ? parsed.allowSignups
          : DEFAULT_SITE_SETTINGS.allowSignups,
      supportEmail:
        typeof parsed.supportEmail === "string" && parsed.supportEmail.includes("@")
          ? parsed.supportEmail.trim().slice(0, 120)
          : DEFAULT_SITE_SETTINGS.supportEmail,
    };
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}
