import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { timingSafeStringEqual, verifyMetaSignature } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import {
  enqueueAndRunAutomation,
  FOLLOW_CHECK_PREFIX,
  handleFollowCheckPostback,
  shouldModerateComment,
} from "@/lib/automation";
import { decryptToken } from "@/lib/crypto";
import { hideSocialComment } from "@/lib/social";
import { extractLeadData, upsertContact } from "@/lib/contacts";
import { handleFlowReply } from "@/lib/flows";
import { checkAndHandleOptOut, runAiAgentForDm } from "@/lib/aiAgent";
import { isContactBotPaused, recordInboundInboxMessage } from "@/lib/inbox";

export const dynamic = "force-dynamic";

function fallbackEventKey(
  senderId: string,
  recipientId: string,
  detail: string
): string {
  const bucket = Math.floor(Date.now() / 60_000);
  return crypto
    .createHash("sha256")
    .update(`${senderId}:${recipientId}:${detail}:${bucket}`)
    .digest("hex")
    .slice(0, 24);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN;

  if (
    mode === "subscribe" &&
    token &&
    expectedToken &&
    timingSafeStringEqual(token, expectedToken)
  ) {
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
          item?: string;
          verb?: string;
          comment_id?: string;
          post_id?: string;
          video_id?: string;
          message?: string;
          from?: { id?: string; username?: string; name?: string };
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
          attachments?: Array<{ type?: string; payload?: { url?: string } }>;
        };
      }>;
    }>;
  };

  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const isSupportedObject =
    body.object === "instagram" || body.object === "page";

  await prisma.webhookLog.create({
    data: {
      eventType: body.object || "unknown",
      summary: `Received ${body.entry?.length || 0} entry item(s)`,
      payloadJson: rawBody.slice(0, isSupportedObject ? 50000 : 1000),
    },
  });

  if (!isSupportedObject || !Array.isArray(body.entry)) {
    return NextResponse.json({ received: true });
  }

  const totalEvents = body.entry.reduce((sum, entry) => {
    const changeCount = Array.isArray(entry.changes) ? entry.changes.length : 0;
    const msgCount = Array.isArray(entry.messaging) ? entry.messaging.length : 0;
    return sum + changeCount + msgCount;
  }, 0);
  const enqueueOnly = process.env.WEBHOOK_FAST_ACK === "true" || totalEvents > 5;

  const entryPlatform = body.object === "page" ? "FACEBOOK" : "INSTAGRAM";

  for (const entry of body.entry) {
    const igAccountId = String(entry.id || "");
    if (!igAccountId) continue;

    const account = await prisma.instagramAccount.findFirst({
      where: { igUserId: igAccountId, platform: entryPlatform, isActive: true },
    });
    if (!account) continue;

    // 1. Handle Comment / Live Comment Webhooks
    if (Array.isArray(entry.changes)) {
      for (const change of entry.changes) {
        if (
          body.object === "page" &&
          change.field === "feed" &&
          change.value?.item === "comment" &&
          change.value?.verb === "add"
        ) {
          const commentId = change.value.comment_id
            ? String(change.value.comment_id)
            : "";
          const text = change.value.message || "";
          const recipientId = change.value.from?.id
            ? String(change.value.from.id)
            : "";
          const recipientUsername = change.value.from?.name || undefined;
          const mediaId = change.value.post_id
            ? String(change.value.post_id)
            : change.value.video_id
              ? String(change.value.video_id)
              : undefined;

          if (
            !commentId ||
            !text ||
            !recipientId ||
            recipientId === account.igUserId
          ) {
            continue;
          }

          try {
            const basic = await prisma.accountBasicSettings.findUnique({
              where: { accountId: account.id },
            });
            if (basic && shouldModerateComment(text, basic)) {
              const token = decryptToken(account.accessTokenEnc);
              await hideSocialComment(account, {
                accessToken: token,
                commentId,
                hide: true,
              });
              await prisma.webhookLog.create({
                data: {
                  eventType: "COMMENT_HIDDEN",
                  summary: `Auto-hidden spam comment from ${recipientUsername || recipientId}`,
                  payloadJson: JSON.stringify({ commentId, text }),
                },
              });
              continue;
            }
          } catch (modErr) {
            console.warn("Comment moderation warning:", modErr);
          }

          try {
            await upsertContact({
              accountId: account.id,
              igUserId: recipientId,
              username: recipientUsername,
            });
          } catch (contactErr) {
            console.warn("Contact upsert warning:", contactErr);
          }

          const c = await prisma.contact.findUnique({
            where: {
              accountId_igUserId: {
                accountId: account.id,
                igUserId: recipientId,
              },
            },
          });
          if (
            c &&
            (c.tagsJson.includes("opted-out") ||
              (await isContactBotPaused(account.id, recipientId)))
          ) {
            continue;
          }

          await enqueueAndRunAutomation({
            account,
            triggerType: "COMMENT",
            eventKey: `fb_comment:${commentId}`,
            recipientId,
            recipientUsername,
            commentId,
            mediaId,
            text,
            enqueueOnly,
          });
          continue;
        }

        if (
          body.object === "instagram" &&
          (change.field === "comments" || change.field === "live_comments") &&
          change.value?.id &&
          change.value?.text &&
          change.value?.from?.id
        ) {
          const recipientId = String(change.value.from.id);

          // Auto-hide spam/link comments when comment moderation is enabled
          if (change.field === "comments" && recipientId !== account.igUserId) {
            try {
              const basic = await prisma.accountBasicSettings.findUnique({
                where: { accountId: account.id },
              });
              if (
                basic &&
                shouldModerateComment(change.value.text, basic)
              ) {
                const token = decryptToken(account.accessTokenEnc);
                await hideSocialComment(account, {
                  accessToken: token,
                  commentId: String(change.value.id),
                  hide: true,
                });
                await prisma.webhookLog.create({
                  data: {
                    eventType: "COMMENT_HIDDEN",
                    summary: `Auto-hidden spam comment from @${change.value.from.username || recipientId}`,
                    payloadJson: JSON.stringify({
                      commentId: change.value.id,
                      text: change.value.text,
                    }),
                  },
                });
                continue;
              }
            } catch (modErr) {
              console.warn("Comment moderation warning:", modErr);
            }
          }
          try {
            await upsertContact({
              accountId: account.id,
              igUserId: recipientId,
              username: change.value.from.username,
            });
          } catch (contactErr) {
            console.warn("Contact upsert warning:", contactErr);
          }

          const c = await prisma.contact.findUnique({
            where: { accountId_igUserId: { accountId: account.id, igUserId: recipientId } }
          });
          if (c && (c.tagsJson.includes("opted-out") || await isContactBotPaused(account.id, recipientId))) {
            continue;
          }

          await enqueueAndRunAutomation({
            account,
            triggerType: "COMMENT",
            eventKey: `comment:${change.value.id}`,
            recipientId,
            recipientUsername: change.value.from.username,
            commentId: String(change.value.id),
            mediaId: change.value.media?.id
              ? String(change.value.media.id)
              : undefined,
            text: change.value.text,
            enqueueOnly,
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
              eventKey: `postback:${msgEvent.postback?.mid || fallbackEventKey(String(senderId), igAccountId, payload)}`,
            });
          }
          continue;
        }

        const message = msgEvent.message;
        if (!message || message.is_echo || !senderId) {
          continue;
        }

        const isStoryMention = Boolean(
          message.attachments?.some((att) => att.type === "story_mention")
        );
        if (!message.text && !isStoryMention) {
          continue;
        }

        const recipientId = String(senderId);
        let isNewContact = false;
        try {
          const existingContact = await prisma.contact.findUnique({
            where: {
              accountId_igUserId: {
                accountId: account.id,
                igUserId: recipientId,
              },
            },
            select: { id: true },
          });
          isNewContact = !existingContact;
          const extracted = message.text && !isStoryMention
            ? extractLeadData(message.text)
            : {};
          await upsertContact({
            accountId: account.id,
            igUserId: recipientId,
            ...(extracted.email ? { email: extracted.email } : {}),
            ...(extracted.phone ? { phone: extracted.phone } : {}),
            ...(extracted.email || extracted.phone
              ? { addTags: ["lead-captured"] }
              : {}),
          });
        } catch (contactErr) {
          console.warn("Contact upsert warning:", contactErr);
        }

        // Human Takeover: if Live Chat paused bot for this user, log into Inbox without firing bot replies
        if (message.text && (await isContactBotPaused(account.id, recipientId))) {
          await recordInboundInboxMessage({
            accountId: account.id,
            recipientId,
            eventKey: message.mid || fallbackEventKey(String(senderId), igAccountId, message.text),
            text: message.text,
          });
          continue;
        }

        // Honor STOP / UNSUBSCRIBE opt-out keywords before invoking flows, rules, or BYOK AI
        if (message.text && !isStoryMention) {
          const optOut = await checkAndHandleOptOut({
            account,
            recipientId,
            text: message.text,
          });
          if (optOut.blocked) {
            await recordInboundInboxMessage({
              accountId: account.id,
              recipientId,
              eventKey: message.mid || fallbackEventKey(String(senderId), igAccountId, message.text),
              text: message.text,
            });
            continue;
          }
        }

        if (message.text && !isStoryMention) {
          const consumed = await handleFlowReply({
            account,
            recipientId,
            text: message.text,
          });
          if (consumed) {
            continue;
          }
        }

        const rawMid =
          message.mid ||
          fallbackEventKey(String(senderId), igAccountId, message.text || "story_mention");
        const isStoryReply = Boolean(message.reply_to?.story?.id);

        // If BYOK AI Agent is configured in ALL_DMS mode, let it answer direct DMs first
        if (message.text && !isStoryMention && !isStoryReply) {
          const allDmsAi = await runAiAgentForDm({
            account,
            recipientId,
            eventKey: rawMid,
            text: message.text,
            enqueueOnly,
            requiredMode: "ALL_DMS_ONLY",
          });
          if (allDmsAi.handled) {
            continue;
          }
        }

        const autoRes = await enqueueAndRunAutomation({
          account,
          triggerType: isStoryMention
            ? "STORY_MENTION"
            : isStoryReply
              ? "STORY_REPLY"
              : "DM",
          eventKey: `msg:${rawMid}`,
          recipientId,
          text: message.text || "",
          enqueueOnly,
          isNewContact,
          skipDefaultFallback: true,
        });

        if (!autoRes.matched && message.text) {
          // Run BYOK AI Agent in FALLBACK / ALL_DMS mode before falling back to static Default Reply
          if (!isStoryMention) {
            const aiFallback = await runAiAgentForDm({
              account,
              recipientId,
              eventKey: rawMid,
              text: message.text,
              enqueueOnly,
              requiredMode: "ANY_ACTIVE",
            });
            if (aiFallback.handled) {
              continue;
            }
          }

          // Static DEFAULT_FALLBACK safety net (if configured and AI is disabled / capped)
          const staticDef = await enqueueAndRunAutomation({
            account,
            triggerType: "DEFAULT_FALLBACK",
            eventKey: `def:${rawMid}`,
            recipientId,
            text: message.text,
            enqueueOnly,
            skipDefaultFallback: true,
          });

          if (!staticDef.matched) {
            await recordInboundInboxMessage({
              accountId: account.id,
              recipientId,
              eventKey: rawMid,
              text: message.text,
            });
          }
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
