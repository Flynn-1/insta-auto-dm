import { NextResponse } from "next/server";
import { DEFAULT_DESCRIPTION, SITE_NAME, getBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function GET() {
  const baseUrl = getBaseUrl();
  const markdown = `# ${SITE_NAME}

> ${DEFAULT_DESCRIPTION}

${SITE_NAME} is a free Instagram & Facebook DM automation platform built for creators, educators, agencies, and brands using the official Meta Partner API.

- Website: ${baseUrl}
- App Dashboard: https://dm.cylrc.in
- Support Email: mailto:support@cylrc.in
- Pricing: $0 / forever (unlimited contacts, no credit card required)

## Core Capabilities

- **Comment-to-DM Automation**: Reply instantly to Reel, post, and carousel comments with links, guides, or coupon codes.
- **Follow to DM (Follow Gate)**: Ask viewers to follow before unlocking freebies, PDFs, or exclusive links.
- **Story Replies & Live Triggers**: Automate responses to Story replies, mentions, and Instagram Live comments.
- **2-Way AI Co-Pilot & Live Chat Inbox**: Manage conversations, canned replies, and AI-assisted responses in one inbox.
- **Contacts, Broadcasts & CTR Analytics**: Capture leads, export contacts, track link clicks, and measure conversions.
- **29 Ready-to-Run Templates**: Pre-built DM playbooks for creators, affiliates, coaches, and agencies.
- **Official Meta Partner API**: OAuth login with zero password sharing.

## Key Pages

- [Home](${baseUrl}/): Overview and interactive Reel-to-DM demo
- [About](${baseUrl}/about): Company overview and mission
- [Contact](${baseUrl}/contact): Support email and inquiries
- [Pricing](${baseUrl}/pricing): Free forever details and savings calculator
- [Templates](${baseUrl}/templates): 29 ready-to-run Instagram DM playbooks
- [For Creators](${baseUrl}/creators): Workflows for solo creators and educators
- [For Agencies](${baseUrl}/agencies): Multi-account workflows for agencies
- [Compare vs ManyChat](${baseUrl}/compare/manychat-alternative): Feature and pricing comparison
- [Setup Guide](${baseUrl}/docs/setup): Connect Instagram and launch your first automation
- [Security](${baseUrl}/security): Data protection and Meta API compliance
- [Changelog](${baseUrl}/changelog): Latest releases and updates
- [Privacy Policy](${baseUrl}/privacy): How user data is processed
- [Terms of Service](${baseUrl}/terms): Platform terms
- [Data Deletion](${baseUrl}/data-deletion): Account and data deletion instructions

## Machine-Readable Discovery

- [Sitemap](${baseUrl}/sitemap.xml)
- [Robots Policy](${baseUrl}/robots.txt)
- [MCP Server Card](${baseUrl}/.well-known/mcp/server-card.json)
`;

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Vary": "Accept",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
