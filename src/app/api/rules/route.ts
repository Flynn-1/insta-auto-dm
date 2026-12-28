import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { demoCreateRule, demoListRules, isDemoUser } from "@/lib/demoStore";

export const dynamic = "force-dynamic";

const createRuleSchema = z.object({
  accountId: z.string().min(1),
  name: z.string().min(1).max(120),
  triggerType: z.enum(["COMMENT", "DM", "STORY_REPLY"]).default("COMMENT"),
  mediaId: z.string().default("ALL"),
  mediaCaption: z.string().optional().nullable(),
  mediaThumbnail: z.string().optional().nullable(),
  keywords: z.string().default(""),
  matchMode: z.enum(["CONTAINS", "EXACT", "ANY"]).default("CONTAINS"),
  dmMessage: z.string().min(1).max(1000),
  buttonTitle: z.string().max(20).optional().nullable(),
  buttonUrl: z.string().url().optional().or(z.literal("")).nullable(),
  publicReplyEnabled: z.boolean().default(false),
  publicReplyText: z.string().max(300).optional().nullable(),
  requireFollow: z.boolean().default(false),
  followPromptMessage: z.string().max(640).optional().nullable(),
  followButtonLabel: z.string().max(20).optional().nullable(),
  notFollowingMessage: z.string().max(640).optional().nullable(),
  isActive: z.boolean().default(true),
});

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
    where: accountId ? { accountId } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      account: { select: { id: true, username: true } },
    },
  });
  return NextResponse.json({ rules });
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

    const rule = await prisma.automationRule.create({
      data: {
        accountId: data.accountId,
        name: data.name,
        triggerType: data.triggerType,
        mediaId: data.mediaId || "ALL",
        mediaCaption: data.mediaCaption || null,
        mediaThumbnail: data.mediaThumbnail || null,
        keywords: data.keywords,
        matchMode: data.matchMode,
        dmMessage: data.dmMessage,
        buttonTitle: data.buttonTitle?.trim() || null,
        buttonUrl: data.buttonUrl?.trim() || null,
        publicReplyEnabled: data.publicReplyEnabled,
        publicReplyText: data.publicReplyText?.trim() || null,
        requireFollow: data.requireFollow,
        followPromptMessage: data.followPromptMessage?.trim() || null,
        followButtonLabel: data.followButtonLabel?.trim() || null,
        notFollowingMessage: data.notFollowingMessage?.trim() || null,
        isActive: data.isActive,
      },
    });

    return NextResponse.json({ rule }, { status: 201 });
  } catch (err) {
    console.error("Create rule error:", err);
    return NextResponse.json(
      { error: "Failed to create rule" },
      { status: 500 }
    );
  }
}
