import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";
import { requireOwnedAccount } from "@/lib/ownership";
import { parseBasicPayload, serializeBasicPayload } from "@/lib/basicPayload";
import {
  EMAIL_TEMPLATE_STYLES,
  sanitizeBrandColor,
  type EmailTemplateStyle,
  type SavedEmailTemplate,
} from "@/lib/emailTemplates";

export const dynamic = "force-dynamic";

const MAX_SAVED_TEMPLATES = 20;

const demoTemplatesKey = "__autodmSavedEmailTemplates";
function getDemoStore(): Map<string, SavedEmailTemplate[]> {
  const g = globalThis as unknown as Record<
    string,
    Map<string, SavedEmailTemplate[]> | undefined
  >;
  if (!g[demoTemplatesKey]) {
    g[demoTemplatesKey] = new Map();
  }
  return g[demoTemplatesKey]!;
}

const createTemplateSchema = z.object({
  accountId: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  emailMode: z.enum(["TEMPLATE", "HTML"]).default("TEMPLATE"),
  templateStyle: z
    .enum(EMAIL_TEMPLATE_STYLES)
    .default("creator-drop"),
  brandColor: z.string().max(20).default("#1D4ED8"),
  subject: z.string().max(200).default(""),
  headerTitle: z.string().max(120).default(""),
  body: z.string().max(10000).default(""),
  ctaLabel: z.string().max(60).default(""),
  ctaUrl: z.string().max(1000).default(""),
  footerText: z.string().max(300).default(""),
  htmlBody: z.string().max(50000).default(""),
});

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accountId = new URL(request.url).searchParams.get("accountId");
  if (!accountId) {
    return NextResponse.json(
      { error: "accountId is required" },
      { status: 400 }
    );
  }

  if (isDemoUser(user)) {
    return NextResponse.json({
      templates: getDemoStore().get(accountId) || [],
    });
  }

  const owned = await requireOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const row = await prisma.accountBasicSettings.findUnique({
    where: { accountId },
    select: { conversationStarters: true },
  });
  const payload = parseBasicPayload(row?.conversationStarters);
  return NextResponse.json({ templates: payload.savedEmailTemplates });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = createTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const template: SavedEmailTemplate = {
    id: `tpl_${crypto.randomBytes(6).toString("hex")}`,
    name: d.name,
    emailMode: d.emailMode,
    templateStyle: d.templateStyle as EmailTemplateStyle,
    brandColor: sanitizeBrandColor(d.brandColor),
    subject: d.subject,
    headerTitle: d.headerTitle,
    body: d.body,
    ctaLabel: d.ctaLabel,
    ctaUrl: d.ctaUrl,
    footerText: d.footerText,
    htmlBody: d.emailMode === "HTML" ? d.htmlBody : "",
    createdAt: new Date().toISOString(),
  };

  if (isDemoUser(user)) {
    const store = getDemoStore();
    const existing = store.get(d.accountId) || [];
    if (existing.length >= MAX_SAVED_TEMPLATES) {
      return NextResponse.json(
        { error: `Maximum of ${MAX_SAVED_TEMPLATES} saved templates reached.` },
        { status: 400 }
      );
    }
    const next = [template, ...existing];
    store.set(d.accountId, next);
    return NextResponse.json({ template, templates: next }, { status: 201 });
  }

  const owned = await requireOwnedAccount(d.accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const existingRow = await prisma.accountBasicSettings.findUnique({
    where: { accountId: d.accountId },
    select: { conversationStarters: true },
  });
  const payload = parseBasicPayload(existingRow?.conversationStarters);
  if (payload.savedEmailTemplates.length >= MAX_SAVED_TEMPLATES) {
    return NextResponse.json(
      { error: `Maximum of ${MAX_SAVED_TEMPLATES} saved templates reached.` },
      { status: 400 }
    );
  }

  const nextTemplates = [template, ...payload.savedEmailTemplates];
  const serialized = serializeBasicPayload({
    ...payload,
    savedEmailTemplates: nextTemplates,
  });

  await prisma.accountBasicSettings.upsert({
    where: { accountId: d.accountId },
    update: { conversationStarters: serialized },
    create: { accountId: d.accountId, conversationStarters: serialized },
  });

  return NextResponse.json(
    { template, templates: nextTemplates },
    { status: 201 }
  );
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const accountId = params.get("accountId");
  const id = params.get("id");
  if (!accountId || !id) {
    return NextResponse.json(
      { error: "accountId and id are required" },
      { status: 400 }
    );
  }

  if (isDemoUser(user)) {
    const store = getDemoStore();
    const next = (store.get(accountId) || []).filter((t) => t.id !== id);
    store.set(accountId, next);
    return NextResponse.json({ templates: next });
  }

  const owned = await requireOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const existingRow = await prisma.accountBasicSettings.findUnique({
    where: { accountId },
    select: { conversationStarters: true },
  });
  const payload = parseBasicPayload(existingRow?.conversationStarters);
  const nextTemplates = payload.savedEmailTemplates.filter((t) => t.id !== id);
  const serialized = serializeBasicPayload({
    ...payload,
    savedEmailTemplates: nextTemplates,
  });

  await prisma.accountBasicSettings.upsert({
    where: { accountId },
    update: { conversationStarters: serialized },
    create: { accountId, conversationStarters: serialized },
  });

  return NextResponse.json({ templates: nextTemplates });
}
