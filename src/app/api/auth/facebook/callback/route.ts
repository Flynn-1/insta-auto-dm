import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { exchangeFacebookCodeForPages } from "@/lib/facebook";
import {
  FB_PENDING_COOKIE_NAME,
  savePendingFbPages,
} from "@/lib/fbPendingPages";
import { timingSafeStringEqual } from "@/lib/crypto";
import {
  getCurrentUser,
  verifyOAuthStateToken,
  FB_OAUTH_STATE_COOKIE_NAME,
} from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";

export async function GET(request: NextRequest) {
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin
  ).replace(/\/$/, "");
  const isSecure = appUrl.startsWith("https://");

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error =
    searchParams.get("error_description") || searchParams.get("error");
  const state = searchParams.get("state");

  if (error) {
    return NextResponse.redirect(
      `${appUrl}/dashboard/setup?tab=facebook&error=${encodeURIComponent(error)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${appUrl}/dashboard/setup?tab=facebook&error=${encodeURIComponent("Missing OAuth code from Facebook")}`
    );
  }

  try {
    const user = await getCurrentUser();
    if (!user || isDemoUser(user)) {
      return NextResponse.redirect(`${appUrl}/login`);
    }

    const store = await cookies();
    const cookieState = store.get(FB_OAUTH_STATE_COOKIE_NAME)?.value;

    const cookieDomain =
      isSecure && appUrl.includes("cylrc.in") ? ".cylrc.in" : undefined;
    store.set(FB_OAUTH_STATE_COOKIE_NAME, "", {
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
        `${appUrl}/dashboard/setup?tab=facebook&error=${encodeURIComponent("Invalid Facebook OAuth state")}`
      );
    }

    const pages = await exchangeFacebookCodeForPages(code);
    const pendingKey = crypto.randomBytes(24).toString("hex");
    savePendingFbPages(pendingKey, user.id, pages);

    store.set(FB_PENDING_COOKIE_NAME, pendingKey, {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecure,
      path: "/",
      maxAge: 600,
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    });

    return NextResponse.redirect(`${appUrl}/dashboard/setup?tab=facebook&fb_select=1`);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Facebook OAuth callback failed";
    console.error("Facebook OAuth callback error:", err);
    return NextResponse.redirect(
      `${appUrl}/dashboard/setup?tab=facebook&error=${encodeURIComponent(msg)}`
    );
  }
}
