import MarketingShell from "@/components/marketing/MarketingShell";
import {
  buildBreadcrumbNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildWebPageNode,
  buildWebSiteNode,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Terms of Service",
  description:
    "Terms of Service governing your use of cylrcDM Studio, Meta platform compliance, acceptable messaging rules, and subscriptions.",
  path: "/terms",
});

export default function TermsPage() {
  const path = "/terms";
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildWebPageNode({
      path,
      name: "cylrcDM Studio Terms of Service",
      description:
        "Acceptable use, Instagram community compliance, and service terms for cylrcDM Studio.",
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "Terms of Service", path },
    ]),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <article className="mx-auto max-w-[920px] px-5 pb-16 pt-24 sm:pt-28 md:px-8 md:pb-22 md:pt-32">
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#666666]">
          Legal · Effective December 2026
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#0f0f0f]">
          Terms of Service
        </h1>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#333333]">
          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              1. Acceptance &amp; Eligibility
            </h2>
            <p>
              By using cylrcDM Studio, you agree to follow these Terms along with Meta&apos;s Platform Terms and Instagram&apos;s Community Guidelines. You must connect an Instagram Creator or Business account that you own or have permission to manage.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              2. Acceptable Messaging Policy
            </h2>
            <p>
              Automated Direct Messages and comment replies may only respond to genuine follower interactions (comments, Story replies, Live comments, or inbound messages) within approved messaging windows. Phishing, deceptive links, and unsolicited spam are strictly prohibited.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              3. Plans, Cancellations &amp; Data Ownership
            </h2>
            <p>
              Paid subscriptions bill at a flat monthly rate with no per-contact overages and may be upgraded, downgraded, or canceled anytime. You retain full ownership of your audience contacts and campaign content.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              4. Platform Availability
            </h2>
            <p>
              Automated delivery relies on Instagram&apos;s official platform availability and messaging limits. cylrcDM paces traffic safely within platform guidelines.
            </p>
          </section>
        </div>
      </article>
    </MarketingShell>
  );
}
