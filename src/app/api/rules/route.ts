import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { makeShortCode } from "@/lib/automation";
import { demoCreateRule, demoListRules, isDemoUser } from "@/lib/demoStore";
import { httpUrlSchema, requireOwnedAccount, maskSecret } from "@/lib/ownership";

export const dynamic = "force-dynamic";

const createRuleSchema = z.object({
  accountId: z.string().min(1),
  name: z.string().min(1).max(120),
  folder: z.string().max(60).optional().nullable(),
  triggerType: z
    .enum([
      "COMMENT",
      "LIVE_COMMENT",
      "DM",
      "CLICK_TO_DM_AD",
      "STORY_REPLY",
      "STORY_MENTION",
      "WELCOME",
      "DEFAULT_FALLBACK",
    ])
    .default("COMMENT"),
  mediaId: z.string().default("ALL"),
  mediaCaption: z.string().optional().nullable(),
  mediaThumbnail: z.string().optional().nullable(),
  keywords: z.string().default(""),
  matchMode: z.enum(["CONTAINS", "EXACT", "FUZZY", "ANY"]).default("CONTAINS"),
  dmMessage: z.string().min(1).max(1000),
  buttonTitle: z.string().max(20).optional().nullable(),
  buttonUrl: httpUrlSchema.optional().or(z.literal("")).nullable(),
  button2Title: z.string().max(20).optional().nullable(),
  button2Url: httpUrlSchema.optional().or(z.literal("")).nullable(),
  carouselJson: z.string().max(10000).optional().nullable(),
  trackLinks: z.boolean().default(true),
  publicReplyEnabled: z.boolean().default(false),
  publicReplyText: z.string().max(1000).optional().nullable(),
  requireFollow: z.boolean().default(false),
  followPromptMessage: z.string().max(640).optional().nullable(),
  followButtonLabel: z.string().max(20).optional().nullable(),
  notFollowingMessage: z.string().max(640).optional().nullable(),
  followUpEnabled: z.boolean().default(false),
  followUpDelayHours: z.number().int().min(1).max(23).default(23),
  followUpMessage: z.string().max(640).optional().nullable(),
  cooldownHours: z.number().int().min(0).max(720).default(0),
  outboundWebhookUrl: httpUrlSchema.optional().or(z.literal("")).nullable(),
  outboundWebhookSecret: z.string().max(200).optional().nullable(),
  isActive: z.boolean().default(true),
});

async function ensureTrackedLinks(ruleId: string, urls: Array<string | null>) {
  const existing = await prisma.trackedLink.findMany({ where: { ruleId } });
  for (const raw of urls) {
    if (!raw) continue;
    if (existing.some((l) => l.targetUrl === raw)) continue;
    let attempts = 0;
    while (attempts < 3) {
      try {
        await prisma.trackedLink.create({
          data: {
            code: makeShortCode(),
            ruleId,
            targetUrl: raw,
          },
        });
        break;
      } catch (err: any) {
        if (err.code === "P2002") {
          attempts++;
        } else {
          throw err;
        }
      }
    }
  }
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accountId = new URL(request.url).searchParams.get("accountId");
  if (isDemoUser(user)) {
    return NextResponse.json({ rules: demoListRules(accountId) });
  }

  const rules = await prisma.automationRule.findMany({
    where: { account: { userId: user.id }, ...(accountId ? { accountId } : {}) },
    orderBy: { createdAt: "desc" },
    include: {
      account: { select: { id: true, username: true } },
      trackedLinks: { select: { clicks: true } },
    },
  });

  return NextResponse.json({
    rules: rules.map(({ trackedLinks, outboundWebhookSecret, ...rest }) => ({
      ...rest,
      outboundWebhookSecret: maskSecret(outboundWebhookSecret),
      clicks: trackedLinks.reduce((sum, l) => sum + l.clicks, 0),
    })),
  });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (isDemoUser(user)) {
      return NextResponse.json({ rule: demoCreateRule(data) }, { status: 201 });
    }

    const owned = await requireOwnedAccount(data.accountId, user.id);
    if (!owned) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const btn1Url = data.buttonUrl?.trim() || null;
    const btn2Url = data.button2Url?.trim() || null;

    const rule = await prisma.automationRule.create({
      data: {
        accountId: data.accountId,
        name: data.name,
        folder: data.folder?.trim() || null,
        triggerType: data.triggerType,
        mediaId: data.mediaId || "ALL",
        mediaCaption: data.mediaCaption || null,
        mediaThumbnail: data.mediaThumbnail || null,
        keywords: data.keywords,
        matchMode: data.matchMode,
        dmMessage: data.dmMessage,
        buttonTitle: data.buttonTitle?.trim() || null,
        buttonUrl: btn1Url,
        button2Title: data.button2Title?.trim() || null,
        button2Url: btn2Url,
        carouselJson: data.carouselJson || null,
        trackLinks: data.trackLinks,
        publicReplyEnabled: data.publicReplyEnabled,
        publicReplyText: data.publicReplyText?.trim() || null,
        requireFollow: data.requireFollow,
        followPromptMessage: data.followPromptMessage?.trim() || null,
        followButtonLabel: data.followButtonLabel?.trim() || null,
        notFollowingMessage: data.notFollowingMessage?.trim() || null,
        followUpEnabled: data.followUpEnabled,
        followUpDelayHours: data.followUpDelayHours,
        followUpMessage: data.followUpMessage?.trim() || null,
        cooldownHours: data.cooldownHours,
        outboundWebhookUrl: data.outboundWebhookUrl?.trim() || null,
        outboundWebhookSecret: data.outboundWebhookSecret?.trim() || null,
        isActive: data.isActive,
      },
    });

    if (data.trackLinks) {
      await ensureTrackedLinks(rule.id, [btn1Url, btn2Url]);
    }

    const maskedRule = { ...rule, outboundWebhookSecret: maskSecret(rule.outboundWebhookSecret) };
    return NextResponse.json({ rule: { ...maskedRule, clicks: 0 } }, { status: 201 });
  } catch (err) {
    console.error("Create rule error:", err);
    return NextResponse.json(
      { error: "Failed to create rule" },
      { status: 500 }
    );
  }
}
