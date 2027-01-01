import MarketingShell from "@/components/marketing/MarketingShell";
import { PAID_PLANS_ENABLED } from "@/lib/billingConfig";
import TemplatesBrowser from "@/components/marketing/TemplatesBrowser";
import {
  buildBreadcrumbNode,
  buildFaqNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildWebPageNode,
  buildWebSiteNode,
  type FaqEntry,
} from "@/lib/seo";

const TEMPLATE_HUB_FAQS: FaqEntry[] = [
  {
    q: "Are all 29 Instagram templates included for free?",
    a: PAID_PLANS_ENABLED
      ? "Yes! Every template is unlocked across Free ($0), Pro ($9/mo), and Agency ($24/mo) — customize the words, emojis, and links before publishing."
      : "Yes! Every template is 100% free and unlocked for everyone — customize the words, emojis, and links before publishing.",
  },
  {
    q: "What is the difference between Quick Setup and Flow Builder templates?",
    a: "Quick Setup templates launch 3-step Comment, Story, or DM replies in under 60 seconds. Flow Builder templates let you add multi-step questions, quizzes, email collection, and 23-hour reminders.",
  },
  {
    q: "Are these templates safe for my Instagram account?",
    a: "100% safe. Every automation runs through official Meta-approved Instagram permissions.",
  },
];

export const metadata = buildPageMetadata({
  title: "29 Free Instagram Auto-DM & Comment-to-DM Templates",
  description:
    "Browse 29 plug-and-play Instagram templates for Comment-to-DM links, Follow to DM freebies, Story coupons, IG Live offers, giveaways, and email capture.",
  path: "/templates",
  keywords: [
    "Instagram DM templates",
    "Comment to DM templates",
    "Follow to DM template",
    "Instagram giveaway DM automation",
  ],
});

export default function TemplatesHubPage() {
  const path = "/templates";
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildWebPageNode({
      path,
      name: "29 Free Instagram Auto-DM & Comment-to-DM Templates",
      description:
        "Filterable library of 29 plug-and-play Instagram automation templates.",
      hasFaq: true,
      type: "CollectionPage",
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "Templates", path },
    ]),
    buildFaqNode(path, TEMPLATE_HUB_FAQS),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <section className="bg-blueprint-grid border-b border-[#0f0f0f]/15 bg-[#e1e090] pb-14 pt-24 sm:pt-28 md:pb-22 md:pt-32">
        <div className="mc-fluid">
          <span className="inline-flex rounded-full bg-[#0f0f0f] px-4 py-1 font-mono text-xs font-bold uppercase text-white">
            Start With a Template · 29 Playbooks
          </span>
          <h1 className="heading-balance mt-5 max-w-3xl font-display text-[clamp(2.3rem,5vw,4.1rem)] font-bold leading-[1.01] tracking-[-0.038em] text-[#0f0f0f]">
            Launch proven Instagram DM funnels in 60 seconds.
          </h1>
          <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-[#222222] sm:text-lg">
            Pick a Reel comment trigger, Follow Check, Story coupon, or giveaway below — customize your link and go live in minutes.
          </p>
        </div>
      </section>

      <section className="mc-fluid py-12 md:py-16">
        <TemplatesBrowser />
      </section>

      <section className="mc-obsidian-section py-20">
        <div className="mx-auto max-w-[860px] px-5 md:px-8">
          <h2 className="heading-balance text-center font-display text-3xl font-bold text-white sm:text-4xl">
            Template FAQs
          </h2>
          <div className="mt-8 divide-y divide-white/15 border-y border-white/15">
            {TEMPLATE_HUB_FAQS.map((f, idx) => (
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
