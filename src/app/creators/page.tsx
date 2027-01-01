import MarketingShell from "@/components/marketing/MarketingShell";
import KineticCtaButton from "@/components/marketing/KineticCtaButton";
import SeeItInActionStage from "@/components/marketing/SeeItInActionStage";
import ReelChatOverlayCard, {
  type CreatorVerticalCardData,
} from "@/components/marketing/ReelChatOverlayCard";
import { getFeaturedScenarios } from "@/lib/featuredScenarios";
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

const CREATOR_CARDS: CreatorVerticalCardData[] = [
  {
    vertical: "Educators & Coaches",
    handle: "@notion.mentor · 84K followers",
    metricBadge: "+278% Opt-Ins",
    headline: "Deliver Notion kits, workshops, and course waitlists from every Reel.",
    commentTrigger: "Comment CLASS for the free mini-course",
    dmPreview: "Unlocked! Watch Lesson 1 right here →",
    href: "/templates/course-launch",
    surfaceBg: "#96dae2",
  },
  {
    vertical: "Affiliate & LTK Creators",
    handle: "@everyday.finds · 140K followers",
    metricBadge: "4.1x Affiliate Clicks",
    headline: "Send multi-card Amazon & affiliate product lineups with photos.",
    commentTrigger: "Comment DESK for all setup links!",
    dmPreview: "Here are all 4 desk pieces + codes →",
    href: "/templates/affiliate-cards",
    surfaceBg: "#98e891",
  },
  {
    vertical: "Fitness & Recipe Creators",
    handle: "@macro.kitchen · 220K followers",
    metricBadge: "+4,900 Followers",
    headline: "Ask viewers to follow first before dropping macro PDFs and meal plans.",
    commentTrigger: "Comment PROTEIN for the PDF!",
    dmPreview: "Thanks for following! Open Meal Plan →",
    href: "/templates/follow-gate",
    surfaceBg: "#e1e090",
  },
  {
    vertical: "YouTubers & Podcasters",
    handle: "@deepwork.pod · 65K followers",
    metricBadge: "0% Bio Drop-Off",
    headline: "Turn short Reel clips straight into full-episode YouTube subscribers.",
    commentTrigger: "Comment EP42 for the full interview",
    dmPreview: "Tap to watch Episode 42 on YouTube →",
    href: "/templates/grow-youtube",
    surfaceBg: "#d2b6de",
  },
];

const CREATOR_FAQS: FaqEntry[] = [
  {
    q: "Do I need 10,000 followers to use cylrcDM?",
    a: "Not at all! Any free Instagram Creator or Business account — whether you have 100 followers or 1,000,000 — can connect and automate DMs right away.",
  },
  {
    q: "Will automated DMs sound like my real voice?",
    a: "100%. Write in your exact tone, slang, emojis, and rotating comment replies so fans feel like they're messaging directly with you.",
  },
  {
    q: "Do I need to know how to code?",
    a: "Zero coding required! Pick a Reel, choose your keyword, paste your link, and go live in under 60 seconds.",
  },
];

export const metadata = buildPageMetadata({
  title: "Instagram DM Automation for Creators, Coaches & Influencers",
  description:
    "Effortless engagement and big results for creators. Auto-DM affiliate links, course freebies, and Follow to DM rewards without living in your inbox.",
  path: "/creators",
  keywords: [
    "Instagram DM automation for creators",
    "Affiliate link Auto DM Instagram",
    "Creator Comment to DM tool",
  ],
});

export default function CreatorsPage() {
  const path = "/creators";
  const featuredScenarios = getFeaturedScenarios();
  const jsonLd = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildSoftwareAppNode(),
    buildWebPageNode({
      path,
      name: "cylrcDM for Creators — Effortless Engagement, Big Results",
      description:
        "Instagram Comment-to-DM, Follow to DM, and Story automation built for creators.",
      hasFaq: true,
    }),
    buildBreadcrumbNode(path, [
      { name: "Home", path: "/" },
      { name: "For Creators", path },
    ]),
    buildFaqNode(path, CREATOR_FAQS),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLd}>
      <section className="bg-blueprint-grid border-b border-[#0f0f0f]/15 bg-[#d2b6de] pb-16 pt-24 sm:pt-28 md:pb-24 md:pt-32">
        <div className="mc-fluid text-center">
          <span className="inline-flex rounded-full bg-[#0f0f0f] px-4 py-1 font-mono text-xs font-bold uppercase text-white">
            For Creators, Coaches &amp; Influencers
          </span>
          <h1 className="heading-balance mx-auto mt-5 max-w-3xl font-display text-[clamp(2.4rem,5vw,4.3rem)] font-bold leading-[1.01] tracking-[-0.038em] text-[#0f0f0f]">
            Effortless engagement, big results.
          </h1>
          <p className="mx-auto mt-4 max-w-[54ch] text-base leading-relaxed text-[#222222] sm:text-lg">
            Turn every comment, Story reply, and new follow into affiliate sales, course sign-ups, and email subscribers — without being glued to your phone.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <KineticCtaButton
              href="/login"
              label="Get Started Free"
              variant="obsidian"
            />
            <KineticCtaButton
              href="/templates"
              label="See Creator Playbooks"
              variant="obsidian-light"
            />
          </div>
        </div>
      </section>

      <section className="mc-fluid pt-16 md:pt-22">
        <h2 className="font-display text-3xl font-bold tracking-tight text-[#0f0f0f]">
          How creators turn Reels into revenue
        </h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CREATOR_CARDS.map((card) => (
            <ReelChatOverlayCard key={card.vertical} card={card} />
          ))}
        </div>
      </section>

      <SeeItInActionStage scenarios={featuredScenarios} />

      <section className="mc-obsidian-section py-20">
        <div className="mx-auto max-w-[860px] px-5 md:px-8">
          <h2 className="heading-balance text-center font-display text-3xl font-bold text-white sm:text-4xl">
            Creator FAQs
          </h2>
          <div className="mt-8 divide-y divide-white/15 border-y border-white/15">
            {CREATOR_FAQS.map((f, idx) => (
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
