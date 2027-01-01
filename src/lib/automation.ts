import crypto from "crypto";
import { prisma } from "./prisma";
import { decryptToken } from "./crypto";
import {
  buildSocialProfileButton,
  checkSocialUserFollows,
  getAccountPlatform,
  replyToSocialComment,
  sendSocialCarousel,
  sendSocialDm,
  sendSocialMediaAttachment,
  sendSocialPostbackButton,
} from "./social";
import {
  dispatchOutboundWebhook,
  isWithin24HourWindow,
  parseCustomFieldsJson,
  parseTagsJson,
  upsertContact,
} from "./contacts";
import { completeAiAgentJob } from "./aiAgent";
import { extractRuleAdvancedSettings, startFlowExecution } from "./flows";
import type { AutomationRule, DmJob, InstagramAccount } from "@prisma/client";

export type TriggerType =
  | "COMMENT"
  | "LIVE_COMMENT"
  | "DM"
  | "CLICK_TO_DM_AD"
  | "STORY_REPLY"
  | "STORY_MENTION"
  | "WELCOME"
  | "DEFAULT_FALLBACK";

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

export function pickDmVariant(multiline: string): string {
  const variants = multiline
    .split(/\r?\n---\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (variants.length === 0) return multiline.trim();
  return variants[Math.floor(Math.random() * variants.length)];
}

const PERMANENT_GRAPH_CODES = new Set(["10", "200", "551", "2022"]);
const TRANSIENT_GRAPH_CODES = new Set(["4", "17", "32", "613", "429"]);

export function classifyGraphError(msg: string): {
  permanent: boolean;
  code: string | null;
} {
  let code: string | null = null;
  const codeMatch = msg.match(/"code"\s*:\s*(\d+)/);
  if (codeMatch) {
    code = codeMatch[1];
  } else if (/\b429\b/.test(msg)) {
    code = "429";
  }

  if (code && TRANSIENT_GRAPH_CODES.has(code)) {
    return { permanent: false, code };
  }
  if (code && PERMANENT_GRAPH_CODES.has(code)) {
    return { permanent: true, code };
  }

  const lower = msg.toLowerCase();
  if (
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("throttl")
  ) {
    return { permanent: false, code };
  }

  if (
    lower.includes("outside of allowed window") ||
    lower.includes("allowed window") ||
    lower.includes("24-hour") ||
    lower.includes("24 hour") ||
    lower.includes("messaging window") ||
    lower.includes("blocked") ||
    lower.includes("cannot message") ||
    lower.includes("not allowed to send")
  ) {
    return { permanent: true, code };
  }

  return { permanent: false, code };
}

export function makeShortCode(): string {
  return crypto.randomBytes(4).toString("base64url").slice(0, 6);
}

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      if (edits === 1) return false;
      edits += 1;
      if (a.length > b.length) i += 1;
      else if (b.length > a.length) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
  }
  if (i < a.length || j < b.length) edits += 1;
  return edits <= 1;
}

export function shouldModerateComment(
  text: string,
  opts: {
    moderationEnabled: boolean;
    moderationBlockLinks: boolean;
    moderationKeywords: string;
  }
): boolean {
  if (!opts.moderationEnabled) return false;
  const lower = text.toLowerCase();
  if (
    opts.moderationBlockLinks &&
    /(https?:\/\/|www\.|\.(com|net|org|io|co|xyz|me)\b)/i.test(text)
  ) {
    return true;
  }
  const blocked = opts.moderationKeywords
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  return blocked.some((term) => lower.includes(term));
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

  if (matchMode === "FUZZY") {
    const tokens = normalizedText
      .split(/[^a-z0-9]+/i)
      .map((t) => t.trim())
      .filter(Boolean);
    return keywords.some(
      (kw) =>
        normalizedText.includes(kw) ||
        (kw.length >= 3 &&
          tokens.some((tok) => tok.length >= 3 && editDistanceAtMostOne(tok, kw)))
    );
  }

  return keywords.some((kw) => normalizedText.includes(kw));
}

export async function findMatchingRule(params: {
  accountId: string;
  triggerType: TriggerType;
  mediaId?: string;
  text: string;
  isNewContact?: boolean;
  skipDefaultFallback?: boolean;
}): Promise<AutomationRule | null> {
  const matchRulesForType = async (
    type: TriggerType
  ): Promise<AutomationRule | null> => {
    const rules = await prisma.automationRule.findMany({
      where: {
        accountId: params.accountId,
        triggerType: type,
        isActive: true,
      },
      include: {
        steps: {
          where: { stepType: "RULE_SETTINGS" },
          select: { stepType: true, configJson: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const sorted = [...rules].sort((a, b) => {
      if (a.mediaId !== "ALL" && b.mediaId === "ALL") return -1;
      if (a.mediaId === "ALL" && b.mediaId !== "ALL") return 1;
      return 0;
    });

    const nowMs = Date.now();
    const lowerText = params.text.trim().toLowerCase();

    for (const rule of sorted) {
      const adv = extractRuleAdvancedSettings(rule.steps);
      if (adv.startsAt) {
        const startMs = Date.parse(adv.startsAt);
        if (!Number.isNaN(startMs) && nowMs < startMs) continue;
      }
      if (adv.endsAt) {
        const endMs = Date.parse(adv.endsAt);
        if (!Number.isNaN(endMs) && nowMs > endMs) continue;
      }
      if (adv.excludeKeywords.trim() && lowerText) {
        const excluded = adv.excludeKeywords
          .split(",")
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean);
        if (excluded.some((ex) => lowerText.includes(ex))) continue;
      }

      if (
        type === "COMMENT" &&
        rule.mediaId !== "ALL" &&
        rule.mediaId !== "NEXT_POST" &&
        params.mediaId &&
        rule.mediaId !== params.mediaId
      ) {
        continue;
      }

      if (
        (type === "WELCOME" ||
          type === "DEFAULT_FALLBACK" ||
          type === "STORY_MENTION" ||
          type === "CLICK_TO_DM_AD") &&
        !params.text.trim() &&
        !rule.keywords.trim()
      ) {
        return rule;
      }

      if (matchesKeywords(params.text, rule.keywords, rule.matchMode)) {
        return rule;
      }
    }

    return null;
  };

  const direct = await matchRulesForType(params.triggerType);
  if (direct) return direct;

  if (params.isNewContact && params.triggerType === "DM") {
    const welcome = await matchRulesForType("WELCOME");
    if (welcome) return welcome;
  }

  if (
    !params.skipDefaultFallback &&
    params.triggerType !== "WELCOME" &&
    params.triggerType !== "DEFAULT_FALLBACK"
  ) {
    return matchRulesForType("DEFAULT_FALLBACK");
  }

  return null;
}

export async function resolveTrackedUrls(
  rule: AutomationRule,
  recipientId?: string
): Promise<{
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

  const ridQuery = recipientId ? `?rid=${encodeURIComponent(recipientId)}` : "";

  const mapUrl = (raw: string | null): string | null => {
    if (!raw) return null;
    const match = links.find((l) => l.targetUrl === raw);
    return match ? `${appUrl}/r/${match.code}${ridQuery}` : raw;
  };

  return {
    buttonUrl: mapUrl(rule.buttonUrl),
    button2Url: mapUrl(rule.button2Url),
  };
}

export async function executeDmJob(
  job: DmJob & { account: InstagramAccount }
): Promise<{ ok: boolean; error?: string; status?: "SENT" | "PENDING" | "FAILED" }> {
  if (job.triggerType === "AI_AGENT") {
    const aiRes = await completeAiAgentJob(job.id, job.account, undefined, 12000);
    return {
      ok: aiRes.ok,
      error: aiRes.error,
      status: aiRes.ok ? "SENT" : aiRes.permanentFailure ? "FAILED" : "PENDING",
    };
  }

  if (job.eventKey.startsWith("sim:")) {
    await prisma.dmJob.update({
      where: { id: job.id },
      data: {
        status: "SENT",
        attempts: job.attempts + 1,
        sentAt: new Date(),
        nextRetryAt: null,
        errorCode: null,
        errorMessage: null,
      },
    });
    return { ok: true, status: "SENT" };
  }

  // Guard scheduled follow-up nudges against opt-out, bot pause, or expired 24h window.
  if (job.triggerType === "FOLLOW_UP_NUDGE") {
    const contact = await prisma.contact.findUnique({
      where: {
        accountId_igUserId: {
          accountId: job.accountId,
          igUserId: job.recipientId,
        },
      },
      select: { tagsJson: true, customFieldsJson: true, lastInteractionAt: true },
    });
    const tags = contact ? parseTagsJson(contact.tagsJson) : [];
    const fields = contact ? parseCustomFieldsJson(contact.customFieldsJson) : {};
    const pausedUntil =
      typeof fields._botPausedUntil === "string" ? new Date(fields._botPausedUntil).getTime() : 0;
    const isPaused = Boolean(pausedUntil && pausedUntil > Date.now());
    const outsideWindow = !contact || !isWithin24HourWindow(contact.lastInteractionAt);

    if (tags.includes("opted-out") || isPaused || outsideWindow) {
      const errorMessage = "Skipped: opted-out, paused, or outside 24h window";
      await prisma.dmJob.update({
        where: { id: job.id },
        data: {
          status: "FAILED",
          attempts: job.attempts + 1,
          nextRetryAt: null,
          errorMessage,
        },
      });
      return { ok: false, error: errorMessage, status: "FAILED" };
    }
  }

  try {
    const accessToken = decryptToken(job.account.accessTokenEnc);

    let sentCarousel = false;
    if (job.carouselJson) {
      try {
        const cards = JSON.parse(job.carouselJson) as Array<{
          title?: string;
          subtitle?: string;
          imageUrl?: string;
          buttonTitle?: string;
          buttonUrl?: string;
        }>;
        const validCards = cards.filter((c) => c.title?.trim());
        if (validCards.length > 0 && !job.commentId) {
          await sendSocialCarousel(job.account, {
            accessToken,
            recipientId: job.recipientId,
            elements: validCards.slice(0, 3).map((c) => ({
              title: c.title!.trim(),
              subtitle: c.subtitle?.trim() || undefined,
              imageUrl: c.imageUrl?.trim() || undefined,
              buttons:
                c.buttonTitle?.trim() && c.buttonUrl?.trim()
                  ? [{ title: c.buttonTitle.trim(), url: c.buttonUrl.trim() }]
                  : undefined,
            })),
          });
          sentCarousel = true;
        }
      } catch (carouselErr) {
        console.warn("Carousel parse/send fallback:", carouselErr);
      }
    }

    if (!sentCarousel) {
      await sendSocialDm(job.account, {
        accessToken,
        recipientId: job.recipientId,
        commentId: job.commentId || undefined,
        message: job.dmMessage,
        buttonTitle: job.buttonTitle,
        buttonUrl: job.buttonUrl,
        button2Title: job.button2Title,
        button2Url: job.button2Url,
      });
    }

    if (job.commentId && job.publicReplyText) {
      try {
        await replyToSocialComment(job.account, {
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
        nextRetryAt: null,
        errorCode: null,
        errorMessage: null,
      },
    });

    // Run post-send hooks here so direct sends, fast-ack, and cron retries share one pipeline.
    if (job.triggerType !== "FOLLOW_UP_NUDGE" && job.ruleId) {
      const rule = await prisma.automationRule.findUnique({
        where: { id: job.ruleId },
      });
      if (rule) {
        if (rule.followUpEnabled && rule.followUpMessage?.trim()) {
          const delayHrs = Math.min(23, Math.max(1, rule.followUpDelayHours || 23));
          const nudgeText = interpolateMessage(
            rule.followUpMessage.trim(),
            job.recipientUsername
          );
          await prisma.dmJob
            .create({
              data: {
                accountId: job.accountId,
                ruleId: rule.id,
                eventKey: `followup:${job.id}`,
                triggerType: "FOLLOW_UP_NUDGE",
                recipientId: job.recipientId,
                recipientUsername: job.recipientUsername,
                triggerText: `${delayHrs}h follow-up`,
                dmMessage: nudgeText,
                buttonTitle: job.buttonTitle,
                buttonUrl: job.buttonUrl,
                status: "PENDING",
                attempts: 0,
                nextRetryAt: new Date(Date.now() + delayHrs * 3600_000),
              },
            })
            .catch((err) => console.warn("Follow-up schedule warning:", err));
        }

        try {
          await startFlowExecution({
            account: job.account,
            rule,
            recipientId: job.recipientId,
            recipientUsername: job.recipientUsername,
          });
        } catch (flowErr) {
          console.warn("Flow execution start warning:", flowErr);
        }

        if (rule.outboundWebhookUrl) {
          try {
            await dispatchOutboundWebhook({
              url: rule.outboundWebhookUrl,
              secret: rule.outboundWebhookSecret,
              payload: {
                event: "rule.triggered",
                ruleId: rule.id,
                ruleName: rule.name,
                triggerType: job.triggerType,
                recipientId: job.recipientId,
                recipientUsername: job.recipientUsername || null,
                text: job.triggerText || "",
                status: "SENT",
              },
            });
          } catch (hookErr) {
            console.warn("Outbound webhook warning:", hookErr);
          }
        }
      }
    }

    return { ok: true, status: "SENT" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const { permanent, code } = classifyGraphError(msg);
    const nextAttempts = job.attempts + 1;
    const isFailed = permanent || nextAttempts >= 3;
    const nextStatus = isFailed ? "FAILED" : "PENDING";
    await prisma.dmJob.update({
      where: { id: job.id },
      data: {
        status: nextStatus,
        attempts: nextAttempts,
        errorCode: code,
        errorMessage: msg.slice(0, 1000),
        nextRetryAt: isFailed
          ? null
          : new Date(Date.now() + Math.pow(2, nextAttempts) * 60_000),
      },
    });
    return { ok: false, error: msg, status: nextStatus };
  }
}

export async function enqueueAndRunAutomation(params: {
  account: InstagramAccount;
  triggerType: TriggerType;
  eventKey: string;
  recipientId: string;
  recipientUsername?: string;
  commentId?: string;
  mediaId?: string;
  text: string;
  enqueueOnly?: boolean;
  isNewContact?: boolean;
  skipDefaultFallback?: boolean;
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

  const isSimulated = params.eventKey.startsWith("sim:");
  if (!isSimulated) {
    try {
      await upsertContact({
        accountId: params.account.id,
        igUserId: params.recipientId,
        username: params.recipientUsername,
      });
    } catch (contactErr) {
      console.warn("Contact upsert warning:", contactErr);
    }
  }

  const rule = await findMatchingRule({
    accountId: params.account.id,
    triggerType: params.triggerType,
    mediaId: params.mediaId,
    text: params.text,
    isNewContact: params.isNewContact,
    skipDefaultFallback: params.skipDefaultFallback,
  });

  if (!rule) {
    return { matched: false };
  }

  if (rule.cooldownHours > 0) {
    const since = new Date(Date.now() - rule.cooldownHours * 3600_000);
    const recentJob = await prisma.dmJob.findFirst({
      where: {
        accountId: params.account.id,
        ruleId: rule.id,
        recipientId: params.recipientId,
        status: { in: ["SENT", "AWAITING_FOLLOW"] },
        createdAt: { gte: since },
      },
      select: { id: true },
    });
    if (recentJob) {
      return { matched: false };
    }
  }

  await prisma.automationRule.update({
    where: { id: rule.id },
    data: {
      triggerCount: { increment: 1 },
      ...(rule.mediaId === "NEXT_POST" && params.mediaId && !isSimulated
        ? { mediaId: params.mediaId }
        : {}),
    },
  });

  const ruleSettingsRows = await prisma.automationStep.findMany({
    where: { ruleId: rule.id, stepType: "RULE_SETTINGS" },
    select: { stepType: true, configJson: true },
  });
  const advSettings = extractRuleAdvancedSettings(ruleSettingsRows);
  if (advSettings.autoTags.length > 0 && !isSimulated) {
    try {
      await upsertContact({
        accountId: params.account.id,
        igUserId: params.recipientId,
        username: params.recipientUsername,
        addTags: advSettings.autoTags,
      });
    } catch (tagErr) {
      console.warn("Auto-tag upsert warning:", tagErr);
    }
  }

  const pickedPublicReply = rule.publicReplyEnabled
    ? pickPublicReply(rule.publicReplyText)
    : null;
  const publicReplyText = pickedPublicReply
    ? interpolateMessage(pickedPublicReply, params.recipientUsername)
    : null;

  if (rule.requireFollow && getAccountPlatform(params.account) !== "FACEBOOK") {
    let alreadyFollowing = false;

    if (!isSimulated && params.triggerType !== "COMMENT") {
      try {
        const token = decryptToken(params.account.accessTokenEnc);
        const status = await checkSocialUserFollows(params.account, {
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
          await sendSocialPostbackButton(params.account, {
            accessToken,
            recipientId: params.recipientId,
            commentId: params.commentId,
            message: promptMessage,
            buttonTitle: buttonLabel,
            payload: `${FOLLOW_CHECK_PREFIX}${rule.id}`,
            profileButton: buildSocialProfileButton(params.account),
          });

          if (params.commentId && publicReplyText) {
            try {
              await replyToSocialComment(params.account, {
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
    pickDmVariant(rule.dmMessage),
    params.recipientUsername
  );
  const tracked = await resolveTrackedUrls(rule, params.recipientId);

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
      carouselJson: rule.carouselJson || null,
      publicReplyText,
      status: "PENDING",
    },
    include: { account: true },
  });

  if (params.enqueueOnly && !isSimulated) {
    return {
      matched: true,
      jobId: job.id,
      ruleId: rule.id,
      status: "PENDING",
      message: personalizedDm,
      buttonTitle: rule.buttonTitle,
      buttonUrl: tracked.buttonUrl,
      button2Title: rule.button2Title,
      button2Url: tracked.button2Url,
    };
  }

  // Keep sends within Meta's 750 private replies/hour cap and optional viral pacing cap.
  if (!isSimulated) {
    if (advSettings.maxDmsPerMinute > 0) {
      const sentLastMinute = await prisma.dmJob.count({
        where: {
          accountId: params.account.id,
          ruleId: rule.id,
          status: "SENT",
          sentAt: { gte: new Date(Date.now() - 60_000) },
        },
      });
      if (sentLastMinute >= advSettings.maxDmsPerMinute) {
        await prisma.dmJob.update({
          where: { id: job.id },
          data: { nextRetryAt: new Date(Date.now() + 60_000) },
        });
        return {
          matched: true,
          jobId: job.id,
          ruleId: rule.id,
          status: "PENDING",
        };
      }
    }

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

  if (
    result.ok &&
    !isSimulated &&
    advSettings.mediaAttachmentType !== "NONE" &&
    /^https:\/\//i.test(advSettings.mediaAttachmentUrl.trim())
  ) {
    try {
      await sendSocialMediaAttachment(params.account, {
        accessToken: decryptToken(params.account.accessTokenEnc),
        recipientId: params.recipientId,
        mediaType: advSettings.mediaAttachmentType.toLowerCase() as
          | "audio"
          | "image"
          | "video",
        url: advSettings.mediaAttachmentUrl.trim(),
      });
    } catch (mediaErr) {
      console.warn("Rule media attachment send warning:", mediaErr);
    }
  }

  return {
    matched: true,
    jobId: job.id,
    ruleId: rule.id,
    status: result.ok ? "SENT" : result.status || "PENDING",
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
  const followStatus = await checkSocialUserFollows(params.account, {
    accessToken,
    userId: params.senderId,
  });

  const buttonLabel = rule.followButtonLabel?.trim() || DEFAULT_FOLLOW_BUTTON;

  if (followStatus === false) {
    const reminder = interpolateMessage(
      rule.notFollowingMessage?.trim() || DEFAULT_NOT_FOLLOWING,
      null
    );
    await sendSocialPostbackButton(params.account, {
      accessToken,
      recipientId: params.senderId,
      message: reminder,
      buttonTitle: buttonLabel,
      payload: `${FOLLOW_CHECK_PREFIX}${rule.id}`,
      profileButton: buildSocialProfileButton(params.account),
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

  const contact = await prisma.contact.findUnique({
    where: {
      accountId_igUserId: {
        accountId: params.account.id,
        igUserId: params.senderId,
      },
    },
    select: { username: true },
  });
  const recipientUsername = contact?.username || null;

  const dmText = interpolateMessage(pickDmVariant(rule.dmMessage), recipientUsername);
  const tracked = await resolveTrackedUrls(rule, params.senderId);

  const job = await prisma.dmJob.create({
    data: {
      accountId: params.account.id,
      ruleId: rule.id,
      eventKey: params.eventKey,
      triggerType: "FOLLOW_CHECK",
      recipientId: params.senderId,
      recipientUsername,
      triggerText: buttonLabel,
      dmMessage: dmText,
      buttonTitle: rule.buttonTitle,
      buttonUrl: tracked.buttonUrl,
      button2Title: rule.button2Title,
      button2Url: tracked.button2Url,
      status: "PROCESSING",
      attempts: 1,
    },
  });

  try {
    await sendSocialDm(params.account, {
      accessToken,
      recipientId: params.senderId,
      message: dmText,
      buttonTitle: rule.buttonTitle,
      buttonUrl: tracked.buttonUrl,
      button2Title: rule.button2Title,
      button2Url: tracked.button2Url,
    });

    await prisma.dmJob.update({
      where: { id: job.id },
      data: {
        status: "SENT",
        sentAt: new Date(),
        errorCode: null,
        errorMessage: null,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const { code } = classifyGraphError(msg);
    await prisma.dmJob.update({
      where: { id: job.id },
      data: {
        status: "FAILED",
        errorCode: code,
        errorMessage: msg.slice(0, 1000),
      },
    });
    return { matched: true, status: "FAILED", isFollowing: true, error: msg };
  }

  try {
    await startFlowExecution({
      account: params.account,
      rule,
      recipientId: params.senderId,
      recipientUsername,
    });
  } catch (flowErr) {
    console.warn("Flow execution start warning:", flowErr);
  }

  if (rule.outboundWebhookUrl) {
    try {
      await dispatchOutboundWebhook({
        url: rule.outboundWebhookUrl,
        secret: rule.outboundWebhookSecret,
        payload: {
          event: "rule.triggered",
          ruleId: rule.id,
          ruleName: rule.name,
          triggerType: "FOLLOW_CHECK",
          recipientId: params.senderId,
          recipientUsername,
          text: buttonLabel,
          status: "SENT",
        },
      });
    } catch (hookErr) {
      console.warn("Outbound webhook warning:", hookErr);
    }
  }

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
