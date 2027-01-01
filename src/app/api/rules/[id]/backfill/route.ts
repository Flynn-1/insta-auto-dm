import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decryptToken } from "@/lib/crypto";
import {
  interpolateMessage,
  matchesKeywords,
  pickDmVariant,
  pickPublicReply,
  resolveTrackedUrls,
} from "@/lib/automation";
import { extractRuleAdvancedSettings } from "@/lib/ruleSettings";
import {
  fetchInstagramMediaComments,
  type SocialCommentItem,
} from "@/lib/instagram";
import { fetchFacebookMediaComments } from "@/lib/facebook";
import { demoListRules, isDemoUser } from "@/lib/demoStore";

export const dynamic = "force-dynamic";

const MAX_BACKFILL_PER_RUN = 100;
const DEFAULT_PACING_PER_MINUTE = 10;

function isSpecificMediaId(mediaId: string | null | undefined): mediaId is string {
  const clean = (mediaId || "").trim();
  return Boolean(clean && clean !== "ALL" && clean !== "NEXT_POST");
}

function isExcludedByKeywords(text: string, excludeKeywords: string): boolean {
  if (!excludeKeywords.trim()) return false;
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  return excludeKeywords
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean)
    .some((kw) => lower.includes(kw));
}

async function loadBackfillCandidates(ruleId: string, userId: string) {
  const rule = await prisma.automationRule.findFirst({
    where: { id: ruleId, account: { userId } },
    include: {
      steps: {
        where: { stepType: "RULE_SETTINGS" },
        select: { stepType: true, configJson: true },
      },
    },
  });

  if (!rule) {
    return { ok: false as const, status: 404, error: "Automation rule not found." };
  }
  if (rule.triggerType !== "COMMENT") {
    return {
      ok: false as const,
      status: 400,
      error: "Comment backfill is only supported for COMMENT automations.",
    };
  }
  if (!isSpecificMediaId(rule.mediaId)) {
    return {
      ok: false as const,
      status: 400,
      error:
        "Select a specific Post or Reel on this rule before running backfill (ALL / NEXT_POST are not supported).",
    };
  }

  // Fetch full account row because requireOwnedAccount only selects partial fields
  const account = await prisma.instagramAccount.findUnique({
    where: { id: rule.accountId },
    select: {
      id: true,
      userId: true,
      igUserId: true,
      username: true,
      platform: true,
      accessTokenEnc: true,
      isActive: true,
    },
  });
  if (!account || account.userId !== userId) {
    return { ok: false as const, status: 404, error: "Connected account not found." };
  }

  let accessToken: string;
  try {
    accessToken = decryptToken(account.accessTokenEnc);
  } catch {
    return {
      ok: false as const,
      status: 500,
      error: "Could not decrypt account access token. Please reconnect the account.",
    };
  }

  let comments: SocialCommentItem[];
  try {
    comments =
      account.platform === "FACEBOOK"
        ? await fetchFacebookMediaComments({
            accessToken,
            mediaId: rule.mediaId,
            limit: MAX_BACKFILL_PER_RUN,
          })
        : await fetchInstagramMediaComments({
            accessToken,
            mediaId: rule.mediaId,
            limit: MAX_BACKFILL_PER_RUN,
          });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch comments from Meta.";
    return { ok: false as const, status: 502, error: message };
  }

  const adv = extractRuleAdvancedSettings(rule.steps);
  const matching = comments.filter((c) => {
    if (!c.id || !c.text.trim() || !c.fromId) return false;
    if (c.fromId === account.igUserId) return false;
    if (isExcludedByKeywords(c.text, adv.excludeKeywords)) return false;
    return matchesKeywords(c.text, rule.keywords, rule.matchMode);
  });

  const candidateKeys = matching.flatMap((c) => [
    `comment:${c.id}`,
    `fb_comment:${c.id}`,
  ]);

  const existingJobs =
    candidateKeys.length > 0
      ? await prisma.dmJob.findMany({
          where: { eventKey: { in: candidateKeys } },
          select: { eventKey: true },
        })
      : [];
  const existingKeySet = new Set(existingJobs.map((j) => j.eventKey));

  const eligible = matching.filter(
    (c) =>
      !existingKeySet.has(`comment:${c.id}`) &&
      !existingKeySet.has(`fb_comment:${c.id}`)
  );

  const totalScanned = comments.length;
  const skippedCount = totalScanned - eligible.length;

  return {
    ok: true as const,
    rule,
    account,
    adv,
    totalScanned,
    eligible,
    skippedCount,
  };
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  if (isDemoUser(user)) {
    const rule = demoListRules().find((r) => r.id === id);
    if (!rule) {
      return NextResponse.json({ error: "Automation rule not found." }, { status: 404 });
    }
    if (rule.triggerType !== "COMMENT") {
      return NextResponse.json(
        { error: "Comment backfill is only supported for COMMENT automations." },
        { status: 400 }
      );
    }
    if (!isSpecificMediaId(rule.mediaId)) {
      return NextResponse.json(
        {
          error:
            "Select a specific Post or Reel on this rule before running backfill (ALL / NEXT_POST are not supported).",
        },
        { status: 400 }
      );
    }
    return NextResponse.json({
      totalScanned: 8,
      eligibleCount: 5,
      skippedCount: 3,
      demo: true,
    });
  }

  const result = await loadBackfillCandidates(id, user.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    totalScanned: result.totalScanned,
    eligibleCount: Math.min(result.eligible.length, MAX_BACKFILL_PER_RUN),
    skippedCount: result.skippedCount,
  });
}

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  if (isDemoUser(user)) {
    const rule = demoListRules().find((r) => r.id === id);
    if (!rule) {
      return NextResponse.json({ error: "Automation rule not found." }, { status: 404 });
    }
    if (rule.triggerType !== "COMMENT") {
      return NextResponse.json(
        { error: "Comment backfill is only supported for COMMENT automations." },
        { status: 400 }
      );
    }
    if (!isSpecificMediaId(rule.mediaId)) {
      return NextResponse.json(
        {
          error:
            "Select a specific Post or Reel on this rule before running backfill (ALL / NEXT_POST are not supported).",
        },
        { status: 400 }
      );
    }
    return NextResponse.json({
      totalScanned: 8,
      queuedCount: 5,
      skippedCount: 3,
      pacingPerMinute: DEFAULT_PACING_PER_MINUTE,
      demo: true,
    });
  }

  const result = await loadBackfillCandidates(id, user.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const { rule, account, adv, totalScanned, eligible, skippedCount } = result;
  const toQueue = eligible.slice(0, MAX_BACKFILL_PER_RUN);
  const pacingPerMinute =
    adv.maxDmsPerMinute > 0 ? adv.maxDmsPerMinute : DEFAULT_PACING_PER_MINUTE;
  const intervalMs = Math.max(1000, Math.ceil(60_000 / pacingPerMinute));
  const baseTimeMs = Date.now();

  let queuedCount = 0;
  let duplicateSkipped = 0;

  for (let i = 0; i < toQueue.length; i += 1) {
    const comment = toQueue[i];
    const tracked = await resolveTrackedUrls(rule, comment.fromId);
    const dmMessage = interpolateMessage(
      pickDmVariant(rule.dmMessage),
      comment.username || null
    );
    const pickedPublicReply = rule.publicReplyEnabled
      ? pickPublicReply(rule.publicReplyText)
      : null;
    const publicReplyText = pickedPublicReply
      ? interpolateMessage(pickedPublicReply, comment.username || null)
      : null;
    const eventKey =
      account.platform === "FACEBOOK"
        ? `fb_comment:${comment.id}`
        : `comment:${comment.id}`;

    try {
      await prisma.dmJob.create({
        data: {
          accountId: account.id,
          ruleId: rule.id,
          eventKey,
          triggerType: "COMMENT",
          recipientId: comment.fromId,
          recipientUsername: comment.username || null,
          commentId: comment.id,
          triggerText: comment.text,
          dmMessage,
          buttonTitle: rule.buttonTitle || null,
          buttonUrl: tracked.buttonUrl,
          button2Title: rule.button2Title || null,
          button2Url: tracked.button2Url,
          carouselJson: rule.carouselJson || null,
          publicReplyText,
          status: "PENDING",
          nextRetryAt: new Date(baseTimeMs + i * intervalMs),
        },
      });
      queuedCount += 1;
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? (err as { code?: string }).code
          : undefined;
      if (code === "P2002") {
        duplicateSkipped += 1;
      } else {
        throw err;
      }
    }
  }

  return NextResponse.json({
    totalScanned,
    queuedCount,
    skippedCount: skippedCount + duplicateSkipped,
    pacingPerMinute,
  });
}
