import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enqueueAndRunAutomation } from "@/lib/automation";
import { getCurrentUser } from "@/lib/auth";
import { demoSimulate, isDemoUser } from "@/lib/demoStore";

const simulateSchema = z.object({
  accountId: z.string().min(1),
  triggerType: z.enum(["COMMENT", "DM", "STORY_REPLY"]).default("COMMENT"),
  mediaId: z.string().optional(),
  username: z.string().default("test_follower"),
  text: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = simulateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    if (isDemoUser(user)) {
      return NextResponse.json(demoSimulate(parsed.data));
    }

    const account = await prisma.instagramAccount.findUnique({
      where: { id: parsed.data.accountId },
    });
    if (!account) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const simId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    await prisma.webhookLog.create({
      data: {
        eventType: `SIMULATED_${parsed.data.triggerType}`,
        summary: `@${parsed.data.username}: "${parsed.data.text}"`,
        payloadJson: JSON.stringify(parsed.data),
      },
    });

    const result = await enqueueAndRunAutomation({
      account,
      triggerType: parsed.data.triggerType,
      eventKey: `sim:${simId}`,
      recipientId: `sim_user_${simId}`,
      recipientUsername: parsed.data.username,
      commentId:
        parsed.data.triggerType === "COMMENT" ? `sim_comment_${simId}` : undefined,
      mediaId: parsed.data.mediaId || "ALL",
      text: parsed.data.text,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("Simulation error:", err);
    return NextResponse.json(
      { error: "Simulation failed" },
      { status: 500 }
    );
  }
}
