import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptToken } from "@/lib/crypto";
import { fetchInstagramMedia } from "@/lib/instagram";
import { getCurrentUser } from "@/lib/auth";
import { demoGetMedia, isDemoUser } from "@/lib/demoStore";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (isDemoUser(user)) {
    return NextResponse.json({ media: demoGetMedia() });
  }

  const accountId = new URL(request.url).searchParams.get("accountId");
  if (!accountId) {
    return NextResponse.json(
      { error: "accountId query param is required" },
      { status: 400 }
    );
  }

  const account = await prisma.instagramAccount.findFirst({
    where: { id: accountId, userId: user.id },
  });
  if (!account) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  if (account.igUserId.startsWith("demo_")) {
    return NextResponse.json({
      media: [
        {
          id: "demo_reel_1",
          caption: 'Comment "LINK" to get my free Notion creator kit!',
          media_type: "VIDEO",
        },
        {
          id: "demo_post_2",
          caption: 'Drop "GUIDE" below and I will DM you the full checklist.',
          media_type: "IMAGE",
        },
      ],
    });
  }

  try {
    const token = decryptToken(account.accessTokenEnc);
    const media = await fetchInstagramMedia(token);
    return NextResponse.json({ media });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch media";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
