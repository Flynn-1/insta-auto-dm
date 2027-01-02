import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/adminAuth";
import { getSiteSettings } from "@/lib/siteSettings";
import {
  DEFAULT_SITE_SETTINGS,
  SITE_SETTINGS_STORAGE_KEY,
  sanitizeHexColor,
  sanitizeImageUrl,
  sanitizeSiteHref,
} from "@/lib/siteSettingsDefaults";

export const dynamic = "force-dynamic";

const siteSettingsSchema = z.object({
  announcementEnabled: z.boolean(),
  announcementMode: z.enum(["static", "marquee"]).default("static"),
  announcementBadge: z.string().trim().max(24),
  announcementBadgeColor: z.string().trim().max(20),
  announcementBgColor: z.string().trim().max(20).default("#0f0f0f"),
  announcementTextColor: z.string().trim().max(20).default("#ffffff"),
  announcementText: z.string().trim().min(1).max(160),
  announcementSecondaryText: z.string().trim().max(48).default(""),
  announcementCtaLabel: z.string().trim().max(32).default(""),
  announcementHref: z.string().trim().max(300),
  announcementBgImageUrl: z.string().trim().max(500).default(""),
  announcementSpeed: z.enum(["slow", "normal", "fast", "custom"]).default("normal"),
  announcementSpeedSec: z.number().int().min(5).max(120).default(22),
  announcementFontSize: z.number().int().min(12).max(32).default(16),
  announcementHoverBehavior: z.enum(["continue", "pause"]).default("continue"),
  maintenanceEnabled: z.boolean(),
  maintenanceMessage: z.string().trim().max(240),
  allowSignups: z.boolean(),
  supportEmail: z.string().trim().email().max(120),
});

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PUT(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = siteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid site settings. Check required fields and URLs." },
      { status: 400 }
    );
  }

  const cleaned = {
    ...parsed.data,
    announcementBadgeColor: sanitizeHexColor(
      parsed.data.announcementBadgeColor,
      DEFAULT_SITE_SETTINGS.announcementBadgeColor
    ),
    announcementBgColor: sanitizeHexColor(
      parsed.data.announcementBgColor,
      DEFAULT_SITE_SETTINGS.announcementBgColor
    ),
    announcementTextColor: sanitizeHexColor(
      parsed.data.announcementTextColor,
      DEFAULT_SITE_SETTINGS.announcementTextColor
    ),
    announcementHref: sanitizeSiteHref(
      parsed.data.announcementHref,
      DEFAULT_SITE_SETTINGS.announcementHref
    ),
    announcementBgImageUrl: sanitizeImageUrl(parsed.data.announcementBgImageUrl),
  };

  try {
    await prisma.siteSetting.upsert({
      where: { key: SITE_SETTINGS_STORAGE_KEY },
      create: {
        key: SITE_SETTINGS_STORAGE_KEY,
        value: JSON.stringify(cleaned),
        updatedBy: admin.email,
      },
      update: {
        value: JSON.stringify(cleaned),
        updatedBy: admin.email,
      },
    });
    return NextResponse.json({ ok: true, settings: cleaned });
  } catch (err) {
    console.error("Save site settings error:", err);
    return NextResponse.json(
      { error: "Could not save site settings. Run the SiteSetting SQL migration first." },
      { status: 500 }
    );
  }
}
