import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getInstagramOAuthUrl } from "@/lib/instagram";
import { getCurrentUser, createOAuthStateToken, OAUTH_STATE_COOKIE_NAME } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";

export async function GET(request: NextRequest) {
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin
  ).replace(/\/$/, "");
  const isSecure = appUrl.startsWith("https://");

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.redirect(`${appUrl}/login`);
    }
    if (isDemoUser(user)) {
      return NextResponse.redirect(
        `${appUrl}/dashboard/setup?tab=instagram&error=${encodeURIComponent(
          "Demo workspace cannot connect live Instagram accounts. Create or sign in with a real account to connect."
        )}`
      );
    }

    const state = createOAuthStateToken(user.id);
    const cookieDomain =
      isSecure && appUrl.includes("cylrc.in") ? ".cylrc.in" : undefined;
    const store = await cookies();
    store.set(OAUTH_STATE_COOKIE_NAME, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecure,
      path: "/",
      maxAge: 600,
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    });

    const url = getInstagramOAuthUrl(state);
    return NextResponse.redirect(url);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OAuth config error";
    return NextResponse.redirect(
      `${appUrl}/dashboard/setup?tab=instagram&error=${encodeURIComponent(msg)}`
    );
  }
}
