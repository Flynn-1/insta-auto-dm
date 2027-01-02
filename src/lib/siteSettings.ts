import { prisma } from "./prisma";
import {
  DEFAULT_SITE_SETTINGS,
  SITE_SETTINGS_STORAGE_KEY,
  sanitizeHexColor,
  sanitizeSiteHref,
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
    return {
      announcementEnabled:
        typeof parsed.announcementEnabled === "boolean"
          ? parsed.announcementEnabled
          : DEFAULT_SITE_SETTINGS.announcementEnabled,
      announcementBadge:
        typeof parsed.announcementBadge === "string"
          ? parsed.announcementBadge.slice(0, 24)
          : DEFAULT_SITE_SETTINGS.announcementBadge,
      announcementBadgeColor: sanitizeHexColor(
        parsed.announcementBadgeColor,
        DEFAULT_SITE_SETTINGS.announcementBadgeColor
      ),
      announcementText:
        typeof parsed.announcementText === "string" &&
        parsed.announcementText.trim()
          ? parsed.announcementText.slice(0, 160)
          : DEFAULT_SITE_SETTINGS.announcementText,
      announcementHref: sanitizeSiteHref(
        parsed.announcementHref,
        DEFAULT_SITE_SETTINGS.announcementHref
      ),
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
