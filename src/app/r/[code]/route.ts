import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { demoResolveTrackedLink, isDemoModeEnabled } from "@/lib/demoStore";

export const dynamic = "force-dynamic";

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export async function GET(
  _request: NextRequest,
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

    return NextResponse.redirect(link.targetUrl, 302);
  } catch {
    return NextResponse.json({ error: "Link not found" }, { status: 404 });
  }
}
