import Link from "next/link";
import MarketingShell from "@/components/marketing/MarketingShell";
import { PAID_PLANS_ENABLED } from "@/lib/billingConfig";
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
    "Terms of Service governing your use of cylrcDM Studio, Instagram and Facebook platform compliance, acceptable messaging rules, and data ownership.",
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
        "Acceptable use, Instagram and Facebook community compliance, and service terms for cylrcDM Studio.",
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
          Legal · Effective January 2027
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
              By using cylrcDM Studio, you agree to follow these Terms along with Meta&apos;s Platform Terms, Instagram&apos;s Community Guidelines, and Facebook&apos;s Messaging Policies. You must connect only Instagram Creator/Business accounts and Facebook Pages that you own or have permission to manage, and you are responsible for keeping your login credentials secure.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              2. Acceptable Messaging Policy
            </h2>
            <p>
              Automated Direct Messages, Messenger replies, broadcasts, and comment replies may only respond to genuine audience interactions (comments, Story replies, Live comments, or inbound messages) within approved messaging windows and with opt-out compliance. Phishing, deceptive links, malware, impersonation, and unsolicited spam are strictly prohibited and may result in immediate account suspension.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              3. Access, Pricing &amp; Data Ownership
            </h2>
            <p>
              {PAID_PLANS_ENABLED
                ? "Paid subscriptions bill at a flat monthly rate with no per-contact overages and may be upgraded, downgraded, or canceled anytime."
                : "cylrcDM Studio is currently offered free of charge with no per-contact overages. If optional paid plans are introduced in the future, we will provide advance notice before any billing applies."}{" "}
              You retain full ownership of your audience contacts, automation flows, and campaign content.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              4. Third-Party &amp; BYOK Integrations
            </h2>
            <p>
              When you configure optional third-party services (such as AI providers, custom SMTP mail servers, Google Sheets, Klaviyo, or webhooks), you are responsible for complying with each provider&apos;s terms and any associated usage fees charged directly by those providers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              5. Platform Availability &amp; Termination
            </h2>
            <p>
              Automated delivery relies on Meta&apos;s official platform availability and messaging limits. cylrcDM Studio paces traffic safely within platform guidelines, but cannot guarantee uninterrupted delivery if Meta modifies its APIs or enforces rate limits. You may disconnect your channels and remove your data at any time via our{" "}
              <Link href="/data-deletion" className="font-bold text-[#0f0f0f] underline">
                User Data Deletion page
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              6. Contact
            </h2>
            <p>
              Questions about these Terms can be sent to{" "}
              <a
                href="mailto:support@cylrc.in"
                className="font-bold text-[#0f0f0f] underline"
              >
                support@cylrc.in
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </MarketingShell>
  );
}
