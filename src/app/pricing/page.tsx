import { Check, Minus } from "lucide-react";
import { PAID_PLANS_ENABLED } from "@/lib/billingConfig";
import MarketingShell from "@/components/marketing/MarketingShell";
import KineticCtaButton from "@/components/marketing/KineticCtaButton";
import ViralCostCalculator from "@/components/marketing/ViralCostCalculator";
import {
  buildBreadcrumbNode,
  buildFaqNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildSoftwareAppNode,
  buildWebPageNode,
  buildWebSiteNode,
  type FaqEntry,
} from "@/lib/seo";

const TIERS = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    note: "Get started free and launch your first Instagram & Facebook DM automations.",
    features: [
      "1 Instagram or Facebook Page account",
      "Comment, Story, Live & Click-to-DM triggers",
      "Hybrid Quick + Visual Flow Builder",
      "All 29 plug-and-play templates & QR links",
      "Audience contacts list & click tracking",
    ],
    cta: "Start Free",
    featured: false,
  },
  {
    name: "Pro",
    price: "$9",
    cadence: "/ month",
    note: "Unlimited contacts, zero surprise price hikes when a Reel goes viral.",
    features: [
      "Up to 3 Instagram & Facebook accounts",
      "AI Co-Pilot, Voice DNA & Buying-Intent Radar",
      "MX-verified leads & BYOK Email (SMTP) templates",
      "A–F multi-variant split tests & 23h follow-ups",
      "DM Broadcasts, Google Sheets & Klaviyo sync",
    ],
    cta: "Get Pro",
    featured: true,
  },
  {
    name: "Agency",
    price: "$24",
    cadence: "/ month",
    note: "Built for social media managers, brands & agencies scaling multiple accounts.",
    features: [
      "Up to 15 Instagram & Facebook client accounts",
      "Retroactive comment backfill on older posts",
      "Token-expiry & failure alerts (Slack/Discord/SMTP)",
      "Signed webhooks, client folders & CSV export",
      "Priority onboarding support",
    ],
    cta: "Get Agency",
    featured: false,
  },
];

const MATRIX_ROWS = [
  { feature: "Contacts limit", free: "1,000", pro: "Unlimited", agency: "Unlimited" },
  { feature: "Automated DMs", free: "Unlimited", pro: "Unlimited", agency: "Unlimited" },
  { feature: "Instagram & Facebook accounts", free: "1", pro: "Up to 3", agency: "Up to 15" },
  { feature: "Comment, Story, Live & Ad triggers", free: true, pro: true, agency: true },
  { feature: "Hybrid Quick + Visual Flow Builder", free: true, pro: true, agency: true },
  { feature: "29 ready-to-launch templates & QR links", free: true, pro: true, agency: true },
  { feature: "Follow to DM (ask to follow first)", free: false, pro: true, agency: true },
  { feature: "A–F multi-variant split testing (up to 6)", free: false, pro: true, agency: true },
  { feature: "AI Co-Pilot, Voice DNA & human delays", free: false, pro: true, agency: true },
  { feature: "Silent Buying-Intent Radar (HOT/WARM)", free: false, pro: true, agency: true },
  { feature: "MX-verified leads & BYOK Email (SMTP)", free: false, pro: true, agency: true },
  { feature: "Paced DM Broadcasts (Meta 24h safe)", free: false, pro: true, agency: true },
  { feature: "Google Sheets, Klaviyo & signed webhooks", free: false, pro: true, agency: true },
  { feature: "Retroactive comment backfill", free: false, pro: false, agency: true },
  { feature: "Token-expiry & failure health alerts", free: false, pro: false, agency: true },
  { feature: "Product carousels, 23h nudges & CSV export", free: false, pro: true, agency: true },
];

const PRICING_FAQS: FaqEntry[] = [
  {
    q: "Why doesn't cylrcDM charge per Active Contact?",
    a: "Other platforms hike your bill every time a Reel goes viral and adds thousands of commenters to your list. On cylrcDM Pro ($9/mo) and Agency ($24/mo), your contact list is unlimited at one flat price.",
  },
  {
    q: "Do I need a credit card to sign up for Free?",
    a: "Nope! Sign up free in seconds and test automations with zero credit card required.",
  },
  {
    q: "Can I upgrade, downgrade, or cancel anytime?",
    a: "Yes — switch plans or cancel in one click anytime, and export 100% of your leads whenever you want.",
  },
  {
    q: "Is cylrcDM officially approved for Instagram?",
    a: "Yes! Every feature connects safely through official Meta-approved Instagram permissions.",
  },
];

export const metadata = buildPageMetadata({
  title: "Pricing Plans from Free to Pro — No Contact Limits",
  description:
    "Compare cylrcDM Free ($0), Pro ($9/mo), and Agency ($24/mo) plans. Unlimited Instagram contacts and Comment-to-DM automations with zero surprise viral bills.",
  path: "/pricing",
  keywords: [
    "cylrcDM pricing",
    "Flat rate Instagram DM automation",
    "ManyChat pricing alternative",
    "Unlimited contacts Instagram automation",
  ],
});

export default function PricingPage() {
  const path = "/pricing";
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildSoftwareAppNode(),
    buildWebPageNode({
      path,
      name: "Pricing Info from Free to Pro | cylrcDM Studio",
      description:
        "Predictable flat-rate Instagram automation plans that never penalize viral growth.",
      hasFaq: true,
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "Pricing", path },
    ]),
    buildFaqNode(path, PRICING_FAQS),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <section className="bg-blueprint-grid border-b border-[#0f0f0f]/15 bg-[#fff100] pb-16 pt-24 sm:pt-28 md:pb-24 md:pt-32">
        <div className="mc-fluid text-center">
          <span className="inline-flex rounded-full bg-[#0f0f0f] px-4 py-1 font-mono text-xs font-bold uppercase text-white">
            {PAID_PLANS_ENABLED ? "Simple Flat-Rate Pricing" : "100% Free Forever"}
          </span>
          <h1 className="heading-balance mx-auto mt-5 max-w-3xl font-display text-[clamp(2.5rem,5.4vw,4.4rem)] font-bold leading-[1.01] tracking-[-0.038em] text-[#0f0f0f]">
            {PAID_PLANS_ENABLED
              ? "Plans that scale when you do."
              : "Every feature unlocked. $0 forever."}
          </h1>
          <p className="mx-auto mt-4 max-w-[52ch] text-base leading-relaxed text-[#222222] sm:text-lg">
            {PAID_PLANS_ENABLED
              ? "Whether 50 people comment on your Reel or 50,000, your monthly bill never spikes."
              : "All automation, AI, inbox, verified lead capture, email, and analytics tools are completely free for everyone — no credit card required."}
          </p>

          {PAID_PLANS_ENABLED ? (
            <div className="mt-10 grid gap-6 text-left sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
              {TIERS.map((tier, idx) => (
                <div
                  key={tier.name}
                  className={`flex flex-col justify-between rounded-[28px] bg-white p-6 text-[#0f0f0f] sm:rounded-[30px] sm:p-7 ${
                    idx === 2 ? "sm:col-span-2 lg:col-span-1" : ""
                  } ${
                    tier.featured
                      ? "border-2 border-[#0f0f0f] shadow-[0_20px_50px_rgba(15,15,15,0.16)]"
                      : "border border-[#0f0f0f]/15"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-2xl font-bold text-[#0f0f0f]">
                        {tier.name}
                      </h2>
                      {tier.featured && (
                        <span className="rounded-full bg-[#fa0cf7] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]">
                          Most Popular
                        </span>
                      )}
                    </div>
                    <p className="mt-4 flex items-baseline gap-1.5">
                      <span className="font-display text-5xl font-bold tabular-nums text-[#0f0f0f]">
                        {tier.price}
                      </span>
                      <span className="font-mono text-xs uppercase text-[#666666]">
                        {tier.cadence}
                      </span>
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">
                      {tier.note}
                    </p>
                    <ul className="mt-6 space-y-3 border-t border-[#0f0f0f]/10 pt-5">
                      {tier.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-sm font-medium text-[#0f0f0f]"
                        >
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#007257]"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <KineticCtaButton
                    href="/login"
                    label={tier.cta}
                    variant={tier.featured ? "obsidian" : "secondary"}
                    className="mt-8 w-full"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="mx-auto mt-10 max-w-2xl rounded-[30px] border-2 border-[#0f0f0f] bg-white p-7 text-left text-[#0f0f0f] shadow-[0_20px_50px_rgba(15,15,15,0.14)] sm:mt-12 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-[#0f0f0f]">
                  Free Forever
                </h2>
                <span className="rounded-full bg-[#0f0f0f] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#fff100]">
                  All Features Included
                </span>
              </div>
              <p className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-6xl font-bold tabular-nums text-[#0f0f0f]">
                  $0
                </span>
                <span className="font-mono text-xs uppercase text-[#666666]">
                  / month · unlimited contacts
                </span>
              </p>
              <ul className="mt-6 grid gap-3 border-t border-[#0f0f0f]/10 pt-6 sm:grid-cols-2">
                {[
                  "Instagram & Facebook Pages",
                  "Comment, Story, Live & Click-to-DM",
                  "Quick + Visual Flow Builder",
                  "AI Co-Pilot & Voice DNA (BYOK)",
                  "Verified Leads & BYOK SMTP",
                  "Live Chat Inbox & Bot Takeover",
                  "DM Broadcasts & QR Links",
                  "CTR & Revenue Analytics",
                ].map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2 text-sm font-medium text-[#0f0f0f]"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#007257]"
                      aria-hidden="true"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <KineticCtaButton
                href="/login"
                label="Start Free Now"
                variant="obsidian"
                className="mt-8 w-full"
              />
            </div>
          )}
        </div>
      </section>

      {PAID_PLANS_ENABLED && (
        <>
          <section className="cv-auto mc-fluid py-16 md:py-24">
            <ViralCostCalculator />
          </section>

          <section className="cv-auto mc-fluid pb-20 md:pb-24">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0f0f0f]">
              Compare plans and features
            </h2>
            <div className="mt-6 overflow-x-auto rounded-[28px] border border-[#0f0f0f]/12 bg-[#f5f5f5]">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#0f0f0f]/12 bg-white font-mono text-xs uppercase text-[#525252]">
                    <th className="p-4 font-bold">Feature</th>
                    <th className="p-4 font-bold">Free ($0)</th>
                    <th className="p-4 font-bold text-[#0f0f0f]">Pro ($9/mo)</th>
                    <th className="p-4 font-bold">Agency ($24/mo)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0f0f0f]/10">
                  {MATRIX_ROWS.map((row) => (
                    <tr key={row.feature}>
                      <td className="p-4 font-semibold text-[#0f0f0f]">
                        {row.feature}
                      </td>
                      {[row.free, row.pro, row.agency].map((cell, i) => (
                        <td key={i} className="p-4 text-[#333333]">
                          {typeof cell === "boolean" ? (
                            cell ? (
                              <Check className="h-4 w-4 text-[#007257]" aria-label="Included" />
                            ) : (
                              <Minus className="h-4 w-4 text-[#999999]" aria-label="Not included" />
                            )
                          ) : (
                            <span className="font-mono text-xs font-bold text-[#0f0f0f]">
                              {cell}
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <section className="mc-obsidian-section py-20">
        <div className="mx-auto max-w-[860px] px-5 md:px-8">
          <h2 className="heading-balance text-center font-display text-3xl font-bold text-white sm:text-4xl">
            Frequently asked questions
          </h2>
          <div className="mt-8 divide-y divide-white/15 border-y border-white/15">
            {PRICING_FAQS.map((f, idx) => (
              <details key={f.q} open={idx === 0} className="group py-5">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-white">
                  <span>{f.q}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 font-mono text-lg text-[#fff100] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-white/75 sm:text-base">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
