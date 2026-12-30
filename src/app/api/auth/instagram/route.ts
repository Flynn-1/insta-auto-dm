import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getInstagramOAuthUrl } from "@/lib/instagram";
import { getCurrentUser, createOAuthStateToken, OAUTH_STATE_COOKIE_NAME } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";

export async function GET() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  try {
    const user = await getCurrentUser();
    if (!user || isDemoUser(user)) {
      return NextResponse.redirect(`${appUrl}/login`);
    }

    const state = createOAuthStateToken(user.id);
    const store = await cookies();
    store.set(OAUTH_STATE_COOKIE_NAME, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });

    const url = getInstagramOAuthUrl(state);
    return NextResponse.redirect(url);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OAuth config error";
    return NextResponse.redirect(
      `${appUrl}/dashboard?error=${encodeURIComponent(msg)}`
    );
  }
}
