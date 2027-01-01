import Link from "next/link";
import MarketingShell from "@/components/marketing/MarketingShell";
import {
  buildBreadcrumbNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildWebPageNode,
  buildWebSiteNode,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "cylrcDM Studio Privacy Policy explaining how account details, Instagram permissions, and audience contact data are protected.",
  path: "/privacy",
});

export default function PrivacyPolicyPage() {
  const path = "/privacy";
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildWebPageNode({
      path,
      name: "cylrcDM Studio Privacy Policy",
      description:
        "How cylrcDM Studio collects, protects, and deletes account and Instagram messaging data.",
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "Privacy Policy", path },
    ]),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <article className="mx-auto max-w-[920px] px-5 pb-16 pt-24 sm:pt-28 md:px-8 md:pb-22 md:pt-32">
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#666666]">
          Legal · Effective December 2026
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#0f0f0f]">
          Privacy Policy
        </h1>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#333333]">
          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              1. Information We Collect
            </h2>
            <p>
              When you create an cylrcDM Studio account and connect an Instagram Creator or Business profile, we store your name, email address, connected Instagram profile identifier and handle, encrypted authorization token, and the automation rules and contact interactions needed to deliver your messages.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              2. How Instagram Data Is Used
            </h2>
            <p>
              cylrcDM Studio uses official Meta-approved Instagram permissions strictly to detect comment, Story, Live, and Direct Message triggers you configure, verify follower status when enabled, and send your automated replies. We never sell, rent, or share your data or your followers&apos; data with advertisers or third parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              3. Security &amp; Protection
            </h2>
            <p>
              All authorization credentials are encrypted at rest, transmitted exclusively over HTTPS, and protected by verified request signatures.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              4. Data Retention &amp; Deletion
            </h2>
            <p>
              Disconnecting your Instagram account immediately removes its authorization token, automations, and message logs. For step-by-step instructions on removing all data, visit our{" "}
              <Link href="/data-deletion" className="font-bold text-[#0f0f0f] underline">
                User Data Deletion page
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </MarketingShell>
  );
}
