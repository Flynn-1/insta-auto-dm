import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { fetchInstagramProfile, refreshLongLivedToken } from "@/lib/instagram";
import { verifyFacebookPageToken } from "@/lib/facebook";
import { requireOwnedAccount } from "@/lib/ownership";
import {
  demoDeleteAccount,
  demoToggleAccount,
  isDemoUser,
} from "@/lib/demoStore";

const patchSchema = z.object({
  isActive: z.boolean(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (isDemoUser(user)) {
    const account = demoToggleAccount(id, parsed.data.isActive);
    if (!account) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }
    return NextResponse.json({ account });
  }

  const owned = await requireOwnedAccount(id, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const account = await prisma.instagramAccount.update({
    where: { id },
    data: { isActive: parsed.data.isActive },
    select: {
      id: true,
      platform: true,
      igUserId: true,
      username: true,
      isActive: true,
      tokenExpiresAt: true,
    },
  });

  return NextResponse.json({ account });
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
    return NextResponse.json({
      ok: true,
      message: "Demo permissions verified (simulated).",
      tokenExpiresAt: new Date(
        Date.now() + 60 * 24 * 60 * 60 * 1000
      ).toISOString(),
    });
  }

  const owned = await requireOwnedAccount(id, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const account = await prisma.instagramAccount.findUnique({ where: { id } });
  if (!account) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }
  if (account.igUserId.startsWith("demo_")) {
    return NextResponse.json({
      ok: true,
      message: "Demo account verified.",
      tokenExpiresAt: account.tokenExpiresAt.toISOString(),
    });
  }

  try {
    const currentToken = decryptToken(account.accessTokenEnc);
    if (account.platform === "FACEBOOK") {
      const profile = await verifyFacebookPageToken(
        account.igUserId,
        currentToken
      );

      await prisma.instagramAccount.update({
        where: { id },
        data: {
          username: profile.username,
          name: profile.name || account.name,
          profilePictureUrl: profile.pictureUrl || account.profilePictureUrl,
        },
      });

      return NextResponse.json({
        ok: true,
        message: `Facebook Page permissions verified for ${profile.name}.`,
        tokenExpiresAt: account.tokenExpiresAt.toISOString(),
      });
    }

    const refreshed = await refreshLongLivedToken(currentToken);
    const profile = await fetchInstagramProfile(refreshed.accessToken);
    const expiresAt = new Date(Date.now() + refreshed.expiresIn * 1000);

    await prisma.instagramAccount.update({
      where: { id },
      data: {
        username: profile.username,
        name: profile.name || account.name,
        profilePictureUrl:
          profile.profile_picture_url || account.profilePictureUrl,
        accessTokenEnc: encryptToken(refreshed.accessToken),
        tokenExpiresAt: expiresAt,
      },
    });

    return NextResponse.json({
      ok: true,
      message: `Permissions & token refreshed for @${profile.username}.`,
      tokenExpiresAt: expiresAt.toISOString(),
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to refresh permissions.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (isDemoUser(user)) {
    const ok = demoDeleteAccount(id);
    if (!ok) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  }

  const owned = await requireOwnedAccount(id, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  await prisma.instagramAccount.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
