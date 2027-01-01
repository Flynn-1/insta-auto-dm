import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";
import { demoQueryContacts, isWithin24HourWindow, parseTagsJson } from "@/lib/contacts";
import { httpUrlSchema, requireOwnedAccount } from "@/lib/ownership";
import { interpolateMessage } from "@/lib/automation";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const MAX_BROADCAST_RECIPIENTS = 250;
const PACING_INTERVAL_MS = 6000;

interface BroadcastSummary {
  batchId: string;
  accountId: string;
  accountUsername: string;
  accountPlatform: "INSTAGRAM" | "FACEBOOK";
  messagePreview: string;
  buttonTitle: string | null;
  buttonUrl: string | null;
  total: number;
  sent: number;
  pending: number;
  failed: number;
  scheduledAt: string | null;
  createdAt: string;
}

const globalForDemoBroadcasts = globalThis as unknown as {
  __autodmDemoBroadcasts?: BroadcastSummary[];
};

function getDemoBroadcasts(): BroadcastSummary[] {
  if (!globalForDemoBroadcasts.__autodmDemoBroadcasts) {
    const now = Date.now();
    const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();
    globalForDemoBroadcasts.__autodmDemoBroadcasts = [
      {
        batchId: "demo_bcast_1",
        accountId: "demo_acc_1",
        accountUsername: "alex.creates",
        accountPlatform: "INSTAGRAM",
        messagePreview:
          "Hey {username}! Quick reminder — the 2026 Creator Kit bonus template closes tonight.",
        buttonTitle: "Claim Bonus",
        buttonUrl: "https://cylrc.com/kit",
        total: 42,
        sent: 40,
        pending: 0,
        failed: 2,
        scheduledAt: iso(-26 * 60 * 60 * 1000),
        createdAt: iso(-26 * 60 * 60 * 1000),
      },
      {
        batchId: "demo_bcast_2",
        accountId: "demo_fb_1",
        accountUsername: "AlexStudioPage",
        accountPlatform: "FACEBOOK",
        messagePreview:
          "Hey {username}! Our new Studio Blueprint walkthrough is live on Facebook.",
        buttonTitle: "Watch Now",
        buttonUrl: "https://cylrc.com/blueprint",
        total: 18,
        sent: 12,
        pending: 6,
        failed: 0,
        scheduledAt: iso(-12 * 60 * 1000),
        createdAt: iso(-15 * 60 * 1000),
      },
    ];
  }
  return globalForDemoBroadcasts.__autodmDemoBroadcasts;
}

const createBroadcastSchema = z
  .object({
    accountId: z.string().min(1).max(128),
    tags: z.array(z.string().trim().min(1).max(40)).max(50).default([]),
    requireEmail: z.boolean().default(false),
    requirePhone: z.boolean().default(false),
    within24hOnly: z.boolean().default(true),
    message: z
      .string()
      .trim()
      .min(1, "Message is required")
      .max(1000, "Message must be 1000 characters or fewer"),
    buttonTitle: z
      .string()
      .trim()
      .max(20, "Button title must be 20 characters or fewer")
      .optional()
      .or(z.literal(""))
      .nullable(),
    buttonUrl: httpUrlSchema.optional().or(z.literal("")).nullable(),
    scheduledAt: z.string().datetime().optional().or(z.literal("")).nullable(),
  })
  .refine(
    (data) => {
      const hasTitle = Boolean(data.buttonTitle?.trim());
      const hasUrl = Boolean(data.buttonUrl?.trim());
      return hasTitle === hasUrl;
    },
    {
      message: "Provide both a button title and a valid http(s) URL, or leave both blank.",
      path: ["buttonUrl"],
    }
  );

function parseBoolParam(val: string | null, defaultValue: boolean): boolean {
  if (val === null || val === "") return defaultValue;
  const lower = val.trim().toLowerCase();
  if (lower === "true" || lower === "1") return true;
  if (lower === "false" || lower === "0") return false;
  return defaultValue;
}

function parseTagsParam(raw: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim().slice(0, 40);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function matchesBroadcastFilters(
  contact: {
    email: string | null;
    phone: string | null;
    tags: string[];
    lastInteractionAt: Date | string;
  },
  filters: {
    tagSet: Set<string>;
    requireEmail: boolean;
    requirePhone: boolean;
    within24hOnly: boolean;
  }
): boolean {
  if (filters.requireEmail && !contact.email?.trim()) return false;
  if (filters.requirePhone && !contact.phone?.trim()) return false;
  if (filters.within24hOnly && !isWithin24HourWindow(contact.lastInteractionAt)) {
    return false;
  }
  if (filters.tagSet.size > 0) {
    const hasMatch = contact.tags.some((t) => filters.tagSet.has(t.toLowerCase()));
    if (!hasMatch) return false;
  }
  return true;
}

function extractBatchId(eventKey: string): string {
  const parts = eventKey.split(":");
  if (parts.length >= 3 && parts[0] === "broadcast") {
    return parts[1];
  }
  return eventKey;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get("accountId")?.trim() || null;
  const tags = parseTagsParam(searchParams.get("tags"));
  const tagSet = new Set(tags.map((t) => t.toLowerCase()));
  const requireEmail = parseBoolParam(searchParams.get("requireEmail"), false);
  const requirePhone = parseBoolParam(searchParams.get("requirePhone"), false);
  const within24hOnly = parseBoolParam(searchParams.get("within24hOnly"), true);

  if (isDemoUser(user)) {
    const { contacts, availableTags } = demoQueryContacts({ accountId });
    const recipientCount = contacts.filter((c) =>
      matchesBroadcastFilters(c, { tagSet, requireEmail, requirePhone, within24hOnly })
    ).length;
    const recentBroadcasts = getDemoBroadcasts()
      .filter((b) => !accountId || b.accountId === accountId)
      .slice(0, 20);
    return NextResponse.json({
      recipientCount,
      availableTags,
      recentBroadcasts,
      cap: MAX_BROADCAST_RECIPIENTS,
    });
  }

  if (accountId) {
    const owned = await requireOwnedAccount(accountId, user.id);
    if (!owned) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }
  }

  try {
    const [contactsRaw, broadcastJobs] = await Promise.all([
      prisma.contact.findMany({
        where: {
          account: { userId: user.id },
          ...(accountId ? { accountId } : {}),
        },
        select: {
          email: true,
          phone: true,
          tagsJson: true,
          lastInteractionAt: true,
        },
        take: 5000,
      }),
      prisma.dmJob.findMany({
        where: {
          triggerType: "BROADCAST",
          account: { userId: user.id },
          ...(accountId ? { accountId } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 1000,
        select: {
          eventKey: true,
          accountId: true,
          dmMessage: true,
          buttonTitle: true,
          buttonUrl: true,
          status: true,
          createdAt: true,
          nextRetryAt: true,
          account: {
            select: { id: true, username: true, platform: true },
          },
        },
      }),
    ]);

    const availableTagSet = new Set<string>();
    let recipientCount = 0;

    for (const c of contactsRaw) {
      const parsedTags = parseTagsJson(c.tagsJson);
      for (const t of parsedTags) availableTagSet.add(t);
      if (
        matchesBroadcastFilters(
          {
            email: c.email,
            phone: c.phone,
            tags: parsedTags,
            lastInteractionAt: c.lastInteractionAt,
          },
          { tagSet, requireEmail, requirePhone, within24hOnly }
        )
      ) {
        recipientCount += 1;
      }
    }

    const batchMap = new Map<string, BroadcastSummary>();
    for (const job of broadcastJobs) {
      const batchId = extractBatchId(job.eventKey);
      let summary = batchMap.get(batchId);
      if (!summary) {
        const platform =
          job.account.platform === "FACEBOOK" ? "FACEBOOK" : "INSTAGRAM";
        summary = {
          batchId,
          accountId: job.accountId,
          accountUsername: job.account.username,
          accountPlatform: platform,
          messagePreview: job.dmMessage.slice(0, 140),
          buttonTitle: job.buttonTitle,
          buttonUrl: job.buttonUrl,
          total: 0,
          sent: 0,
          pending: 0,
          failed: 0,
          scheduledAt: job.nextRetryAt ? job.nextRetryAt.toISOString() : null,
          createdAt: job.createdAt.toISOString(),
        };
        batchMap.set(batchId, summary);
      }
      summary.total += 1;
      if (job.status === "SENT") summary.sent += 1;
      else if (job.status === "FAILED") summary.failed += 1;
      else summary.pending += 1;

      // Track earliest scheduled time and creation time in the batch
      if (job.nextRetryAt) {
        const jobSchedIso = job.nextRetryAt.toISOString();
        if (!summary.scheduledAt || jobSchedIso < summary.scheduledAt) {
          summary.scheduledAt = jobSchedIso;
        }
      }
      const createdIso = job.createdAt.toISOString();
      if (createdIso < summary.createdAt) {
        summary.createdAt = createdIso;
      }
    }

    const recentBroadcasts = Array.from(batchMap.values())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 20);

    return NextResponse.json({
      recipientCount,
      availableTags: Array.from(availableTagSet).sort((a, b) =>
        a.localeCompare(b)
      ),
      recentBroadcasts,
      cap: MAX_BROADCAST_RECIPIENTS,
    });
  } catch (err) {
    console.error("GET broadcasts error:", err);
    return NextResponse.json(
      { error: "Failed to load broadcast audience" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const userRl = checkRateLimit(`broadcast:user:${user.id}`, 5, 10 * 60_000);
  if (!userRl.allowed) {
    return rateLimitResponse(userRl.retryAfterSec);
  }
  const ipRl = checkRateLimit(`broadcast:ip:${ip}`, 10, 10 * 60_000);
  if (!ipRl.allowed) {
    return rateLimitResponse(ipRl.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createBroadcastSchema.safeParse(body);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    const firstError =
      flat.formErrors[0] ||
      Object.values(flat.fieldErrors).flat()[0] ||
      "Invalid broadcast payload";
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const data = parsed.data;
  const tagSet = new Set(data.tags.map((t) => t.toLowerCase()));
  const nowMs = Date.now();
  const requestedMs = data.scheduledAt ? new Date(data.scheduledAt).getTime() : NaN;
  const startMs =
    Number.isFinite(requestedMs) && requestedMs > nowMs ? requestedMs : nowMs;
  const batchId = `${nowMs.toString(36)}${crypto.randomBytes(4).toString("hex")}`;
  const cleanButtonTitle = data.buttonTitle?.trim() || null;
  const cleanButtonUrl = data.buttonUrl?.trim() || null;

  if (isDemoUser(user)) {
    const { contacts } = demoQueryContacts({ accountId: data.accountId });
    const recipients = contacts.filter((c) =>
      matchesBroadcastFilters(c, {
        tagSet,
        requireEmail: data.requireEmail,
        requirePhone: data.requirePhone,
        within24hOnly: data.within24hOnly,
      })
    );

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: "No contacts match the selected audience filters." },
        { status: 400 }
      );
    }
    if (recipients.length > MAX_BROADCAST_RECIPIENTS) {
      return NextResponse.json(
        {
          error: `Broadcast exceeds the cap of ${MAX_BROADCAST_RECIPIENTS} recipients. Narrow your filters before sending.`,
        },
        { status: 400 }
      );
    }

    const isFb = data.accountId.includes("_fb_");
    const summary: BroadcastSummary = {
      batchId,
      accountId: data.accountId,
      accountUsername: isFb ? "AlexStudioPage" : "alex.creates",
      accountPlatform: isFb ? "FACEBOOK" : "INSTAGRAM",
      messagePreview: data.message.slice(0, 140),
      buttonTitle: cleanButtonTitle,
      buttonUrl: cleanButtonUrl,
      total: recipients.length,
      sent: 0,
      pending: recipients.length,
      failed: 0,
      scheduledAt: new Date(startMs).toISOString(),
      createdAt: new Date(nowMs).toISOString(),
    };
    getDemoBroadcasts().unshift(summary);

    return NextResponse.json(
      {
        ok: true,
        batchId,
        queued: recipients.length,
        scheduledAt: new Date(startMs).toISOString(),
        estimatedCompletionAt: new Date(
          startMs + Math.max(0, recipients.length - 1) * PACING_INTERVAL_MS
        ).toISOString(),
        demo: true,
      },
      { status: 201 }
    );
  }

  try {
    const owned = await requireOwnedAccount(data.accountId, user.id);
    if (!owned) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const contactsRaw = await prisma.contact.findMany({
      where: {
        accountId: owned.id,
        account: { userId: user.id },
      },
      select: {
        igUserId: true,
        username: true,
        email: true,
        phone: true,
        tagsJson: true,
        lastInteractionAt: true,
      },
      take: 5000,
    });

    const recipients = contactsRaw.filter((c) =>
      matchesBroadcastFilters(
        {
          email: c.email,
          phone: c.phone,
          tags: parseTagsJson(c.tagsJson),
          lastInteractionAt: c.lastInteractionAt,
        },
        {
          tagSet,
          requireEmail: data.requireEmail,
          requirePhone: data.requirePhone,
          within24hOnly: data.within24hOnly,
        }
      )
    );

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: "No contacts match the selected audience filters." },
        { status: 400 }
      );
    }
    if (recipients.length > MAX_BROADCAST_RECIPIENTS) {
      return NextResponse.json(
        {
          error: `Broadcast exceeds the cap of ${MAX_BROADCAST_RECIPIENTS} recipients. Narrow your filters before sending.`,
        },
        { status: 400 }
      );
    }

    const jobsData = recipients.map((contact, idx) => ({
      accountId: owned.id,
      ruleId: null,
      // Keep eventKey safely under MySQL's default 191-char VARCHAR unique index.
      eventKey: `broadcast:${batchId}:${contact.igUserId.slice(0, 140)}`,
      triggerType: "BROADCAST",
      recipientId: contact.igUserId,
      recipientUsername: contact.username,
      triggerText: "broadcast",
      dmMessage: interpolateMessage(data.message, contact.username),
      buttonTitle: cleanButtonTitle,
      buttonUrl: cleanButtonUrl,
      status: "PENDING",
      attempts: 0,
      nextRetryAt: new Date(startMs + idx * PACING_INTERVAL_MS),
    }));

    const result = await prisma.dmJob.createMany({
      data: jobsData,
      skipDuplicates: true,
    });

    return NextResponse.json(
      {
        ok: true,
        batchId,
        queued: result.count,
        scheduledAt: new Date(startMs).toISOString(),
        estimatedCompletionAt: new Date(
          startMs + Math.max(0, result.count - 1) * PACING_INTERVAL_MS
        ).toISOString(),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST broadcast error:", err);
    return NextResponse.json(
      { error: "Failed to queue broadcast" },
      { status: 500 }
    );
  }
}
