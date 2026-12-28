import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { demoResolveTrackedLink, isDemoModeEnabled } from "@/lib/demoStore";

export const dynamic = "force-dynamic";

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  if (!code) {
    return NextResponse.json({ error: "Missing link code" }, { status: 400 });
  }

  if (isDemoModeEnabled()) {
    const demoUrl = demoResolveTrackedLink(code);
    if (demoUrl) {
      if (!isSafeHttpUrl(demoUrl)) {
        return NextResponse.json({ error: "Invalid destination URL" }, { status: 400 });
      }
      return NextResponse.redirect(demoUrl, 302);
    }
  }

  try {
    const link = await prisma.trackedLink.findUnique({
      where: { code },
      select: { id: true, targetUrl: true },
    });
    if (!link) {
      return NextResponse.json({ error: "Link not found" }, { status: 404 });
    }
    if (!isSafeHttpUrl(link.targetUrl)) {
      return NextResponse.json({ error: "Invalid destination URL" }, { status: 400 });
    }

    await prisma.trackedLink.update({
      where: { id: link.id },
      data: { clicks: { increment: 1 } },
    });

    try {
      const recipientId =
        request.nextUrl.searchParams.get("rid")?.slice(0, 191) || null;
      const userAgent = request.headers.get("user-agent")?.slice(0, 500) || null;
      await prisma.trackedLinkClick.create({
        data: {
          trackedLinkId: link.id,
          recipientId,
          userAgent,
        },
      });
    } catch {
      // Never block redirect if click event logging fails
    }

    return NextResponse.redirect(link.targetUrl, 302);
  } catch {
    return NextResponse.json({ error: "Link not found" }, { status: 404 });
  }
}
