import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/adminAuth";
import {
  EMAIL_TEMPLATE_STYLES,
  sanitizeBrandColor,
  type EmailTemplateStyle,
} from "@/lib/emailTemplates";
import {
  CUSTOM_EMAIL_SLUG_REGEX,
  DEFAULT_SYSTEM_EMAIL_TEMPLATES,
  isBuiltInEmailSlug,
  SYSTEM_EMAIL_SLUGS,
  type SystemEmailTemplateDto,
} from "@/lib/systemEmails";

export const dynamic = "force-dynamic";

const upsertSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(CUSTOM_EMAIL_SLUG_REGEX),
  name: z.string().trim().min(1).max(80),
  subject: z.string().trim().min(1).max(200),
  templateStyle: z.enum(EMAIL_TEMPLATE_STYLES).default("editorial-newsletter"),
  brandColor: z.string().max(20).default("#0f0f0f"),
  headerTitle: z.string().trim().min(1).max(140),
  body: z.string().min(1).max(10000),
  ctaLabel: z.string().max(80).default(""),
  ctaUrl: z.string().max(1000).default(""),
  footerText: z.string().max(300).default(""),
  htmlBody: z.string().max(50000).default(""),
  useRawHtml: z.boolean().default(false),
});

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let rows: Array<{
    slug: string;
    name: string;
    subject: string;
    templateStyle: string;
    brandColor: string;
    headerTitle: string;
    body: string;
    ctaLabel: string;
    ctaUrl: string;
    footerText: string;
    htmlBody: string | null;
    useRawHtml: boolean;
    updatedAt: Date;
  }> = [];

  try {
    rows = await prisma.systemEmailTemplate.findMany();
  } catch {
    // Gracefully return defaults before `prisma db push` creates the table.
  }

  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const builtIn: SystemEmailTemplateDto[] = SYSTEM_EMAIL_SLUGS.map((slug) => {
    const def = DEFAULT_SYSTEM_EMAIL_TEMPLATES[slug];
    const row = bySlug.get(slug);
    if (!row) return { ...def, isCustom: false };
    const style = (EMAIL_TEMPLATE_STYLES as readonly string[]).includes(
      row.templateStyle
    )
      ? (row.templateStyle as EmailTemplateStyle)
      : def.templateStyle;
    return {
      slug,
      name: row.name || def.name,
      subject: row.subject || def.subject,
      templateStyle: style,
      brandColor: sanitizeBrandColor(row.brandColor, def.brandColor),
      headerTitle: row.headerTitle || def.headerTitle,
      body: row.body || def.body,
      ctaLabel: row.ctaLabel ?? def.ctaLabel,
      ctaUrl: row.ctaUrl ?? def.ctaUrl,
      footerText: row.footerText ?? def.footerText,
      htmlBody: row.htmlBody || "",
      useRawHtml: row.useRawHtml,
      isCustom: false,
      updatedAt: row.updatedAt.toISOString(),
    };
  });

  const custom: SystemEmailTemplateDto[] = rows
    .filter((r) => !isBuiltInEmailSlug(r.slug))
    .map((row) => ({
      slug: row.slug,
      name: row.name,
      subject: row.subject,
      templateStyle: (EMAIL_TEMPLATE_STYLES as readonly string[]).includes(
        row.templateStyle
      )
        ? (row.templateStyle as EmailTemplateStyle)
        : "editorial-newsletter",
      brandColor: sanitizeBrandColor(row.brandColor, "#0f0f0f"),
      headerTitle: row.headerTitle,
      body: row.body,
      ctaLabel: row.ctaLabel ?? "",
      ctaUrl: row.ctaUrl ?? "",
      footerText: row.footerText ?? "",
      htmlBody: row.htmlBody || "",
      useRawHtml: row.useRawHtml,
      isCustom: true,
      updatedAt: row.updatedAt.toISOString(),
    }));

  return NextResponse.json({ templates: [...builtIn, ...custom] });
}

export async function PUT(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const brandColor = sanitizeBrandColor(d.brandColor, "#0f0f0f");

  const saved = await prisma.systemEmailTemplate.upsert({
    where: { slug: d.slug },
    update: {
      name: d.name,
      subject: d.subject,
      templateStyle: d.templateStyle,
      brandColor,
      headerTitle: d.headerTitle,
      body: d.body,
      ctaLabel: d.ctaLabel,
      ctaUrl: d.ctaUrl,
      footerText: d.footerText,
      htmlBody: d.htmlBody || null,
      useRawHtml: d.useRawHtml,
      updatedBy: admin.email,
    },
    create: {
      slug: d.slug,
      name: d.name,
      subject: d.subject,
      templateStyle: d.templateStyle,
      brandColor,
      headerTitle: d.headerTitle,
      body: d.body,
      ctaLabel: d.ctaLabel,
      ctaUrl: d.ctaUrl,
      footerText: d.footerText,
      htmlBody: d.htmlBody || null,
      useRawHtml: d.useRawHtml,
      updatedBy: admin.email,
    },
  });

  return NextResponse.json({
    ok: true,
    template: {
      slug: saved.slug,
      name: saved.name,
      subject: saved.subject,
      templateStyle: saved.templateStyle as EmailTemplateStyle,
      brandColor: saved.brandColor,
      headerTitle: saved.headerTitle,
      body: saved.body,
      ctaLabel: saved.ctaLabel,
      ctaUrl: saved.ctaUrl,
      footerText: saved.footerText,
      htmlBody: saved.htmlBody || "",
      useRawHtml: saved.useRawHtml,
      isCustom: !isBuiltInEmailSlug(saved.slug),
      updatedAt: saved.updatedAt.toISOString(),
    },
  });
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const slug = typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
  if (!slug || !CUSTOM_EMAIL_SLUG_REGEX.test(slug)) {
    return NextResponse.json({ error: "Invalid template slug." }, { status: 400 });
  }
  if (isBuiltInEmailSlug(slug)) {
    return NextResponse.json(
      { error: "Built-in system templates cannot be deleted." },
      { status: 400 }
    );
  }

  try {
    await prisma.systemEmailTemplate.delete({ where: { slug } });
    return NextResponse.json({ ok: true, message: "Custom template deleted." });
  } catch (err) {
    console.error("Delete custom email template error:", err);
    return NextResponse.json(
      { error: "Template not found or could not be deleted." },
      { status: 404 }
    );
  }
}
