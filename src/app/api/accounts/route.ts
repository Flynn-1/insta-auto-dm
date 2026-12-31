import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { encryptToken } from "@/lib/crypto";
import { getCurrentUser } from "@/lib/auth";
import {
  demoCreateAccount,
  demoListAccounts,
  isDemoUser,
} from "@/lib/demoStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (isDemoUser(user)) {
    return NextResponse.json({ accounts: demoListAccounts() });
  }

  const accounts = await prisma.instagramAccount.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      platform: true,
      igUserId: true,
      username: true,
      name: true,
      profilePictureUrl: true,
      tokenExpiresAt: true,
      isActive: true,
      createdAt: true,
      _count: { select: { rules: true, dmJobs: true } },
    },
  });
  return NextResponse.json({ accounts });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const username =
    typeof body.username === "string" && body.username.trim()
      ? body.username.trim().replace(/^@/, "")
      : "demo_creator";
  const platform: "INSTAGRAM" | "FACEBOOK" =
    body.platform === "FACEBOOK" ? "FACEBOOK" : "INSTAGRAM";

  if (isDemoUser(user)) {
    return NextResponse.json(
      { account: demoCreateAccount(username, platform) },
      { status: 201 }
    );
  }

  const igUserId =
    platform === "FACEBOOK"
      ? `demo_fb_${user.id.slice(-8)}_${username.toLowerCase()}`
      : `demo_${user.id.slice(-8)}_${username.toLowerCase()}`;

  const account = await prisma.instagramAccount.upsert({
    where: { igUserId },
    update: { isActive: true, userId: user.id, platform },
    create: {
      userId: user.id,
      platform,
      igUserId,
      username,
      name: `${username} (Demo)`,
      accessTokenEnc: encryptToken("demo_token_not_for_live_api"),
      tokenExpiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    select: {
      id: true,
      platform: true,
      igUserId: true,
      username: true,
      name: true,
      tokenExpiresAt: true,
      isActive: true,
    },
  });

  return NextResponse.json({ account }, { status: 201 });
}
