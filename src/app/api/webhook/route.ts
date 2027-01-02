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
import { verifyEmailAddress } from "@/lib/emailVerify";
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

function sanitizeRefSlug(raw: string | undefined): string {
  if (!raw) return "";
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expectedToken = (process.env.META_WEBHOOK_VERIFY_TOKEN || "")
    .trim()
    .replace(/^["']|["']$/g, "");

  if (
    mode === "subscribe" &&
    token &&
    expectedToken &&
    timingSafeStringEqual(token.trim(), expectedToken)
  ) {
    return new NextResponse(challenge || "", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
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
        referral?: {
          source?: string;
          type?: string;
          ad_id?: string;
          ref?: string;
        };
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

          const commentAuto = await enqueueAndRunAutomation({
            account,
            triggerType:
              change.field === "live_comments" ? "LIVE_COMMENT" : "COMMENT",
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
          if (!commentAuto.matched && recipientId !== account.igUserId) {
            const commentChannel =
              change.field === "live_comments"
                ? "LIVE_COMMENT"
                : "POST_COMMENT";
            await runAiAgentForDm({
              account,
              recipientId,
              recipientUsername: change.value.from.username,
              eventKey:
                change.field === "live_comments"
                  ? `live_ai:${change.value.id}`
                  : `comment_ai:${change.value.id}`,
              text: change.value.text,
              enqueueOnly,
              requiredMode: "ANY_ACTIVE",
              channel: commentChannel,
              channelContext: `Comment on ${change.field === "live_comments" ? "Instagram Live" : "post/Reel"}`,
            });
          }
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

        const rawRef = msgEvent.referral?.ref;
        const refSlug = sanitizeRefSlug(rawRef);
        const refTags = refSlug ? [`ref:${refSlug}`] : [];
        const isAdReferral = Boolean(
          msgEvent.referral?.ad_id || msgEvent.referral?.source === "ADS"
        );

        const message = msgEvent.message;
        if (message?.is_echo || !senderId) {
          continue;
        }

        // Handle standalone referral events (ig.me/m/{user}?ref=... or m.me/{page}?ref=...)
        if (!message) {
          if (!refSlug) continue;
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
            await upsertContact({
              accountId: account.id,
              igUserId: recipientId,
              addTags: refTags,
            });
          } catch (contactErr) {
            console.warn("Contact upsert warning:", contactErr);
          }

          if (await isContactBotPaused(account.id, recipientId)) {
            continue;
          }

          const refEventKey = fallbackEventKey(
            recipientId,
            igAccountId,
            `ref:${refSlug}`
          );
          await enqueueAndRunAutomation({
            account,
            triggerType: isAdReferral ? "CLICK_TO_DM_AD" : "DM",
            eventKey: `ref:${refEventKey}`,
            recipientId,
            text: refSlug,
            enqueueOnly,
            isNewContact,
            skipDefaultFallback: true,
          });
          continue;
        }

        const isStoryMention = Boolean(
          message.attachments?.some((att) => att.type === "story_mention")
        );
        if (!message.text && !isStoryMention && !refSlug) {
          continue;
        }

        const effectiveText = message.text || refSlug || "";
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
          const verifiedEmail = extracted.email
            ? (await verifyEmailAddress(extracted.email)).valid
              ? extracted.email
              : undefined
            : undefined;
          const addTags = [
            ...refTags,
            ...(verifiedEmail || extracted.phone ? ["lead-captured"] : []),
          ];
          await upsertContact({
            accountId: account.id,
            igUserId: recipientId,
            ...(verifiedEmail ? { email: verifiedEmail } : {}),
            ...(extracted.phone ? { phone: extracted.phone } : {}),
            ...(addTags.length > 0 ? { addTags } : {}),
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
          fallbackEventKey(
            String(senderId),
            igAccountId,
            effectiveText || "story_mention"
          );
        const isStoryReply = Boolean(message.reply_to?.story?.id);

        // Priority order: Ad & Keyword/Story/DM automations ALWAYS run before AI Co-Pilot
        let autoRes = isAdReferral
          ? await enqueueAndRunAutomation({
              account,
              triggerType: "CLICK_TO_DM_AD",
              eventKey: `ad:${rawMid}`,
              recipientId,
              text: effectiveText,
              enqueueOnly,
              isNewContact,
              skipDefaultFallback: true,
            })
          : { matched: false };

        if (!autoRes.matched) {
          autoRes = await enqueueAndRunAutomation({
            account,
            triggerType: isStoryMention
              ? "STORY_MENTION"
              : isStoryReply
                ? "STORY_REPLY"
                : "DM",
            eventKey: `msg:${rawMid}`,
            recipientId,
            text: effectiveText,
            enqueueOnly,
            isNewContact,
            skipDefaultFallback: true,
          });
        }

        if (!autoRes.matched && (message.text || isStoryMention)) {
          // Run BYOK AI Co-Pilot across DM, Story Reply, and Story Mention when enabled
          const aiChannel = isStoryMention
            ? "STORY_MENTION"
            : isStoryReply
              ? "STORY_REPLY"
              : "DM";
          const aiEventSuffix = isStoryMention
            ? `story_mention:${rawMid}`
            : isStoryReply
              ? `story_reply:${rawMid}`
              : rawMid;
          const aiFallback = await runAiAgentForDm({
            account,
            recipientId,
            eventKey: aiEventSuffix,
            text:
              message.text ||
              "Hey! I just mentioned you in my Instagram Story!",
            enqueueOnly,
            requiredMode: "ANY_ACTIVE",
            channel: aiChannel,
          });
          if (aiFallback.handled) {
            continue;
          }

          if (!message.text) {
            continue;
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
