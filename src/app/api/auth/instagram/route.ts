import { NextResponse } from "next/server";
import { getInstagramOAuthUrl } from "@/lib/instagram";

export async function GET() {
  try {
    const url = getInstagramOAuthUrl();
    return NextResponse.redirect(url);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OAuth config error";
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    ).replace(/\/$/, "");
    return NextResponse.redirect(
      `${appUrl}/dashboard?error=${encodeURIComponent(msg)}`
    );
  }
}
