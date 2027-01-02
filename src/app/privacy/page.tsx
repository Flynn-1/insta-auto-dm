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
    "cylrcDM Studio Privacy Policy explaining how account details, Instagram and Facebook permissions, BYOK keys, and audience contact data are protected.",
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
        "How cylrcDM Studio collects, protects, and deletes account, Instagram, and Facebook messaging data.",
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
          Legal · Effective January 2027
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
              When you create a cylrcDM Studio account and connect an Instagram Creator/Business profile or a Facebook Page, we store your name, email address, securely hashed password, connected account/Page identifier and handle, encrypted authorization token, and the automation rules, contact records, and message logs needed to deliver your replies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              2. How Instagram &amp; Facebook Data Is Used
            </h2>
            <p>
              cylrcDM Studio uses official Meta-approved Instagram and Facebook Page permissions strictly to detect comment, Story, Live, Messenger, and Direct Message triggers you configure, verify follower status when enabled, provide your Live Chat Inbox, and send your automated replies. We never sell, rent, or share your data or your followers&apos; data with advertisers or unauthorized third parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              3. Optional BYOK Services &amp; Integrations
            </h2>
            <p>
              If you choose to enable optional Bring-Your-Own-Key (BYOK) features — such as AI Co-Pilot (OpenAI, Gemini, Anthropic, Groq, or OpenRouter), custom SMTP email delivery, Google Sheets, Klaviyo, or outbound webhooks — your API keys and SMTP credentials are stored encrypted at rest and data is sent solely to the services you explicitly configure.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              4. Cookies &amp; Session Storage
            </h2>
            <p>
              cylrcDM Studio uses strictly essential, signed <code>HttpOnly</code> session cookies to keep you logged in and protect account sign-in and OAuth flows, plus optional browser local storage for workspace display preferences. We do not use third-party advertising or cross-site tracking cookies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              5. Security &amp; Protection
            </h2>
            <p>
              Authorization tokens and user-supplied credentials are encrypted at rest, transmitted exclusively over HTTPS, protected by rate-limited endpoints and verified request signatures, and isolated per workspace. You may also update your password at any time inside Settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              6. Data Retention &amp; Deletion
            </h2>
            <p>
              Disconnecting an Instagram account or Facebook Page inside Settings immediately removes its authorization token, automations, contacts, and associated message logs. For step-by-step instructions on removing all data, visit our{" "}
              <Link href="/data-deletion" className="font-bold text-[#0f0f0f] underline">
                User Data Deletion page
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0f0f0f]">
              7. Contact &amp; Updates
            </h2>
            <p>
              We may update this Privacy Policy as cylrcDM Studio evolves, and any material changes will be reflected by updating the effective date above. For privacy or data requests, contact{" "}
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
