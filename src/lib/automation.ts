import crypto from "crypto";
import { prisma } from "./prisma";
import { decryptToken } from "./crypto";
import {
  checkInstagramUserFollows,
  replyToInstagramComment,
  sendInstagramDm,
  sendInstagramPostbackButton,
} from "./instagram";
import type { AutomationRule, DmJob, InstagramAccount } from "@prisma/client";

export const HOURLY_DM_LIMIT = 750;
export const FOLLOW_CHECK_PREFIX = "FOLLOW_CHECK:";
export const DEFAULT_FOLLOW_PROMPT =
  "Hey {username}! Please follow our page first so I can send you the link, then tap the button below.";
export const DEFAULT_FOLLOW_BUTTON = "Yes, I followed!";
export const DEFAULT_NOT_FOLLOWING =
  "It looks like you haven't followed yet! Tap Follow on our profile, then press the button below to verify.";

export function interpolateMessage(
  text: string,
  username?: string | null
): string {
  const display = username ? `@${username.replace(/^@/, "")}` : "there";
  return text.replace(/\{username\}/gi, display);
}

export function pickPublicReply(multiline?: string | null): string | null {
  if (!multiline) return null;
  const variants = multiline
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (variants.length === 0) return null;
  return variants[Math.floor(Math.random() * variants.length)];
}

export function makeShortCode(): string {
  return crypto.randomBytes(4).toString("base64url").slice(0, 6);
}

export function matchesKeywords(
  text: string,
  keywordsCsv: string,
  matchMode: string
): boolean {
  if (matchMode === "ANY") {
    return true;
  }

  const normalizedText = text.trim().toLowerCase();
  if (!normalizedText) return false;

  const keywords = keywordsCsv
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  if (keywords.length === 0) return true;

  if (matchMode === "EXACT") {
    return keywords.some((kw) => normalizedText === kw);
  }

  return keywords.some((kw) => normalizedText.includes(kw));
}

export async function findMatchingRule(params: {
  accountId: string;
  triggerType: "COMMENT" | "DM" | "STORY_REPLY";
  mediaId?: string;
  text: string;
}): Promise<AutomationRule | null> {
  const rules = await prisma.automationRule.findMany({
    where: {
      accountId: params.accountId,
      triggerType: params.triggerType,
      isActive: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const sorted = [...rules].sort((a, b) => {
    if (a.mediaId !== "ALL" && b.mediaId === "ALL") return -1;
    if (a.mediaId === "ALL" && b.mediaId !== "ALL") return 1;
    return 0;
  });

  for (const rule of sorted) {
    if (
      params.triggerType === "COMMENT" &&
      rule.mediaId !== "ALL" &&
      params.mediaId &&
      rule.mediaId !== params.mediaId
    ) {
      continue;
    }

    if (matchesKeywords(params.text, rule.keywords, rule.matchMode)) {
      return rule;
    }
  }

  return null;
}

export async function resolveTrackedUrls(rule: AutomationRule): Promise<{
  buttonUrl: string | null;
  button2Url: string | null;
}> {
  if (!rule.trackLinks) {
    return {
      buttonUrl: rule.buttonUrl || null,
      button2Url: rule.button2Url || null,
    };
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  const links = await prisma.trackedLink.findMany({
    where: { ruleId: rule.id },
  });

  const mapUrl = (raw: string | null): string | null => {
    if (!raw) return null;
    const match = links.find((l) => l.targetUrl === raw);
    return match ? `${appUrl}/r/${match.code}` : raw;
  };

  return {
    buttonUrl: mapUrl(rule.buttonUrl),
    button2Url: mapUrl(rule.button2Url),
  };
}

export async function executeDmJob(
  job: DmJob & { account: InstagramAccount }
): Promise<{ ok: boolean; error?: string }> {
  if (job.eventKey.startsWith("sim:")) {
    await prisma.dmJob.update({
      where: { id: job.id },
      data: {
        status: "SENT",
        attempts: job.attempts + 1,
        sentAt: new Date(),
        errorMessage: null,
      },
    });
    return { ok: true };
  }

  try {
    const accessToken = decryptToken(job.account.accessTokenEnc);

    await sendInstagramDm({
      accessToken,
      recipientId: job.recipientId,
      commentId: job.commentId || undefined,
      message: job.dmMessage,
      buttonTitle: job.buttonTitle,
      buttonUrl: job.buttonUrl,
      button2Title: job.button2Title,
      button2Url: job.button2Url,
    });

    if (job.commentId && job.publicReplyText) {
      try {
        await replyToInstagramComment({
          accessToken,
          commentId: job.commentId,
          message: job.publicReplyText,
        });
      } catch (replyErr) {
        console.warn("Public reply warning:", replyErr);
      }
    }

    await prisma.dmJob.update({
      where: { id: job.id },
      data: {
        status: "SENT",
        attempts: job.attempts + 1,
        sentAt: new Date(),
        errorMessage: null,
      },
    });

    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const nextAttempts = job.attempts + 1;
    await prisma.dmJob.update({
      where: { id: job.id },
      data: {
        status: nextAttempts >= 3 ? "FAILED" : "PENDING",
        attempts: nextAttempts,
        errorMessage: msg.slice(0, 1000),
      },
    });
    return { ok: false, error: msg };
  }
}

export async function enqueueAndRunAutomation(params: {
  account: InstagramAccount;
  triggerType: "COMMENT" | "DM" | "STORY_REPLY";
  eventKey: string;
  recipientId: string;
  recipientUsername?: string;
  commentId?: string;
  mediaId?: string;
  text: string;
}): Promise<{
  matched: boolean;
  jobId?: string;
  ruleId?: string;
  status?: string;
  promptMessage?: string;
  buttonLabel?: string;
  message?: string;
  buttonTitle?: string | null;
  buttonUrl?: string | null;
  button2Title?: string | null;
  button2Url?: string | null;
  error?: string;
}> {
  if (params.recipientId === params.account.igUserId) {
    return { matched: false };
  }

  const existing = await prisma.dmJob.findUnique({
    where: { eventKey: params.eventKey },
  });
  if (existing) {
    return {
      matched: true,
      jobId: existing.id,
      ruleId: existing.ruleId || undefined,
      status: existing.status,
    };
  }

  const rule = await findMatchingRule({
    accountId: params.account.id,
    triggerType: params.triggerType,
    mediaId: params.mediaId,
    text: params.text,
  });

  if (!rule) {
    return { matched: false };
  }

  await prisma.automationRule.update({
    where: { id: rule.id },
    data: { triggerCount: { increment: 1 } },
  });

  const isSimulated = params.eventKey.startsWith("sim:");
  const pickedPublicReply = rule.publicReplyEnabled
    ? pickPublicReply(rule.publicReplyText)
    : null;
  const publicReplyText = pickedPublicReply
    ? interpolateMessage(pickedPublicReply, params.recipientUsername)
    : null;

  if (rule.requireFollow) {
    let alreadyFollowing = false;

    if (!isSimulated && params.triggerType !== "COMMENT") {
      try {
        const token = decryptToken(params.account.accessTokenEnc);
        const status = await checkInstagramUserFollows({
          accessToken: token,
          userId: params.recipientId,
        });
        alreadyFollowing = status === true;
      } catch {
        alreadyFollowing = false;
      }
    }

    if (!alreadyFollowing) {
      const promptMessage = interpolateMessage(
        rule.followPromptMessage?.trim() || DEFAULT_FOLLOW_PROMPT,
        params.recipientUsername
      );
      const buttonLabel = rule.followButtonLabel?.trim() || DEFAULT_FOLLOW_BUTTON;

      const job = await prisma.dmJob.create({
        data: {
          accountId: params.account.id,
          ruleId: rule.id,
          eventKey: params.eventKey,
          triggerType: params.triggerType,
          recipientId: params.recipientId,
          recipientUsername: params.recipientUsername,
          commentId: params.commentId,
          triggerText: params.text,
          dmMessage: promptMessage,
          buttonTitle: buttonLabel,
          publicReplyText,
          status: "AWAITING_FOLLOW",
          attempts: 1,
        },
      });

      if (!isSimulated) {
        try {
          const accessToken = decryptToken(params.account.accessTokenEnc);
          await sendInstagramPostbackButton({
            accessToken,
            recipientId: params.recipientId,
            commentId: params.commentId,
            message: promptMessage,
            buttonTitle: buttonLabel,
            payload: `${FOLLOW_CHECK_PREFIX}${rule.id}`,
          });

          if (params.commentId && publicReplyText) {
            try {
              await replyToInstagramComment({
                accessToken,
                commentId: params.commentId,
                message: publicReplyText,
              });
            } catch (replyErr) {
              console.warn("Public reply warning:", replyErr);
            }
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          await prisma.dmJob.update({
            where: { id: job.id },
            data: { status: "FAILED", errorMessage: msg.slice(0, 1000) },
          });
          return {
            matched: true,
            jobId: job.id,
            ruleId: rule.id,
            status: "FAILED",
            error: msg,
          };
        }
      }

      return {
        matched: true,
        jobId: job.id,
        ruleId: rule.id,
        status: "AWAITING_FOLLOW",
        promptMessage,
        buttonLabel,
      };
    }
  }

  const personalizedDm = interpolateMessage(
    rule.dmMessage,
    params.recipientUsername
  );
  const tracked = await resolveTrackedUrls(rule);

  const job = await prisma.dmJob.create({
    data: {
      accountId: params.account.id,
      ruleId: rule.id,
      eventKey: params.eventKey,
      triggerType: params.triggerType,
      recipientId: params.recipientId,
      recipientUsername: params.recipientUsername,
      commentId: params.commentId,
      triggerText: params.text,
      dmMessage: personalizedDm,
      buttonTitle: rule.buttonTitle,
      buttonUrl: tracked.buttonUrl,
      button2Title: rule.button2Title,
      button2Url: tracked.button2Url,
      publicReplyText,
      status: "PENDING",
    },
    include: { account: true },
  });

  // Keep sends within Meta's 750 private replies/hour cap by queuing overflow for Cron.
  if (!isSimulated) {
    const sentLastHour = await prisma.dmJob.count({
      where: {
        accountId: params.account.id,
        status: "SENT",
        sentAt: { gte: new Date(Date.now() - 3600_000) },
      },
    });
    if (sentLastHour >= HOURLY_DM_LIMIT) {
      return {
        matched: true,
        jobId: job.id,
        ruleId: rule.id,
        status: "PENDING",
      };
    }
  }

  const result = await executeDmJob(job);
  return {
    matched: true,
    jobId: job.id,
    ruleId: rule.id,
    status: result.ok ? "SENT" : "PENDING",
    message: personalizedDm,
    buttonTitle: rule.buttonTitle,
    buttonUrl: tracked.buttonUrl,
    button2Title: rule.button2Title,
    button2Url: tracked.button2Url,
    error: result.error,
  };
}

export async function handleFollowCheckPostback(params: {
  account: InstagramAccount;
  ruleId: string;
  senderId: string;
  eventKey: string;
}): Promise<{
  matched: boolean;
  status?: string;
  isFollowing?: boolean;
  message?: string;
  buttonLabel?: string;
  buttonTitle?: string | null;
  buttonUrl?: string | null;
  button2Title?: string | null;
  button2Url?: string | null;
  error?: string;
}> {
  const existing = await prisma.dmJob.findUnique({
    where: { eventKey: params.eventKey },
  });
  if (existing) {
    return { matched: true, status: existing.status };
  }

  const rule = await prisma.automationRule.findFirst({
    where: { id: params.ruleId, accountId: params.account.id, isActive: true },
  });
  if (!rule) {
    return { matched: false };
  }

  const accessToken = decryptToken(params.account.accessTokenEnc);
  const followStatus = await checkInstagramUserFollows({
    accessToken,
    userId: params.senderId,
  });

  const buttonLabel = rule.followButtonLabel?.trim() || DEFAULT_FOLLOW_BUTTON;

  if (followStatus === false) {
    const reminder = interpolateMessage(
      rule.notFollowingMessage?.trim() || DEFAULT_NOT_FOLLOWING,
      null
    );
    await sendInstagramPostbackButton({
      accessToken,
      recipientId: params.senderId,
      message: reminder,
      buttonTitle: buttonLabel,
      payload: `${FOLLOW_CHECK_PREFIX}${rule.id}`,
    });

    await prisma.dmJob.create({
      data: {
        accountId: params.account.id,
        ruleId: rule.id,
        eventKey: params.eventKey,
        triggerType: "FOLLOW_CHECK",
        recipientId: params.senderId,
        triggerText: buttonLabel,
        dmMessage: reminder,
        buttonTitle: buttonLabel,
        status: "AWAITING_FOLLOW",
        attempts: 1,
      },
    });

    return {
      matched: true,
      status: "AWAITING_FOLLOW",
      isFollowing: false,
      message: reminder,
      buttonLabel,
    };
  }

  const dmText = interpolateMessage(rule.dmMessage, null);
  const tracked = await resolveTrackedUrls(rule);

  await sendInstagramDm({
    accessToken,
    recipientId: params.senderId,
    message: dmText,
    buttonTitle: rule.buttonTitle,
    buttonUrl: tracked.buttonUrl,
    button2Title: rule.button2Title,
    button2Url: tracked.button2Url,
  });

  await prisma.dmJob.create({
    data: {
      accountId: params.account.id,
      ruleId: rule.id,
      eventKey: params.eventKey,
      triggerType: "FOLLOW_CHECK",
      recipientId: params.senderId,
      triggerText: buttonLabel,
      dmMessage: dmText,
      buttonTitle: rule.buttonTitle,
      buttonUrl: tracked.buttonUrl,
      button2Title: rule.button2Title,
      button2Url: tracked.button2Url,
      status: "SENT",
      attempts: 1,
      sentAt: new Date(),
    },
  });

  return {
    matched: true,
    status: "SENT",
    isFollowing: true,
    message: dmText,
    buttonTitle: rule.buttonTitle,
    buttonUrl: tracked.buttonUrl,
    button2Title: rule.button2Title,
    button2Url: tracked.button2Url,
  };
}
