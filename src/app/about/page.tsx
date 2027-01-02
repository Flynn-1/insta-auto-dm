import Link from "next/link";
import MarketingShell from "@/components/marketing/MarketingShell";
import {
  CONTACT_EMAIL,
  SITE_NAME,
  buildBreadcrumbNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildWebPageNode,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "About",
  description:
    "Learn about cylrcDM Studio — free Instagram and Facebook DM automation built on the official Meta Partner API for creators, coaches, and agencies.",
  path: "/about",
});

export default function AboutPage() {
  const jsonLdNodes = [
    buildOrganizationNode(),
    buildWebPageNode({
      path: "/about",
      name: `About | ${SITE_NAME}`,
      description:
        "Learn about cylrcDM Studio — free Instagram and Facebook DM automation built on the official Meta Partner API.",
    }),
    buildBreadcrumbNode("/about", [
      { name: "Home", path: "/" },
      { name: "About", path: "/about" },
    ]),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLdNodes}>
      <section className="mc-fluid py-20 md:py-28">
        <div className="mx-auto max-w-3xl">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-[#0f0f0f]/65">
            About cylrcDM Studio
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.25rem,5vw,3.75rem)] font-bold leading-[1.04] tracking-[-0.035em] text-[#0f0f0f]">
            Built so creators keep their growth — not their tool bill.
          </h1>
          <p className="mt-6 text-base leading-relaxed text-[#333333] sm:text-lg">
            {SITE_NAME} is an Instagram and Facebook DM automation studio powered
            exclusively by the official Meta Partner API. We help creators,
            educators, affiliates, and agencies turn Reel comments, Story
            replies, and Live streams into instant conversations, verified leads,
            and measurable clicks — with zero password sharing and unlimited
            contacts.
          </p>

          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            <div className="rounded-[22px] border border-[#0f0f0f]/15 bg-white p-6">
              <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
                Official Meta Partner API
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">
                Every connection uses Meta OAuth permissions. Your Instagram
                credentials are never collected or stored.
              </p>
            </div>
            <div className="rounded-[22px] border border-[#0f0f0f]/15 bg-white p-6">
              <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
                Free Forever Access
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">
                Every signed-in account gets full automation flows, AI Co-Pilot
                (BYOK), Live Chat Inbox, templates, and analytics at $0/month.
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-4">
            <Link
              href="/contact"
              className="kinetic-cta inline-flex h-12 items-center justify-center rounded-full bg-[#0f0f0f] px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-white hover:bg-[#007257]"
            >
              Contact Us
            </Link>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex min-h-[44px] items-center font-mono text-sm font-semibold text-[#0f0f0f] underline decoration-2 underline-offset-4 hover:opacity-70"
            >
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
