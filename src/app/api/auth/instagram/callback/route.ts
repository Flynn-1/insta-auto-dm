import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  exchangeCodeForLongLivedToken,
  fetchInstagramProfile,
} from "@/lib/instagram";
import { encryptToken, timingSafeStringEqual } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, verifyOAuthStateToken, OAUTH_STATE_COOKIE_NAME } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";

export async function GET(request: NextRequest) {
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin
  ).replace(/\/$/, "");
  const isSecure = appUrl.startsWith("https://");

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error_description") || searchParams.get("error");
  const state = searchParams.get("state");

  if (error) {
    return NextResponse.redirect(
      `${appUrl}/dashboard/setup?tab=instagram&error=${encodeURIComponent(error)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${appUrl}/dashboard/setup?tab=instagram&error=${encodeURIComponent("Missing OAuth code from Instagram")}`
    );
  }

  try {
    const user = await getCurrentUser();
    if (!user || isDemoUser(user)) {
      return NextResponse.redirect(`${appUrl}/login`);
    }

    const store = await cookies();
    const cookieState = store.get(OAUTH_STATE_COOKIE_NAME)?.value;
    
    const cookieDomain =
      isSecure && appUrl.includes("cylrc.in") ? ".cylrc.in" : undefined;
    store.set(OAUTH_STATE_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecure,
      path: "/",
      maxAge: 0,
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    });

    if (
      !state ||
      !cookieState ||
      !timingSafeStringEqual(state, cookieState) ||
      !verifyOAuthStateToken(state, user.id)
    ) {
      return NextResponse.redirect(
        `${appUrl}/dashboard/setup?tab=instagram&error=${encodeURIComponent("Invalid OAuth state")}`
      );
    }

    const tokenResult = await exchangeCodeForLongLivedToken(code);
    const profile = await fetchInstagramProfile(
      tokenResult.accessToken,
      tokenResult.igUserId
    );
    const igUserId = profile.id || tokenResult.igUserId;

    const existing = await prisma.instagramAccount.findUnique({
      where: { igUserId },
      select: { userId: true },
    });

    if (existing?.userId && existing.userId !== user.id) {
      return NextResponse.redirect(
        `${appUrl}/dashboard/setup?tab=instagram&error=${encodeURIComponent("Instagram account is already connected to another workspace")}`
      );
    }

    const expiresAt = new Date(Date.now() + tokenResult.expiresIn * 1000);
    const encrypted = encryptToken(tokenResult.accessToken);

    await prisma.instagramAccount.upsert({
      where: { igUserId },
      update: {
        userId: user.id,
        username: profile.username,
        name: profile.name || null,
        profilePictureUrl: profile.profile_picture_url || null,
        accessTokenEnc: encrypted,
        tokenExpiresAt: expiresAt,
        isActive: true,
      },
      create: {
        userId: user.id,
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
      `${appUrl}/dashboard/setup?tab=instagram&connected=${encodeURIComponent(profile.username)}`
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OAuth callback failed";
    console.error("Instagram OAuth callback error:", err);
    return NextResponse.redirect(
      `${appUrl}/dashboard/setup?tab=instagram&error=${encodeURIComponent(msg)}`
    );
  }
}
