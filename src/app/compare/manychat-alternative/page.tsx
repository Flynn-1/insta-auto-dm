import MarketingShell from "@/components/marketing/MarketingShell";
import { PAID_PLANS_ENABLED } from "@/lib/billingConfig";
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

const COMPARE_ROWS = [
  {
    dimension: "Monthly pricing",
    autodm: PAID_PLANS_ENABLED
      ? "Flat $9/mo — Unlimited Contacts"
      : "100% Free — Unlimited Contacts",
    manychat: "Scales by Active Contacts ($15 → $435+/mo)",
  },
  {
    dimension: "What happens when a Reel goes viral?",
    autodm: PAID_PLANS_ENABLED ? "Price stays $9/mo flat" : "Still $0 forever",
    manychat: "Auto-upgrades your contact billing tier",
  },
  {
    dimension: "Official Meta-approved Instagram login",
    autodm: "Yes — 100% account safe",
    manychat: "Yes — Official Meta Partner",
  },
  {
    dimension: "Comment-to-DM & Story reply triggers",
    autodm: "Included on all plans",
    manychat: "Included (capped on Free)",
  },
  {
    dimension: "Follow to DM (ask to follow first)",
    autodm: PAID_PLANS_ENABLED ? "Included on Pro ($9/mo)" : "Included free",
    manychat: "Included",
  },
  {
    dimension: "23-hour unclicked link reminders",
    autodm: "1-click toggle",
    manychat: "Manual multi-step flow setup",
  },
  {
    dimension: "Swipeable product carousels",
    autodm: "Included",
    manychat: "Included",
  },
  {
    dimension: "Agency plan for 15 client accounts",
    autodm: PAID_PLANS_ENABLED ? "$24/mo total flat" : "$0 free forever",
    manychat: "Separate subscription per client workspace",
  },
];

const COMPARE_FAQS: FaqEntry[] = [
  {
    q: "Why do Instagram creators switch from ManyChat to cylrcDM?",
    a: PAID_PLANS_ENABLED
      ? "Creators love Comment-to-DM, Follow to DM, and Story automations — not surprise $145/mo bills because past Reel commenters piled up in a contact list. cylrcDM is laser-focused on Instagram at a flat $9/mo."
      : "Creators love Comment-to-DM, Follow to DM, and Story automations — not surprise $145/mo bills because past Reel commenters piled up in a contact list. cylrcDM is 100% free with unlimited contacts.",
  },
  {
    q: "How fast can I switch?",
    a: "Under 3 minutes! Connect your Instagram account, pick one of our 29 ready-made templates, and go live immediately.",
  },
  {
    q: "Does cylrcDM include all the popular Instagram templates?",
    a: "Yes — all 29 templates including Auto-DM Links, Follow First Freebies, Story VIP Coupons, Product Carousels, Quizzes, and Giveaways.",
  },
];

export const metadata = buildPageMetadata({
  title: PAID_PLANS_ENABLED
    ? "Best ManyChat Alternative for Instagram — Flat $9/mo Unlimited Contacts"
    : "Best Free ManyChat Alternative for Instagram — Unlimited Contacts",
  description: PAID_PLANS_ENABLED
    ? "Compare cylrcDM vs ManyChat for Instagram Comment-to-DM, Follow to DM, and Story automation. Unlimited contacts for a flat $9/mo with zero viral overages."
    : "Compare cylrcDM vs ManyChat for Instagram Comment-to-DM, Follow to DM, and Story automation. 100% free with unlimited contacts and zero viral overages.",
  path: "/compare/manychat-alternative",
  keywords: [
    "ManyChat alternative",
    "Cheaper alternative to ManyChat for Instagram",
    "ManyChat vs cylrcDM",
    "Unlimited contacts Instagram DM automation",
  ],
});

export default function ManychatAlternativePage() {
  const path = "/compare/manychat-alternative";
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildSoftwareAppNode(),
    buildWebPageNode({
      path,
      name: "cylrcDM vs ManyChat — Flat-Rate Instagram Automation Comparison",
      description:
        "Compare Instagram DM features, templates, and unlimited-contact flat pricing.",
      hasFaq: true,
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "ManyChat Alternative", path },
    ]),
    buildFaqNode(path, COMPARE_FAQS),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <section className="bg-blueprint-grid border-b border-[#0f0f0f]/15 bg-[#98e891] pb-16 pt-24 sm:pt-28 md:pb-24 md:pt-32">
        <div className="mc-fluid text-center">
          <span className="inline-flex rounded-full bg-[#0f0f0f] px-4 py-1 font-mono text-xs font-bold uppercase text-white">
            Side-by-Side Comparison
          </span>
          <h1 className="heading-balance mx-auto mt-5 max-w-4xl font-display text-[clamp(2.4rem,5vw,4.3rem)] font-bold leading-[1.01] tracking-[-0.038em] text-[#0f0f0f]">
            All the Instagram DM magic. Zero contact-limit bills.
          </h1>
          <p className="mx-auto mt-4 max-w-[56ch] text-base leading-relaxed text-[#1f1f1f] sm:text-lg">
            Built 100% for Instagram creators, coaches, and agencies who want Comment-to-DM, Follow to DM, and Story funnels without escalating monthly tiers.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <KineticCtaButton
              href="/login"
              label="Switch Free in 3 Mins"
              variant="obsidian"
            />
            <KineticCtaButton
              href="/templates"
              label="See 29 IG Templates"
              variant="obsidian-light"
            />
          </div>
        </div>
      </section>

      <section className="mc-fluid py-16 md:py-22">
        <h2 className="font-display text-3xl font-bold tracking-tight text-[#0f0f0f]">
          How cylrcDM stacks up
        </h2>
        <div className="mt-6 overflow-x-auto rounded-[28px] border border-[#0f0f0f]/12 bg-[#f5f5f5]">
          <table className="w-full min-w-[620px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#0f0f0f]/12 bg-white font-mono text-xs uppercase text-[#525252]">
                <th className="p-4 font-bold">What Matters</th>
                <th className="p-4 font-bold text-[#007257]">cylrcDM</th>
                <th className="p-4 font-bold">ManyChat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0f0f0f]/10">
              {COMPARE_ROWS.map((r) => (
                <tr key={r.dimension}>
                  <td className="p-4 font-semibold text-[#0f0f0f]">
                    {r.dimension}
                  </td>
                  <td className="p-4 font-bold text-[#007257]">{r.autodm}</td>
                  <td className="p-4 text-[#444444]">{r.manychat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="cv-auto mc-fluid pb-20 md:pb-24">
        <ViralCostCalculator />
      </section>

      <section className="mc-obsidian-section py-20">
        <div className="mx-auto max-w-[860px] px-5 md:px-8">
          <h2 className="heading-balance text-center font-display text-3xl font-bold text-white sm:text-4xl">
            Switching FAQs
          </h2>
          <div className="mt-8 divide-y divide-white/15 border-y border-white/15">
            {COMPARE_FAQS.map((f, idx) => (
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
