import { NextResponse } from "next/server";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { DEMO_USER, isDemoModeEnabled } from "@/lib/demoStore";

export async function POST() {
  if (!isDemoModeEnabled()) {
    return NextResponse.json(
      { error: "Demo mode is disabled in production." },
      { status: 403 }
    );
  }

  const token = createSessionToken({
    userId: DEMO_USER.id,
    email: DEMO_USER.email,
    name: DEMO_USER.name,
  });
  await setSessionCookie(token);

  return NextResponse.json({ user: DEMO_USER });
}
