import { BarChart3, FolderKanban, ShieldCheck, Users } from "lucide-react";
import { PAID_PLANS_ENABLED } from "@/lib/billingConfig";
import MarketingShell from "@/components/marketing/MarketingShell";
import KineticCtaButton from "@/components/marketing/KineticCtaButton";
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

const AGENCY_PILLARS = [
  {
    title: PAID_PLANS_ENABLED
      ? "Up to 15 Client Accounts for $24/mo"
      : "Multiple Client Accounts, Free",
    detail: PAID_PLANS_ENABLED
      ? "Stop paying separate $45–$145/mo bills for every single client. Manage up to 15 Instagram client accounts under one flat $24/mo Agency plan."
      : "Stop paying separate $45–$145/mo bills for every single client. Manage client Instagram and Facebook accounts from one free workspace.",
    badge: "#fff100",
    icon: Users,
  },
  {
    title: "Client Folders & Winning Playbooks",
    detail:
      "Organize campaigns cleanly by client or launch and roll out proven Comment-to-DM, Follow to DM, and giveaway flows in minutes.",
    badge: "#79ff72",
    icon: FolderKanban,
  },
  {
    title: "Client-Ready Click & Lead Reports",
    detail:
      "Track total sends, link clicks, and captured leads per campaign — then export clean CSV reports your clients will brag about.",
    badge: "#96dae2",
    icon: BarChart3,
  },
  {
    title: "100% Meta-Approved Client Onboarding",
    detail:
      "Clients connect safely through official Instagram permissions — zero password sharing or account lock risks.",
    badge: "#d2b6de",
    icon: ShieldCheck,
  },
];

const AGENCY_FAQS: FaqEntry[] = [
  {
    q: "Can we manage all our clients from one workspace?",
    a: "Yes! Switch effortlessly between up to 15 connected client Instagram accounts while keeping contacts, campaigns, and click reports separated.",
  },
  {
    q: "What happens if a client's Reel goes viral with 100,000 comments?",
    a: PAID_PLANS_ENABLED
      ? "Your $24/mo Agency price stays completely flat — zero contact-tier upgrades or surprise overage charges."
      : "It stays completely free — zero contact-tier upgrades or surprise overage charges.",
  },
  {
    q: "Do we need technical skills to build client campaigns?",
    a: "Zero coding needed! Start from 29 proven templates or build custom flows visually in minutes.",
  },
];

export const metadata = buildPageMetadata({
  title: "Instagram DM Automation for Agencies & Social Media Teams",
  description: PAID_PLANS_ENABLED
    ? "Grow client revenue and reduce your grind. Manage up to 15 client Instagram accounts for a flat $24/mo with unlimited contacts."
    : "Grow client revenue and reduce your grind. Manage client Instagram and Facebook accounts free with unlimited contacts.",
  path: "/agencies",
  keywords: [
    "Instagram DM automation for agencies",
    "Multi account Instagram Comment to DM",
    "Influencer marketing DM attribution",
    "ManyChat for agencies alternative",
  ],
});

export default function AgenciesPage() {
  const path = "/agencies";
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildSoftwareAppNode(),
    buildWebPageNode({
      path,
      name: "cylrcDM for Agencies — Grow Client Revenue, Reduce Your Grind",
      description: PAID_PLANS_ENABLED
        ? "Multi-client Instagram DM automation, click reporting, and flat $24/mo agency pricing."
        : "Multi-client Instagram DM automation, click reporting, and free unlimited contacts.",
      hasFaq: true,
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "For Agencies", path },
    ]),
    buildFaqNode(path, AGENCY_FAQS),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <section className="bg-blueprint-grid border-b border-[#0f0f0f]/15 bg-[#96dae2] pb-16 pt-24 sm:pt-28 md:pb-24 md:pt-32">
        <div className="mc-fluid text-center">
          <span className="inline-flex rounded-full bg-[#0f0f0f] px-4 py-1 font-mono text-xs font-bold uppercase text-white">
            For Agencies, Brands &amp; SM Marketers
          </span>
          <h1 className="heading-balance mx-auto mt-5 max-w-3xl font-display text-[clamp(2.4rem,5vw,4.3rem)] font-bold leading-[1.01] tracking-[-0.038em] text-[#0f0f0f]">
            Grow your revenue. Reduce your grind.
          </h1>
          <p className="mx-auto mt-4 max-w-[54ch] text-base leading-relaxed text-[#1f1f1f] sm:text-lg">
            {PAID_PLANS_ENABLED
              ? "Automate lead capture, sales links, and giveaways across up to 15 client Instagram accounts for one flat $24/mo."
              : "Automate lead capture, sales links, and giveaways across your client Instagram and Facebook accounts — 100% free."}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <KineticCtaButton
              href="/login"
              label="Start Agency Plan"
              variant="obsidian"
            />
            <KineticCtaButton
              href="/pricing"
              label="Compare Plans"
              variant="obsidian-light"
            />
          </div>
        </div>
      </section>

      <section className="mc-fluid py-16 md:py-24">
        <div className="grid gap-6 md:grid-cols-2">
          {AGENCY_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[28px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-8"
              >
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-[#0f0f0f]"
                  style={{ backgroundColor: item.badge }}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-display text-2xl font-bold text-[#0f0f0f]">
                  {item.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mc-obsidian-section py-20">
        <div className="mx-auto max-w-[860px] px-5 md:px-8">
          <h2 className="heading-balance text-center font-display text-3xl font-bold text-white sm:text-4xl">
            Agency FAQs
          </h2>
          <div className="mt-8 divide-y divide-white/15 border-y border-white/15">
            {AGENCY_FAQS.map((f, idx) => (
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
