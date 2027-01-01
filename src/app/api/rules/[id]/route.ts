import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { makeShortCode } from "@/lib/automation";
import {
  demoDeleteRule,
  demoUpdateRule,
  isDemoUser,
} from "@/lib/demoStore";
import { httpUrlSchema, SECRET_MASK, maskSecret } from "@/lib/ownership";

const updateRuleSchema = z.object({
  name: z.string().min(1).max(120).optional(),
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
    .optional(),
  mediaId: z.string().optional(),
  mediaCaption: z.string().optional().nullable(),
  keywords: z.string().optional(),
  matchMode: z.enum(["CONTAINS", "EXACT", "FUZZY", "ANY"]).optional(),
  dmMessage: z.string().min(1).max(1000).optional(),
  buttonTitle: z.string().max(20).optional().nullable(),
  buttonUrl: httpUrlSchema.optional().or(z.literal("")).nullable(),
  button2Title: z.string().max(20).optional().nullable(),
  button2Url: httpUrlSchema.optional().or(z.literal("")).nullable(),
  carouselJson: z.string().max(10000).optional().nullable(),
  trackLinks: z.boolean().optional(),
  publicReplyEnabled: z.boolean().optional(),
  publicReplyText: z.string().max(1000).optional().nullable(),
  requireFollow: z.boolean().optional(),
  followPromptMessage: z.string().max(640).optional().nullable(),
  followButtonLabel: z.string().max(20).optional().nullable(),
  notFollowingMessage: z.string().max(640).optional().nullable(),
  followUpEnabled: z.boolean().optional(),
  followUpDelayHours: z.number().int().min(1).max(23).optional(),
  followUpMessage: z.string().max(640).optional().nullable(),
  cooldownHours: z.number().int().min(0).max(720).optional(),
  outboundWebhookUrl: httpUrlSchema.optional().or(z.literal("")).nullable(),
  outboundWebhookSecret: z.string().max(200).optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = updateRuleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const cleanData = {
    ...parsed.data,
    buttonUrl: parsed.data.buttonUrl === "" ? null : parsed.data.buttonUrl,
    button2Url: parsed.data.button2Url === "" ? null : parsed.data.button2Url,
    outboundWebhookUrl:
      parsed.data.outboundWebhookUrl === ""
        ? null
        : parsed.data.outboundWebhookUrl,
  };
  
  if (cleanData.outboundWebhookSecret === SECRET_MASK) {
    delete cleanData.outboundWebhookSecret;
  }

  if (isDemoUser(user)) {
    const rule = demoUpdateRule(id, cleanData);
    if (!rule) {
      return NextResponse.json({ error: "Rule not found" }, { status: 404 });
    }
    return NextResponse.json({ rule });
  }

  const existingRule = await prisma.automationRule.findFirst({
    where: { id, account: { userId: user.id } },
  });
  if (!existingRule) {
    return NextResponse.json({ error: "Rule not found" }, { status: 404 });
  }

  const rule = await prisma.automationRule.update({
    where: { id },
    data: cleanData,
  });

  if (rule.trackLinks) {
    const existing = await prisma.trackedLink.findMany({
      where: { ruleId: rule.id },
    });
    for (const raw of [rule.buttonUrl, rule.button2Url]) {
      if (!raw || existing.some((l) => l.targetUrl === raw)) continue;
      let attempts = 0;
      while (attempts < 3) {
        try {
          await prisma.trackedLink.create({
            data: { code: makeShortCode(), ruleId: rule.id, targetUrl: raw },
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

  const maskedRule = { ...rule, outboundWebhookSecret: maskSecret(rule.outboundWebhookSecret) };
  return NextResponse.json({ rule: maskedRule });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (isDemoUser(user)) {
    demoDeleteRule(id);
    return NextResponse.json({ deleted: true });
  }

  const existingRule = await prisma.automationRule.findFirst({
    where: { id, account: { userId: user.id } },
  });
  if (!existingRule) {
    return NextResponse.json({ error: "Rule not found" }, { status: 404 });
  }

  await prisma.automationRule.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
