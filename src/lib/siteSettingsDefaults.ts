export type AnnouncementMode = "static" | "marquee";
export type AnnouncementSpeed = "slow" | "normal" | "fast" | "custom";
export type AnnouncementHoverBehavior = "continue" | "pause";

export interface SiteSettingsDto {
  announcementEnabled: boolean;
  announcementMode: AnnouncementMode;
  announcementBadge: string;
  announcementBadgeColor: string;
  announcementBgColor: string;
  announcementTextColor: string;
  announcementText: string;
  announcementSecondaryText: string;
  announcementCtaLabel: string;
  announcementHref: string;
  announcementBgImageUrl: string;
  announcementSpeed: AnnouncementSpeed;
  announcementSpeedSec: number;
  announcementFontSize: number;
  announcementHoverBehavior: AnnouncementHoverBehavior;
  maintenanceEnabled: boolean;
  maintenanceMessage: string;
  allowSignups: boolean;
  supportEmail: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsDto = {
  announcementEnabled: true,
  announcementMode: "static",
  announcementBadge: "New",
  announcementBadgeColor: "#79ff72",
  announcementBgColor: "#0f0f0f",
  announcementTextColor: "#ffffff",
  announcementText: "29 Ready-to-Run Instagram DM Playbooks — Launch Free →",
  announcementSecondaryText: "",
  announcementCtaLabel: "",
  announcementHref: "/templates",
  announcementBgImageUrl: "",
  announcementSpeed: "normal",
  announcementSpeedSec: 22,
  announcementFontSize: 16,
  announcementHoverBehavior: "continue",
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

export function sanitizeImageUrl(raw: string | undefined): string {
  const val = (raw || "").trim();
  if (!val) return "";
  if (val.startsWith("/") && !val.startsWith("//")) return val;
  if (/^https:\/\//i.test(val)) return val;
  return "";
}
