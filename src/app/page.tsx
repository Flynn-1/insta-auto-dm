import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import LandingHeroDemo from "@/components/landing/LandingHeroDemo";
import MarketingShell from "@/components/marketing/MarketingShell";
import KineticCtaButton from "@/components/marketing/KineticCtaButton";
import StickyFeatureScrollytelling from "@/components/marketing/StickyFeatureScrollytelling";
import SeeItInActionStage from "@/components/marketing/SeeItInActionStage";
import ReelChatOverlayCard, {
  type CreatorVerticalCardData,
} from "@/components/marketing/ReelChatOverlayCard";
import { getFeaturedScenarios } from "@/lib/featuredScenarios";
import {
  DEFAULT_DESCRIPTION,
  buildFaqNode,
  buildOrganizationNode,
  buildPageMetadata,
  buildSoftwareAppNode,
  buildWebPageNode,
  buildWebSiteNode,
  type FaqEntry,
} from "@/lib/seo";

const VERTICAL_PROOF_CARDS: CreatorVerticalCardData[] = [
  {
    vertical: "Coaches & Educators",
    handle: "@notion.mentor · 84K followers",
    metricBadge: "+278% Engagement",
    headline: "Deliver guides, mini-courses, and webinar spots from every Reel comment.",
    commentTrigger: "Comment KIT for my 2026 Creator Kit!",
    dmPreview: "Just sent it! Grab your Kit here →",
    href: "/templates/comment-link",
    surfaceBg: "#96dae2",
  },
  {
    vertical: "Affiliate Creators",
    handle: "@everyday.finds · 140K followers",
    metricBadge: "4.1x More Clicks",
    headline: "Ditch 'link in bio' for visual multi-card product carousels in DMs.",
    commentTrigger: "Comment SETUP for all desk links!",
    dmPreview: "Here are all 4 desk pieces + codes →",
    href: "/templates/affiliate-cards",
    surfaceBg: "#98e891",
  },
  {
    vertical: "Lifestyle & Fitness",
    handle: "@macro.kitchen · 220K followers",
    metricBadge: "+4,900 Followers",
    headline: "Ask viewers to hit Follow first before unlocking your freebie PDF.",
    commentTrigger: "Comment RECIPE for the meal plan!",
    dmPreview: "Thanks for following! Open PDF →",
    href: "/features/follow-gate",
    surfaceBg: "#e1e090",
  },
  {
    vertical: "Agencies & Brands",
    handle: "Up to 15 Client Accounts",
    metricBadge: "$24 / mo Flat",
    headline: "Run winning DM campaigns across your entire client roster at one flat price.",
    commentTrigger: "Comment DROP for VIP early access",
    dmPreview: "VIP25 unlocked · Tap to shop →",
    href: "/agencies",
    surfaceBg: "#d2b6de",
  },
];

const BEFORE_ITEMS = [
  "Copy-pasting the same reply 417 times.",
  "Losing hot leads in endless DMs.",
  "Missed sales while you sleep or film.",
  "Every comment, follow, and DM buries you deeper.",
];

const AFTER_ITEMS = [
  "Instant DM links the second someone comments.",
  "Follow to DM turns viewers into loyal fans.",
  "Replies run 24/7 so you can actually log off.",
  "Flat predictable pricing — zero contact-limit bills.",
];

const ONBOARDING_STEPS = [
  {
    num: "01",
    badgeBg: "#fff100",
    title: "Step 1: Sign up for free",
    detail:
      "Create your account in seconds — no credit card required and zero coding needed.",
  },
  {
    num: "02",
    badgeBg: "#79ff72",
    title: "Step 2: Connect your Instagram",
    detail:
      "Link your Instagram Creator or Business account safely through official Meta login.",
  },
  {
    num: "03",
    badgeBg: "#fa0cf7",
    title: "Step 3: Go live in minutes",
    detail:
      "Pick a ready-made template or choose a Reel, type your keyword, and watch DMs roll out automatically.",
  },
];

const PRICING_TIERS = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    note: "Everything you need to launch your first automated Instagram DMs.",
    features: [
      "1 Instagram Creator or Business account",
      "Comment-to-DM & Story reply triggers",
      "Typo-safe keyword matching",
      "29 plug-and-play templates",
    ],
    cta: "Start Free",
    featured: false,
  },
  {
    name: "Pro",
    price: "$9",
    cadence: "/ month",
    note: "Unlimited contacts — zero surprise price hikes when a Reel goes viral.",
    features: [
      "Up to 3 Instagram accounts",
      "Follow to DM (ask to follow first)",
      "Product carousels & click tracking",
      "Automatic 23h follow-up reminders",
    ],
    cta: "Get Pro",
    featured: true,
  },
  {
    name: "Agency",
    price: "$24",
    cadence: "/ month",
    note: "Built for marketers, brands, and agencies managing client rosters.",
    features: [
      "Up to 15 Instagram client accounts",
      "Client folders & shared playbooks",
      "Lead capture & 1-click CSV export",
      "Priority onboarding support",
    ],
    cta: "Get Agency",
    featured: false,
  },
];

const FAQS: FaqEntry[] = [
  {
    q: "Will using AutoDM get my Instagram account locked or shadowbanned?",
    a: "Not at all! AutoDM connects exclusively through official Meta-approved Instagram permissions — zero password sharing, zero shady bots, and 100% compliant with Instagram's messaging rules.",
  },
  {
    q: "What are the main ways creators use AutoDM?",
    a: "Creators, coaches, eCommerce shops, and agencies use AutoDM to send links from Reel comments, grow followers before unlocking freebies, drop VIP coupons from Story replies, collect emails in chat, and run giveaways 24/7.",
  },
  {
    q: "Will automated messages sound like a robot, or can they match my voice?",
    a: "It's 100% your voice! Write casual slang, emojis, jokes, and rotating comment replies so every conversation feels just like you typed it personally.",
  },
  {
    q: "How is AutoDM different from ManyChat?",
    a: "ManyChat charges based on how many people are in your contact list — so one viral Reel can jump your monthly bill past $145/mo. AutoDM gives you unlimited contacts for a flat $9/mo.",
  },
  {
    q: "Do I need to know how to code to set up automations?",
    a: "Zero coding needed! Pick one of our 29 ready-to-launch templates, swap in your keyword and link, preview it live on screen, and hit Publish in under 60 seconds.",
  },
];

export const metadata = buildPageMetadata({
  title: "Instagram DM Automation Made Easy",
  description: DEFAULT_DESCRIPTION,
  path: "/",
});

export default function LandingPage() {
  const featuredScenarios = getFeaturedScenarios();
  const jsonLdNodes = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildSoftwareAppNode(),
    buildWebPageNode({
      path: "/",
      name: "AutoDM Studio — Instagram DM Automation Made Easy",
      description: DEFAULT_DESCRIPTION,
      hasFaq: true,
    }),
    buildFaqNode("/", FAQS),
  ];

  return (
    <MarketingShell jsonLdNodes={jsonLdNodes}>
      {/* 1. Full-Bleed Edge-to-Edge Obsidian Hero Frame Under Floating Frosted Navbar */}
      <section className="bg-blueprint-grid-dark w-full overflow-hidden rounded-b-[28px] bg-[#0f0f0f] pb-12 pt-24 text-white sm:rounded-b-[40px] sm:pb-16 sm:pt-28 md:pb-24 md:pt-32">
        <div className="mc-fluid">
          <div className="mx-auto max-w-[1040px] text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.04em] text-[#fff100] sm:px-4 sm:py-1.5 sm:text-xs">
              Official Meta Partner API · Instagram Automation
            </span>

            <h1 className="heading-balance mt-5 font-display text-[clamp(2.35rem,6.8vw,5.8rem)] font-bold leading-[0.97] tracking-[-0.04em] text-white sm:mt-6">
              Social smarter,
              <br />
              not harder.
            </h1>

            <p className="mx-auto mt-6 max-w-[58ch] text-base leading-relaxed text-white/80 sm:text-lg md:text-xl">
              Turn every Instagram comment, Story reply, and new follow into instant conversations that grow your audience and sell while you sleep.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-3.5">
              <KineticCtaButton
                href="/login"
                label="Get Started Free"
                variant="pink"
                size="lg"
                className="w-full min-[460px]:w-auto"
              />
              <a
                href="#live-stage"
                className="kinetic-cta inline-flex min-h-[50px] w-full items-center justify-center whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0f0f0f] sm:min-h-[52px] sm:px-7 min-[460px]:w-auto"
              >
                Try Live Flow ↓
              </a>
            </div>
          </div>

          {/* Interactive Flow + Phone Inbox Playground */}
          <div id="live-stage" className="mt-12 md:mt-16">
            <LandingHeroDemo />
          </div>
        </div>
      </section>

      {/* 2. Creator Proof Cards ("❤️'d by creators, marketers & brands") */}
      <section
        aria-labelledby="verticals-heading"
        className="cv-auto mc-fluid py-16 md:py-24"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#666666]">
              Loved by Creators, Coaches &amp; Brands
            </p>
            <h2
              id="verticals-heading"
              className="heading-balance mt-2 font-display text-[clamp(2rem,3.8vw,3.2rem)] font-bold leading-[1.05] tracking-[-0.035em] text-[#0f0f0f]"
            >
              Effortless engagement, big results.
            </h2>
          </div>
          <Link
            href="/creators"
            className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0f0f0f] underline decoration-2 underline-offset-4 hover:opacity-70"
          >
            <span>See Creator Stories</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VERTICAL_PROOF_CARDS.map((card) => (
            <ReelChatOverlayCard key={card.vertical} card={card} />
          ))}
        </div>
      </section>

      {/* 3. Dynamic Color-Morphing 4-Chapter Scrollytelling */}
      <StickyFeatureScrollytelling />

      {/* 4. Manychat Signature Tall Split "Your inbox: a before & after" */}
      <section
        id="before-after"
        className="cv-auto mc-fluid py-20 md:py-28"
      >
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="heading-balance font-display text-[clamp(2.2rem,4.5vw,3.8rem)] font-bold leading-[1.02] tracking-[-0.035em] text-[#0f0f0f]">
            Your inbox: a before &amp; after
          </h2>
          <p className="mt-3 text-base text-[#525252] sm:text-lg">
            More messages, less mess.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:mt-12 md:grid-cols-2">
          {/* BEFORE Card (#f5f5f5 Stone + #0f0f0f Ink) */}
          <div className="flex flex-col justify-between rounded-[26px] bg-[#f5f5f5] p-6 text-[#0f0f0f] sm:rounded-[32px] sm:p-9 md:min-h-[500px]">
            <div>
              <div className="text-center">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#666666]">
                  Before AutoDM:
                </span>
                <h3 className="heading-balance mt-3 font-display text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.04] tracking-[-0.03em]">
                  All work
                  <br />
                  and no play
                </h3>
              </div>

              <ul className="mt-10 divide-y divide-[#0f0f0f]/12 border-y border-[#0f0f0f]/12">
                {BEFORE_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex min-h-[54px] items-center justify-between gap-4 py-3 font-mono text-xs uppercase tracking-[0.02em] text-[#0f0f0f]"
                  >
                    <span>{item}</span>
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#0f0f0f]/25 bg-white text-[#c81e1e]">
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <KineticCtaButton
              href="/login"
              label="Get Started"
              variant="obsidian"
              className="mt-8 w-full"
            />
          </div>

          {/* AFTER Card (#007257 Deep Kelp Green + #fff100 Yellow CTA) */}
          <div className="flex flex-col justify-between rounded-[26px] bg-[#007257] p-6 text-white sm:rounded-[32px] sm:p-9 md:min-h-[500px]">
            <div>
              <div className="text-center">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#98e891]">
                  After AutoDM:
                </span>
                <h3 className="heading-balance mt-3 font-display text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.04] tracking-[-0.03em] text-white">
                  Less grind and
                  <br />
                  more pay
                </h3>
              </div>

              <ul className="mt-10 divide-y divide-white/20 border-y border-white/20">
                {AFTER_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex min-h-[54px] items-center justify-between gap-4 py-3 font-mono text-xs uppercase tracking-[0.02em] text-white"
                  >
                    <span>{item}</span>
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#79ff72] text-[#0f0f0f]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <KineticCtaButton
              href="/login"
              label="Get Started"
              variant="yellow"
              className="mt-8 w-full"
            />
          </div>
        </div>
      </section>

      {/* 5. Interactive 5-Scenario "See It In Action" Stage */}
      <SeeItInActionStage scenarios={featuredScenarios} />

      {/* 6. 3 Simple Steps */}
      <section
        id="how-it-works"
        className="cv-auto bg-blueprint-grid border-y border-[#0f0f0f]/10 bg-[#f5f5f5] py-20 md:py-24"
      >
        <div className="mc-fluid">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="heading-balance font-display text-[clamp(2rem,4vw,3.3rem)] font-bold leading-[1.05] tracking-[-0.035em] text-[#0f0f0f]">
              Get up and running in 3 simple steps
            </h2>
          </div>

          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {ONBOARDING_STEPS.map((step) => (
              <li
                key={step.num}
                className="flex flex-col justify-between rounded-[28px] border border-[#0f0f0f]/10 bg-white p-7 shadow-xs"
              >
                <div>
                  <span
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl font-mono text-sm font-bold text-[#0f0f0f]"
                    style={{ backgroundColor: step.badgeBg }}
                  >
                    {step.num}
                  </span>
                  <h3 className="mt-5 font-display text-xl font-bold text-[#0f0f0f]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
            <KineticCtaButton
              href="/login"
              label="Get Started Free"
              variant="obsidian"
            />
            <KineticCtaButton
              href="/pricing"
              label="See Plans"
              variant="secondary"
            />
          </div>
        </div>
      </section>

      {/* 7. Flat-Rate Pricing Preview */}
      <section
        id="pricing"
        className="cv-auto mc-fluid py-20 md:py-24"
      >
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex rounded-full bg-[#fff100] px-3.5 py-1 font-mono text-xs font-bold uppercase text-[#0f0f0f]">
              Zero Viral Contact Tax
            </span>
            <h2 className="heading-balance mt-3 font-display text-[clamp(2rem,3.8vw,3.2rem)] font-bold leading-[1.06] tracking-[-0.035em] text-[#0f0f0f]">
              Plans that stay flat when you blow up.
            </h2>
          </div>
          <div className="flex flex-wrap gap-4 font-mono text-xs font-bold uppercase">
            <Link
              href="/pricing#calculator"
              className="inline-flex min-h-[44px] items-center gap-1 text-[#0f0f0f] underline decoration-2 underline-offset-4 hover:opacity-70"
            >
              <span>Savings Calculator</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/compare/manychat-alternative"
              className="inline-flex min-h-[44px] items-center gap-1 text-[#0f0f0f] underline decoration-2 underline-offset-4 hover:opacity-70"
            >
              <span>Compare vs ManyChat</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PRICING_TIERS.map((tier, idx) => (
            <div
              key={tier.name}
              className={`flex flex-col justify-between rounded-[28px] p-6 sm:p-7 ${
                idx === 2 ? "sm:col-span-2 lg:col-span-1" : ""
              } ${
                tier.featured
                  ? "border-2 border-[#0f0f0f] bg-[#fff100]/20 shadow-[0_18px_40px_rgba(15,15,15,0.08)]"
                  : "border border-[#0f0f0f]/12 bg-[#f5f5f5]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-2xl font-bold text-[#0f0f0f]">
                    {tier.name}
                  </h3>
                  {tier.featured && (
                    <span className="rounded-full bg-[#0f0f0f] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#fff100]">
                      Most Popular
                    </span>
                  )}
                </div>
                <p className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-bold tabular-nums text-[#0f0f0f]">
                    {tier.price}
                  </span>
                  <span className="font-mono text-xs uppercase text-[#525252]">
                    {tier.cadence}
                  </span>
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-[#333333]">
                  {tier.note}
                </p>
                <ul className="mt-6 space-y-3 border-t border-[#0f0f0f]/12 pt-5">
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
      </section>

      {/* 8. Pitch-Black Obsidian FAQ Section (Manychat Section #11) */}
      <section id="faq" className="cv-auto mc-obsidian-section py-20 md:py-28">
        <div className="mx-auto max-w-[860px] px-5 md:px-8">
          <h2 className="heading-balance text-center font-display text-[clamp(2rem,4vw,3.3rem)] font-bold leading-[1.05] tracking-[-0.035em] text-white">
            Frequently asked questions
          </h2>
          <div className="mt-10 divide-y divide-white/15 border-y border-white/15">
            {FAQS.map((item, idx) => (
              <details key={item.q} open={idx === 0} className="group py-5">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-white">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 font-mono text-lg text-[#fff100] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
