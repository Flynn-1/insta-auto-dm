import { prisma } from "./prisma";
import { decryptToken } from "./crypto";
import { replyToInstagramComment, sendInstagramDm } from "./instagram";
import type { AutomationRule, DmJob, InstagramAccount } from "@prisma/client";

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

  // Default: CONTAINS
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

  // Prefer specific mediaId match over "ALL"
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

export async function executeDmJob(
  job: DmJob & { account: InstagramAccount }
): Promise<{ ok: boolean; error?: string }> {
  // Simulated jobs (when using the built-in test simulator) succeed without calling Meta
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
    });

    if (job.commentId && job.publicReplyText) {
      try {
        await replyToInstagramComment({
          accessToken,
          commentId: job.commentId,
          message: job.publicReplyText,
        });
      } catch (replyErr) {
        // Don't fail the whole job if DM succeeded but public reply failed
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
}): Promise<{ matched: boolean; jobId?: string; status?: string; error?: string }> {
  // Prevent self-trigger loops
  if (params.recipientId === params.account.igUserId) {
    return { matched: false };
  }

  // Deduplication check
  const existing = await prisma.dmJob.findUnique({
    where: { eventKey: params.eventKey },
  });
  if (existing) {
    return { matched: true, jobId: existing.id, status: existing.status };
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
      dmMessage: rule.dmMessage,
      buttonTitle: rule.buttonTitle,
      buttonUrl: rule.buttonUrl,
      publicReplyText: rule.publicReplyEnabled ? rule.publicReplyText : null,
      status: "PENDING",
    },
    include: { account: true },
  });

  await prisma.automationRule.update({
    where: { id: rule.id },
    data: { triggerCount: { increment: 1 } },
  });

  const result = await executeDmJob(job);
  return {
    matched: true,
    jobId: job.id,
    status: result.ok ? "SENT" : "PENDING",
    error: result.error,
  };
}
