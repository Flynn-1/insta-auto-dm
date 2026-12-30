import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_FOLLOW_BUTTON,
  DEFAULT_NOT_FOLLOWING,
  enqueueAndRunAutomation,
} from "@/lib/automation";
import { runAiAgentForDm } from "@/lib/aiAgent";
import { getCurrentUser } from "@/lib/auth";
import {
  demoSimulate,
  demoSimulateFollowCheck,
  isDemoUser,
} from "@/lib/demoStore";

const simulateSchema = z.object({
  action: z.enum(["TRIGGER", "FOLLOW_CHECK"]).default("TRIGGER"),
  accountId: z.string().min(1),
  triggerType: z
    .enum([
      "COMMENT",
      "DM",
      "STORY_REPLY",
      "STORY_MENTION",
      "WELCOME",
      "DEFAULT_FALLBACK",
    ])
    .default("COMMENT"),
  mediaId: z.string().optional(),
  username: z.string().default("test_follower"),
  text: z.string().default(""),
  ruleId: z.string().optional(),
  isFollowing: z.boolean().optional(),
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

    if (parsed.data.action === "FOLLOW_CHECK") {
      if (!parsed.data.ruleId) {
        return NextResponse.json(
          { error: "ruleId is required for FOLLOW_CHECK" },
          { status: 400 }
        );
      }

      if (isDemoUser(user)) {
        return NextResponse.json(
          demoSimulateFollowCheck({
            accountId: parsed.data.accountId,
            ruleId: parsed.data.ruleId,
            username: parsed.data.username,
            isFollowing: Boolean(parsed.data.isFollowing),
          })
        );
      }

      const rule = await prisma.automationRule.findFirst({
        where: {
          id: parsed.data.ruleId,
          accountId: parsed.data.accountId,
          account: { userId: user.id }
        },
      });
      if (!rule) {
        return NextResponse.json({ matched: false }, { status: 404 });
      }

      const simId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const buttonLabel = rule.followButtonLabel?.trim() || DEFAULT_FOLLOW_BUTTON;

      await prisma.webhookLog.create({
        data: {
          eventType: "SIMULATED_POSTBACK",
          summary: `@${parsed.data.username} clicked verify (following=${Boolean(parsed.data.isFollowing)})`,
          payloadJson: JSON.stringify(parsed.data),
        },
      });

      if (!parsed.data.isFollowing) {
        const reminder = rule.notFollowingMessage?.trim() || DEFAULT_NOT_FOLLOWING;
        const job = await prisma.dmJob.create({
          data: {
            accountId: parsed.data.accountId,
            ruleId: rule.id,
            eventKey: `sim:${simId}`,
            triggerType: "FOLLOW_CHECK",
            recipientId: `sim_user_${simId}`,
            recipientUsername: parsed.data.username,
            triggerText: buttonLabel,
            dmMessage: reminder,
            buttonTitle: buttonLabel,
            status: "AWAITING_FOLLOW",
            attempts: 1,
          },
        });
        return NextResponse.json({
          matched: true,
          jobId: job.id,
          ruleId: rule.id,
          status: "AWAITING_FOLLOW",
          isFollowing: false,
          message: reminder,
          buttonLabel,
        });
      }

      const job = await prisma.dmJob.create({
        data: {
          accountId: parsed.data.accountId,
          ruleId: rule.id,
          eventKey: `sim:${simId}`,
          triggerType: "FOLLOW_CHECK",
          recipientId: `sim_user_${simId}`,
          recipientUsername: parsed.data.username,
          triggerText: buttonLabel,
          dmMessage: rule.dmMessage,
          buttonTitle: rule.buttonTitle,
          buttonUrl: rule.buttonUrl,
          status: "SENT",
          attempts: 1,
          sentAt: new Date(),
        },
      });
      return NextResponse.json({
        matched: true,
        jobId: job.id,
        ruleId: rule.id,
        status: "SENT",
        isFollowing: true,
        message: rule.dmMessage,
        buttonTitle: rule.buttonTitle,
        buttonUrl: rule.buttonUrl,
      });
    }

    const allowsEmptyText =
      parsed.data.triggerType === "WELCOME" ||
      parsed.data.triggerType === "STORY_MENTION";
    if (!parsed.data.text.trim() && !allowsEmptyText) {
      return NextResponse.json(
        { error: "Incoming text is required" },
        { status: 400 }
      );
    }

    if (isDemoUser(user)) {
      return NextResponse.json(demoSimulate(parsed.data));
    }

    const account = await prisma.instagramAccount.findFirst({
      where: { id: parsed.data.accountId, userId: user.id },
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
      skipDefaultFallback: true,
    });

    if (
      !result.matched &&
      (parsed.data.triggerType === "DM" ||
        parsed.data.triggerType === "STORY_REPLY") &&
      parsed.data.text.trim()
    ) {
      const aiSim = await runAiAgentForDm({
        account,
        recipientId: `sim_user_${simId}`,
        recipientUsername: parsed.data.username,
        eventKey: `sim:${simId}`,
        text: parsed.data.text,
        requiredMode: "ANY_ACTIVE",
      });
      if (aiSim.handled) {
        return NextResponse.json({
          matched: true,
          jobId: aiSim.jobId,
          status: aiSim.status === "HANDOFF" ? "SENT" : aiSim.status || "SENT",
          message:
            aiSim.message || "[Paused for human handoff in Live Chat Inbox]",
        });
      }

      const fallbackRes = await enqueueAndRunAutomation({
        account,
        triggerType: "DEFAULT_FALLBACK",
        eventKey: `sim:${simId}:def`,
        recipientId: `sim_user_${simId}`,
        recipientUsername: parsed.data.username,
        text: parsed.data.text,
        skipDefaultFallback: true,
      });
      return NextResponse.json(fallbackRes);
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("Simulation error:", err);
    return NextResponse.json(
      { error: "Simulation failed" },
      { status: 500 }
    );
  }
}
