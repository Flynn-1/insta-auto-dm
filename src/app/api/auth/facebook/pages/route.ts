import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { encryptToken } from "@/lib/crypto";
import { subscribeFacebookPageWebhooks } from "@/lib/facebook";
import {
  FB_PENDING_COOKIE_NAME,
  deletePendingFbPages,
  getPendingFbPages,
} from "@/lib/fbPendingPages";
import { isDemoUser } from "@/lib/demoStore";

export const dynamic = "force-dynamic";

const connectSchema = z.object({
  selectAll: z.boolean().optional(),
  pageIds: z.array(z.string().min(1)).optional(),
});

const TEN_YEARS_MS = 10 * 365 * 24 * 60 * 60 * 1000;

export async function GET() {
  const user = await getCurrentUser();
  if (!user || isDemoUser(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = await cookies();
  const pendingKey = store.get(FB_PENDING_COOKIE_NAME)?.value;
  if (!pendingKey) {
    return NextResponse.json({ pages: [] });
  }

  const pending = getPendingFbPages(pendingKey, user.id);
  if (!pending || pending.length === 0) {
    return NextResponse.json({ pages: [] });
  }

  const existing = await prisma.instagramAccount.findMany({
    where: {
      userId: user.id,
      igUserId: { in: pending.map((p) => p.pageId) },
    },
    select: { igUserId: true },
  });
  const connectedIds = new Set(existing.map((e) => e.igUserId));

  const pages = pending.map((p) => ({
    pageId: p.pageId,
    name: p.name,
    username: p.username,
    pictureUrl: p.pictureUrl || null,
    alreadyConnected: connectedIds.has(p.pageId),
  }));

  return NextResponse.json({ pages });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || isDemoUser(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = connectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const store = await cookies();
  const pendingKey = store.get(FB_PENDING_COOKIE_NAME)?.value;
  if (!pendingKey) {
    return NextResponse.json(
      { error: "No pending Facebook Pages found. Please reconnect." },
      { status: 400 }
    );
  }

  const pending = getPendingFbPages(pendingKey, user.id);
  if (!pending) {
    store.set(FB_PENDING_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return NextResponse.json(
      { error: "Facebook Page selection expired. Please reconnect." },
      { status: 400 }
    );
  }

  const requestedIds = new Set(parsed.data.pageIds || []);
  const selected = parsed.data.selectAll
    ? pending
    : pending.filter((p) => requestedIds.has(p.pageId));

  if (selected.length === 0) {
    return NextResponse.json(
      { error: "Select at least one Facebook Page to connect." },
      { status: 400 }
    );
  }

  const connected: Array<{
    id: string;
    pageId: string;
    name: string;
    username: string;
    webhookSubscribed: boolean;
    webhookWarning?: string;
  }> = [];
  const skipped: Array<{
    pageId: string;
    name: string;
    reason: string;
  }> = [];

  const tokenExpiresAt = new Date(Date.now() + TEN_YEARS_MS);

  for (const page of selected) {
    const existing = await prisma.instagramAccount.findUnique({
      where: { igUserId: page.pageId },
      select: { userId: true },
    });

    if (existing?.userId && existing.userId !== user.id) {
      skipped.push({
        pageId: page.pageId,
        name: page.name,
        reason: "Already connected to another workspace",
      });
      continue;
    }

    const encrypted = encryptToken(page.accessToken);
    const account = await prisma.instagramAccount.upsert({
      where: { igUserId: page.pageId },
      update: {
        userId: user.id,
        platform: "FACEBOOK",
        username: page.username,
        name: page.name,
        profilePictureUrl: page.pictureUrl || null,
        accessTokenEnc: encrypted,
        tokenExpiresAt,
        isActive: true,
      },
      create: {
        userId: user.id,
        platform: "FACEBOOK",
        igUserId: page.pageId,
        username: page.username,
        name: page.name,
        profilePictureUrl: page.pictureUrl || null,
        accessTokenEnc: encrypted,
        tokenExpiresAt,
        isActive: true,
      },
      select: { id: true },
    });

    let webhookSubscribed = false;
    let webhookWarning: string | undefined;
    try {
      await subscribeFacebookPageWebhooks(page.pageId, page.accessToken);
      webhookSubscribed = true;
    } catch (err) {
      webhookWarning =
        err instanceof Error ? err.message : "Webhook subscription failed";
    }

    connected.push({
      id: account.id,
      pageId: page.pageId,
      name: page.name,
      username: page.username,
      webhookSubscribed,
      ...(webhookWarning ? { webhookWarning } : {}),
    });
  }

  deletePendingFbPages(pendingKey, user.id);
  store.set(FB_PENDING_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return NextResponse.json({ connected, skipped });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user || isDemoUser(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = await cookies();
  const pendingKey = store.get(FB_PENDING_COOKIE_NAME)?.value;
  if (pendingKey) {
    deletePendingFbPages(pendingKey, user.id);
  }

  store.set(FB_PENDING_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return NextResponse.json({ ok: true });
}
