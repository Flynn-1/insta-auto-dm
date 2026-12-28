import { NextRequest, NextResponse } from "next/server";
import {
  exchangeCodeForLongLivedToken,
  fetchInstagramProfile,
} from "@/lib/instagram";
import { encryptToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error_description") || searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      `${appUrl}/dashboard?error=${encodeURIComponent(error)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${appUrl}/dashboard?error=${encodeURIComponent("Missing OAuth code from Instagram")}`
    );
  }

  try {
    const user = await getCurrentUser();
    const tokenResult = await exchangeCodeForLongLivedToken(code);
    const profile = await fetchInstagramProfile(tokenResult.accessToken);
    const igUserId = profile.id || tokenResult.igUserId;

    const expiresAt = new Date(Date.now() + tokenResult.expiresIn * 1000);
    const encrypted = encryptToken(tokenResult.accessToken);

    await prisma.instagramAccount.upsert({
      where: { igUserId },
      update: {
        userId: user?.id ?? null,
        username: profile.username,
        name: profile.name || null,
        profilePictureUrl: profile.profile_picture_url || null,
        accessTokenEnc: encrypted,
        tokenExpiresAt: expiresAt,
        isActive: true,
      },
      create: {
        userId: user?.id ?? null,
        igUserId,
        username: profile.username,
        name: profile.name || null,
        profilePictureUrl: profile.profile_picture_url || null,
        accessTokenEnc: encrypted,
        tokenExpiresAt: expiresAt,
        isActive: true,
      },
    });

    return NextResponse.redirect(
      `${appUrl}/dashboard?connected=${encodeURIComponent(profile.username)}`
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OAuth callback failed";
    console.error("Instagram OAuth callback error:", err);
    return NextResponse.redirect(
      `${appUrl}/dashboard?error=${encodeURIComponent(msg)}`
    );
  }
}
