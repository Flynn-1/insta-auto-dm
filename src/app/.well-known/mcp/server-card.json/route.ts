import { NextResponse } from "next/server";
import { SITE_NAME, DEFAULT_DESCRIPTION, getBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function GET() {
  const baseUrl = getBaseUrl();
  const card = {
    serverInfo: {
      name: SITE_NAME,
      version: "1.0.0",
      description: DEFAULT_DESCRIPTION,
      url: baseUrl,
      contactEmail: "support@cylrc.in",
    },
    endpoint: `${baseUrl}/llms.txt`,
    documentationUrl: `${baseUrl}/docs/setup`,
    transport: "http",
    authentication: {
      type: "none",
      note: "Public discovery metadata and documentation require no authentication.",
    },
    capabilities: {
      tools: false,
      resources: true,
      prompts: false,
    },
    resources: [
      {
        name: "Site Summary (llms.txt)",
        uri: `${baseUrl}/llms.txt`,
        mimeType: "text/markdown",
      },
      {
        name: "Sitemap",
        uri: `${baseUrl}/sitemap.xml`,
        mimeType: "application/xml",
      },
      {
        name: "Setup Documentation",
        uri: `${baseUrl}/docs/setup`,
        mimeType: "text/html",
      },
      {
        name: "Privacy Policy",
        uri: `${baseUrl}/privacy`,
        mimeType: "text/html",
      },
      {
        name: "Terms of Service",
        uri: `${baseUrl}/terms`,
        mimeType: "text/html",
      },
    ],
  };

  return NextResponse.json(card, {
    status: 200,
    headers: {
      "Cache-Control": "public, max-age=3600",
    },
  });
}
