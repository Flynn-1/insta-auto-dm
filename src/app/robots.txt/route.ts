import { NextResponse } from "next/server";
import { getBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function GET() {
  const baseUrl = getBaseUrl();
  const body = [
    "User-Agent: *",
    "Allow: /",
    "Disallow: /dashboard/",
    "Disallow: /api/",
    "Disallow: /admin/",
    "Disallow: /r/",
    "",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "",
    `Sitemap: ${baseUrl}/sitemap.xml`,
    `Host: ${baseUrl}`,
    "",
  ].join("\n");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
