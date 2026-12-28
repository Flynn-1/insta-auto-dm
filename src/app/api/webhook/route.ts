import { NextRequest, NextResponse } from "next/server";
import { verifyMetaSignature } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import {
  enqueueAndRunAutomation,
  FOLLOW_CHECK_PREFIX,
  handleFollowCheckPostback,
} from "@/lib/automation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN;

  if (mode === "subscribe" && token && token === expectedToken) {
    return new NextResponse(challenge || "", { status: 200 });
  }

  return NextResponse.json(
    { error: "Webhook verification failed" },
    { status: 403 }
  );
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyMetaSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let body: {
    object?: string;
    entry?: Array<{
      id?: string;
      changes?: Array<{
        field?: string;
        value?: {
          id?: string;
          text?: string;
          from?: { id?: string; username?: string };
          media?: { id?: string };
        };
      }>;
      messaging?: Array<{
        sender?: { id?: string };
        recipient?: { id?: string };
        postback?: {
          mid?: string;
          title?: string;
          payload?: string;
        };
        message?: {
          mid?: string;
          text?: string;
          is_echo?: boolean;
          reply_to?: { story?: { id?: string } };
        };
      }>;
    }>;
  };

  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  await prisma.webhookLog.create({
    data: {
      eventType: body.object || "unknown",
      summary: `Received ${body.entry?.length || 0} entry item(s)`,
      payloadJson: rawBody.slice(0, 50000),
    },
  });

  if (body.object !== "instagram" || !Array.isArray(body.entry)) {
    return NextResponse.json({ received: true });
  }

  for (const entry of body.entry) {
    const igAccountId = String(entry.id || "");
    if (!igAccountId) continue;

    const account = await prisma.instagramAccount.findFirst({
      where: { igUserId: igAccountId, isActive: true },
    });
    if (!account) continue;

    // 1. Handle Comment / Live Comment Webhooks
    if (Array.isArray(entry.changes)) {
      for (const change of entry.changes) {
        if (
          (change.field === "comments" || change.field === "live_comments") &&
          change.value?.id &&
          change.value?.text &&
          change.value?.from?.id
        ) {
          await enqueueAndRunAutomation({
            account,
            triggerType: "COMMENT",
            eventKey: `comment:${change.value.id}`,
            recipientId: String(change.value.from.id),
            recipientUsername: change.value.from.username,
            commentId: String(change.value.id),
            mediaId: change.value.media?.id
              ? String(change.value.media.id)
              : undefined,
            text: change.value.text,
          });
        }
      }
    }

    // 2. Handle Follow-Gate Postbacks, Direct Messages & Story Replies
    if (Array.isArray(entry.messaging)) {
      for (const msgEvent of entry.messaging) {
        const senderId = msgEvent.sender?.id;
        const payload = msgEvent.postback?.payload;

        if (payload && senderId && payload.startsWith(FOLLOW_CHECK_PREFIX)) {
          const ruleId = payload.slice(FOLLOW_CHECK_PREFIX.length);
          if (ruleId) {
            await handleFollowCheckPostback({
              account,
              ruleId,
              senderId: String(senderId),
              eventKey: `postback:${msgEvent.postback?.mid || `${senderId}:${ruleId}:${Date.now()}`}`,
            });
          }
          continue;
        }

        const message = msgEvent.message;
        if (!message || message.is_echo || !message.text || !senderId) {
          continue;
        }

        const isStoryReply = Boolean(message.reply_to?.story?.id);
        await enqueueAndRunAutomation({
          account,
          triggerType: isStoryReply ? "STORY_REPLY" : "DM",
          eventKey: `msg:${message.mid || `${senderId}:${Date.now()}`}`,
          recipientId: String(senderId),
          text: message.text,
        });
      }
    }
  }

  return NextResponse.json({ received: true });
}
