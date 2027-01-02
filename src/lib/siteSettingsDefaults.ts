export interface SiteSettingsDto {
  announcementEnabled: boolean;
  announcementBadge: string;
  announcementBadgeColor: string;
  announcementText: string;
  announcementHref: string;
  maintenanceEnabled: boolean;
  maintenanceMessage: string;
  allowSignups: boolean;
  supportEmail: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsDto = {
  announcementEnabled: true,
  announcementBadge: "New",
  announcementBadgeColor: "#79ff72",
  announcementText: "29 Ready-to-Run Instagram DM Playbooks — Launch Free →",
  announcementHref: "/templates",
  maintenanceEnabled: false,
  maintenanceMessage: "",
  allowSignups: true,
  supportEmail: "support@cylrc.in",
};

export const SITE_SETTINGS_STORAGE_KEY = "global";

export function sanitizeHexColor(raw: string | undefined, fallback: string): string {
  const val = (raw || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

export function sanitizeSiteHref(raw: string | undefined, fallback: string): string {
  const val = (raw || "").trim();
  if (!val) return fallback;
  if (val.startsWith("/") && !val.startsWith("//")) return val;
  if (/^https:\/\//i.test(val)) return val;
  return fallback;
}
