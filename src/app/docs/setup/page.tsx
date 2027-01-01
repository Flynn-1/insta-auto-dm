import Link from "next/link";
import MarketingShell from "@/components/marketing/MarketingShell";
import KineticCtaButton from "@/components/marketing/KineticCtaButton";
import {
  buildBreadcrumbNode,
  buildFaqNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildWebPageNode,
  buildWebSiteNode,
  type FaqEntry,
} from "@/lib/seo";

const HOW_TO_STEPS = [
  {
    step: "01",
    badge: "#fff100",
    title: "Create your free cylrcDM account",
    detail:
      "Sign up in seconds with your email — zero credit card required and no technical skills needed.",
  },
  {
    step: "02",
    badge: "#79ff72",
    title: "Connect your Instagram Creator or Business account",
    detail:
      "Log in safely through official Meta Instagram permissions in one click. You never share your Instagram password.",
  },
  {
    step: "03",
    badge: "#96dae2",
    title: "Pick a Reel or start from a template",
    detail:
      "Choose from 29 proven templates — Comment-to-DM links, Follow to DM freebies, Story coupons, or giveaways — and customize your message.",
  },
  {
    step: "04",
    badge: "#fa0cf7",
    title: "Hit Publish and watch DMs convert 24/7",
    detail:
      "Preview your conversation on the live phone simulator, turn it on, and track clicks and new leads automatically.",
  },
];

const SETUP_FAQS: FaqEntry[] = [
  {
    q: "Do I need a Facebook Page connected to my Instagram?",
    a: "Nope! Connect your Instagram Creator or Business account directly in one click without needing a Facebook Page.",
  },
  {
    q: "What if I currently have a Personal Instagram account?",
    a: "Switching to a free Creator or Business account takes 30 seconds inside Instagram Settings → Account type and tools.",
  },
  {
    q: "How fast can I launch my first Comment-to-DM?",
    a: "Most creators connect their account, pick a template, and send their first live automated DM in under 3 minutes.",
  },
];

export const metadata = buildPageMetadata({
  title: "How to Use cylrcDM — Go Live on Instagram in 3 Minutes",
  description:
    "Learn how to connect your Instagram account, pick a template, and launch Comment-to-DM and Follow to DM automations in minutes.",
  path: "/docs/setup",
  keywords: [
    "How to set up Instagram Auto DM",
    "Comment to DM Instagram tutorial",
    "How to automate Instagram DMs",
  ],
});

export default function HowToStartPage() {
  const path = "/docs/setup";
  const howToNode = {
    "@type": "HowTo",
    name: "How to Set Up Instagram Comment-to-DM Automation",
    step: HOW_TO_STEPS.map((s, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      name: s.title,
      text: s.detail,
    })),
  };

  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildWebPageNode({
      path,
      name: "How to Use cylrcDM | Quick-Start Resources",
      description:
        "Step-by-step guide to launching your first Instagram DM automation in 3 minutes.",
      hasFaq: true,
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "How To", path },
    ]),
    howToNode,
    buildFaqNode(path, SETUP_FAQS),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <section className="bg-blueprint-grid border-b border-[#0f0f0f]/15 bg-[#98e891] pb-16 pt-24 sm:pt-28 md:pb-22 md:pt-32">
        <div className="mc-fluid">
          <span className="inline-flex rounded-full bg-[#0f0f0f] px-4 py-1 font-mono text-xs font-bold uppercase text-white">
            How To Resources
          </span>
          <h1 className="heading-balance mt-5 font-display text-[clamp(2.3rem,5vw,4rem)] font-bold leading-[1.02] tracking-[-0.035em] text-[#0f0f0f]">
            Go from sign-up to live DMs in 3 minutes.
          </h1>
          <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-[#222222] sm:text-lg">
            No coding, no complicated flowcharts required. Follow these 4 steps to put your Instagram engagement on autopilot.
          </p>
          <div className="mt-8 flex flex-wrap gap-3.5">
            <KineticCtaButton
              href="/login"
              label="Get Started Free"
              variant="obsidian"
            />
            <Link
              href="/templates"
              className="kinetic-cta inline-flex min-h-[50px] items-center justify-center whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100] sm:min-h-[52px] sm:px-7"
            >
              Browse 29 Templates
            </Link>
          </div>
        </div>
      </section>

      <section className="mc-fluid grid gap-6 py-16 sm:grid-cols-2 lg:grid-cols-4 md:py-22">
        {HOW_TO_STEPS.map((item) => (
          <article
            key={item.step}
            className="rounded-[28px] border border-[#0f0f0f]/12 bg-[#f5f5f5] p-7"
          >
            <span
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl font-mono text-sm font-bold text-[#0f0f0f]"
              style={{ backgroundColor: item.badge }}
            >
              {item.step}
            </span>
            <h2 className="mt-5 font-display text-2xl font-bold text-[#0f0f0f]">
              {item.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">
              {item.detail}
            </p>
          </article>
        ))}
      </section>

      <section className="mc-obsidian-section py-20">
        <div className="mx-auto max-w-[860px] px-5 md:px-8">
          <h2 className="heading-balance text-center font-display text-3xl font-bold text-white sm:text-4xl">
            Getting started FAQs
          </h2>
          <div className="mt-8 divide-y divide-white/15 border-y border-white/15">
            {SETUP_FAQS.map((f, idx) => (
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
