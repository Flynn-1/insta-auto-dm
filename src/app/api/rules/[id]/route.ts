import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  demoDeleteRule,
  demoUpdateRule,
  isDemoUser,
} from "@/lib/demoStore";

const updateRuleSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  triggerType: z.enum(["COMMENT", "DM", "STORY_REPLY"]).optional(),
  mediaId: z.string().optional(),
  keywords: z.string().optional(),
  matchMode: z.enum(["CONTAINS", "EXACT", "ANY"]).optional(),
  dmMessage: z.string().min(1).max(1000).optional(),
  buttonTitle: z.string().max(20).optional().nullable(),
  buttonUrl: z.string().url().optional().or(z.literal("")).nullable(),
  publicReplyEnabled: z.boolean().optional(),
  publicReplyText: z.string().max(300).optional().nullable(),
  requireFollow: z.boolean().optional(),
  followPromptMessage: z.string().max(640).optional().nullable(),
  followButtonLabel: z.string().max(20).optional().nullable(),
  notFollowingMessage: z.string().max(640).optional().nullable(),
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

  if (isDemoUser(user)) {
    const rule = demoUpdateRule(id, {
      ...parsed.data,
      buttonUrl: parsed.data.buttonUrl === "" ? null : parsed.data.buttonUrl,
    });
    if (!rule) {
      return NextResponse.json({ error: "Rule not found" }, { status: 404 });
    }
    return NextResponse.json({ rule });
  }

  const rule = await prisma.automationRule.update({
    where: { id },
    data: {
      ...parsed.data,
      buttonUrl:
        parsed.data.buttonUrl === "" ? null : parsed.data.buttonUrl,
    },
  });

  return NextResponse.json({ rule });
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

  await prisma.automationRule.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
