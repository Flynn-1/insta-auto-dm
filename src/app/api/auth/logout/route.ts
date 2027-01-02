import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { auth } from "@/lib/betterAuth";

export async function POST() {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch {
    // Ignore if user only had a legacy cookie session.
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
