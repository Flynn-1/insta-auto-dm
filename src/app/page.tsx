import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  Flame,
  Globe,
  Mail,
  Megaphone,
  MessageSquare,
  Shield,
  ShieldCheck,
  Users,
  Webhook,
  Workflow,
  X,
} from "lucide-react";
import LandingHeroDemo from "@/components/landing/LandingHeroDemo";
import MarketingShell from "@/components/marketing/MarketingShell";
import KineticCtaButton from "@/components/marketing/KineticCtaButton";
import StickyFeatureScrollytelling from "@/components/marketing/StickyFeatureScrollytelling";
import SeeItInActionStage from "@/components/marketing/SeeItInActionStage";
import ReelChatOverlayCard, {
  type CreatorVerticalCardData,
} from "@/components/marketing/ReelChatOverlayCard";
import { PAID_PLANS_ENABLED } from "@/lib/billingConfig";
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
    metricBadge: PAID_PLANS_ENABLED ? "$24 / mo Flat" : "$0 / mo Forever",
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

const PLATFORM_CAPABILITIES = [
  {
    icon: Bot,
    badge: "Exclusive",
    badgeBg: "#fff100",
    title: "AI Co-Pilot & Creator Voice DNA",
    description:
      "Connect your own OpenAI, Gemini, Claude, Groq, or OpenRouter key. Extract your Voice DNA from real past replies, add adaptive human typing delays (30–45s active / 1–2m opener), casual texting style, and prompt-injection defense without interrupting your keyword flows.",
    href: "/login",
  },
  {
    icon: Flame,
    badge: "Exclusive",
    badgeBg: "#79ff72",
    title: "Silent Buying-Intent Radar",
    description:
      "Every AI-handled DM, Story reply, and Live comment is silently scored as HOT, WARM, CURIOUS, or SUPPORT. Auto-tag ready buyers, pause the bot for Live Chat takeover, or ping Slack/Discord instantly.",
    href: "/login",
  },
  {
    icon: Workflow,
    badge: "Visual Canvas",
    badgeBg: "#fa0cf7",
    title: "Hybrid Quick + Flow Builder",
    description:
      "Launch fast in 60-second Quick mode or unlock the visual Flow Builder with cross-flow right-click Copy/Paste, multi-mode AI steps (1-turn, Q&A, Sales, Lead Qualify), and A–F split testing with up to 6 variants.",
    href: "/templates",
  },
  {
    icon: Mail,
    badge: "Zero Fake Leads",
    badgeBg: "#96dae2",
    title: "Verified Leads & BYOK Email",
    description:
      "Collect Email, Name, Phone, or Custom Fields right inside DMs with real-time MX record and disposable domain verification that prompts followers to fix fake emails in chat. Deliver via 4 branded SMTP templates or save your own reusable templates.",
    href: "/login",
  },
  {
    icon: Globe,
    badge: "Omnichannel",
    badgeBg: "#98e891",
    title: "IG + Facebook, Live & Backfill",
    description:
      "Automate Reels, Posts, Stories, Story Mentions, Click-to-DM Ads, and Instagram Live comments across both Instagram and Facebook Pages, plus retroactive comment backfill on older viral posts.",
    href: "/features/story-and-live-triggers",
  },
  {
    icon: Megaphone,
    badge: "Growth",
    badgeBg: "#e1e090",
    title: "DM Broadcasts & QR Tools",
    description:
      "Generate branded ig.me referral links and downloadable SVG/PNG QR codes for flyers, packaging, or live slides. Launch paced, Meta 24h-compliant DM broadcasts filtered by tags and lead status.",
    href: "/login",
  },
  {
    icon: Webhook,
    badge: "Sync",
    badgeBg: "#d2b6de",
    title: "Google Sheets, Klaviyo & Webhooks",
    description:
      "Push captured leads directly to Google Sheets (Apps Script/Zapier/Make), Klaviyo Profile Import (create or update by email/phone), or signed outbound webhooks with 1-click connection testing.",
    href: "/login",
  },
  {
    icon: ShieldCheck,
    badge: "Security",
    badgeBg: "#f5f5f5",
    title: "Health Alerts & Account Security",
    description:
      "Proactive token-expiry and delivery-failure alerts via Slack, Discord, or email. Protected with encrypted credentials, rate-limited endpoints, in-portal password change, and strict per-workspace isolation.",
    href: "/security",
  },
  {
    icon: MessageSquare,
    badge: "Inbox",
    badgeBg: "#96dae2",
    title: "Live Chat Inbox & Takeover",
    description:
      "Manage Instagram Direct and Messenger threads in one place with live 24h window status, 1-click Bot Pause/Resume takeover, editable canned replies, contact notes, and inline AI Draft.",
    href: "/features/live-chat-inbox",
  },
  {
    icon: Users,
    badge: "CRM",
    badgeBg: "#98e891",
    title: "Contacts CRM & Tags",
    description:
      "Automatically build a searchable audience directory with captured emails, phone numbers, tags, and custom fields — organized by Instagram and Facebook channel.",
    href: "/features/contacts-and-ctr-analytics",
  },
  {
    icon: BarChart3,
    badge: "Insights",
    badgeBg: "#fff100",
    title: "CTR & Revenue Analytics",
    description:
      "Every DM button link supports built-in short-link tracking, live click-through rates, rule performance breakdowns, and conversion attribution so you see what actually drives sales.",
    href: "/features/contacts-and-ctr-analytics",
  },
  {
    icon: Shield,
    badge: "Always-On",
    badgeBg: "#d2b6de",
    title: "Basic Automations & Moderation",
    description:
      "Configure global Default Replies, quick-tap Conversation Starters, Story Mention thank-you DMs, unsubscribe/opt-out keywords, and automatic hiding of spam comments on Posts and Reels.",
    href: "/login",
  },
];

const PAID_PRICING_TIERS = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    note: "Everything you need to launch your first automated Instagram & Facebook DMs.",
    features: [
      "1 Instagram or Facebook Page account",
      "Comment, Story, Live & Click-to-DM triggers",
      "Hybrid Quick + Visual Flow Builder",
      "29 plug-and-play templates & QR growth links",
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
      "MX-verified leads, BYOK SMTP & A–F split tests",
      "DM Broadcasts, Google Sheets & Klaviyo sync",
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
      "Up to 15 Instagram & Facebook client accounts",
      "Retroactive comment backfill & client folders",
      "Token expiry & failure health alerts (Slack/Email)",
      "Signed webhooks, CSV export & priority support",
    ],
    cta: "Get Agency",
    featured: false,
  },
];

const FREE_INCLUDED_GROUPS = [
  {
    title: "Automation & Triggers",
    items: [
      "Instagram Creator/Business & Facebook Pages",
      "Reels, Posts, Stories, Live & Click-to-DM triggers",
      "Hybrid Quick + Visual Flow Builder with A–F split tests",
      "29 ready-to-launch templates & retroactive backfill",
    ],
  },
  {
    title: "AI, Leads & Email",
    items: [
      "AI Co-Pilot, Voice DNA & Buying-Intent Radar (BYOK)",
      "Real-time MX-verified Email, Phone & Custom Fields",
      "BYOK SMTP delivery with reusable HTML templates",
      "Google Sheets, Klaviyo & signed outbound webhooks",
    ],
  },
  {
    title: "Inbox, Growth & Safety",
    items: [
      "Live Chat Inbox with 1-click Bot Pause takeover",
      "Unlimited Contacts CRM, tags & CTR analytics",
      "Paced DM Broadcasts & downloadable QR referral links",
      "Default replies, spam auto-hide & health alerts",
    ],
  },
];

const FAQS: FaqEntry[] = [
  {
    q: "Will using cylrcDM get my Instagram account locked or shadowbanned?",
    a: "Not at all! cylrcDM connects exclusively through official Meta-approved Instagram permissions — zero password sharing, zero shady bots, and 100% compliant with Instagram's messaging rules.",
  },
  {
    q: "What are the main ways creators use cylrcDM?",
    a: "Creators, coaches, eCommerce shops, and agencies use cylrcDM to send links from Reel comments, grow followers before unlocking freebies, drop VIP coupons from Story replies, collect emails in chat, and run giveaways 24/7.",
  },
  {
    q: "Will automated messages sound like a robot, or can they match my voice?",
    a: "It's 100% your voice! Write casual slang, emojis, jokes, and rotating comment replies so every conversation feels just like you typed it personally.",
  },
  {
    q: "How is cylrcDM different from ManyChat?",
    a: PAID_PLANS_ENABLED
      ? "ManyChat charges based on how many people are in your contact list — so one viral Reel can jump your monthly bill past $145/mo. cylrcDM gives you unlimited contacts for a flat $9/mo."
      : "ManyChat charges based on how many people are in your contact list — so one viral Reel can jump your monthly bill past $145/mo. cylrcDM is 100% free with unlimited contacts and every feature unlocked.",
  },
  {
    q: "Do I need to know how to code to set up automations?",
    a: "Zero coding needed! Pick one of our 29 ready-to-launch templates, swap in your keyword and link, preview it live on screen, and hit Publish in under 60 seconds.",
  },
  {
    q: "How does AI Co-Pilot work, and will it interrupt my keyword automations?",
    a: "Never! Your ad rules, keyword automations, and active flows always run first. AI Co-Pilot only handles unmatched DMs, Story replies, Story mentions, and Live/post comments using your own encrypted API key (OpenAI, Gemini, Claude, Groq, or OpenRouter). It matches your Voice DNA, adds adaptive human typing delays (30–45s in active chats, 1–2 min on cold openers), never discloses it's an AI, and blocks prompt injection automatically.",
  },
  {
    q: "Which channels, email tools, and CRMs does cylrcDM connect with?",
    a: "cylrcDM supports both Instagram Creator/Business accounts and Facebook Pages, real-time MX-verified lead capture (Email, Name, Phone, or Custom Fields), BYOK SMTP email delivery with reusable HTML templates, Google Sheets webhooks, Klaviyo Profile Sync, and signed outbound webhooks for Zapier, Make, and n8n.",
  },
];

export const metadata = buildPageMetadata({
  title: "Instagram DM Automation Made Easy",
  description: DEFAULT_DESCRIPTION,
  path: "/",
});

export const dynamic = "force-dynamic";

function cleanHost(raw: string | null | undefined): string {
  return (raw || "")
    .split(",")[0]
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase()
    .split(":")[0];
}

export default async function LandingPage() {
  if ((process.env.APP_MODE || "").trim().toLowerCase() === "admin") {
    redirect("/admin");
  }
  const hdrs = await headers();
  const host = cleanHost(hdrs.get("x-forwarded-host") || hdrs.get("host"));
  const marketingHost = cleanHost(process.env.MARKETING_HOST) || "cylrc.in";
  const appHost = cleanHost(process.env.APP_HOST);
  const adminHost = cleanHost(process.env.ADMIN_HOST);
  const subdomainRouting = process.env.ENABLE_SUBDOMAIN_ROUTING === "true";

  if (subdomainRouting) {
    if (appHost && host === appHost) {
      redirect("/dashboard");
    }
    if (adminHost && host === adminHost) {
      redirect("/admin");
    }
  } else {
    if (
      host.startsWith("staging-admin.") ||
      (adminHost && adminHost !== marketingHost && host === adminHost)
    ) {
      redirect(`https://${marketingHost}/admin`);
    }
    if (
      host.startsWith("dm.") ||
      (appHost && appHost !== marketingHost && host === appHost)
    ) {
      redirect(`https://${marketingHost}/dashboard`);
    }
  }

  const featuredScenarios = getFeaturedScenarios();
  const jsonLdNodes = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    buildSoftwareAppNode(),
    buildWebPageNode({
      path: "/",
      name: "cylrcDM Studio — Instagram DM Automation Made Easy",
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
              Official Meta Partner API · Instagram &amp; Facebook Automation
            </span>

            <h1 className="heading-balance mt-5 font-display text-[clamp(2.35rem,6.8vw,5.8rem)] font-bold leading-[0.97] tracking-[-0.04em] text-white sm:mt-6">
              Social smarter,
              <br />
              not harder.
            </h1>

            <p className="mx-auto mt-6 max-w-[58ch] text-base leading-relaxed text-white/80 sm:text-lg md:text-xl">
              Turn every Instagram &amp; Facebook comment, Story reply, Live stream, and DM into instant conversations, verified leads, and sales powered by AI Co-Pilot in your own voice.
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
                  Before cylrcDM:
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
                  After cylrcDM:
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

      {/* 6b. Everything Inside cylrcDM Studio (All Shipped Features) */}
      <section
        id="features-overview"
        aria-labelledby="features-overview-heading"
        className="cv-auto mc-obsidian-section py-20 md:py-24"
      >
        <div className="mc-fluid">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-wider text-[#fff100]">
              Everything Inside cylrcDM Studio
            </span>
            <h2
              id="features-overview-heading"
              className="heading-balance mt-4 font-display text-[clamp(2rem,4vw,3.3rem)] font-bold leading-[1.04] tracking-[-0.035em] text-white"
            >
              Built to beat every DM tool on the market.
            </h2>
            <p className="mx-auto mt-3 max-w-[60ch] text-sm leading-relaxed text-white/75 sm:text-base">
              Bring your own AI and SMTP keys for zero markup, capture verified leads without fakes, and sync everything straight to your stack.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <Link
                  key={cap.title}
                  href={cap.href}
                  className="group flex flex-col justify-between rounded-[26px] border border-white/12 bg-white/[0.04] p-6 text-white transition hover:border-white/30 hover:bg-white/[0.07]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-[#0f0f0f]"
                        style={{ backgroundColor: cap.badgeBg }}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white/90">
                        {cap.badge}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-bold leading-snug text-white">
                      {cap.title}
                    </h3>
                    <p className="mt-2.5 text-xs leading-relaxed text-white/75 sm:text-[13px]">
                      {cap.description}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-[#fff100] opacity-85 transition group-hover:translate-x-0.5 group-hover:opacity-100">
                    Learn more <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Pricing / Free Forever Section (flip NEXT_PUBLIC_PAID_PLANS_ENABLED="true" to restore paid tiers) */}
      {PAID_PLANS_ENABLED ? (
        <section id="pricing" className="cv-auto mc-fluid py-20 md:py-24">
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
            {PAID_PRICING_TIERS.map((tier, idx) => (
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
      ) : (
        <section
          id="pricing"
          className="cv-auto mc-fluid py-20 md:py-24"
        >
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex rounded-full bg-[#fff100] px-3.5 py-1 font-mono text-xs font-bold uppercase text-[#0f0f0f]">
              100% Free Forever
            </span>
            <h2 className="heading-balance mt-3 font-display text-[clamp(2rem,3.8vw,3.2rem)] font-bold leading-[1.06] tracking-[-0.035em] text-[#0f0f0f]">
              Every feature unlocked. Zero paywalls.
            </h2>
          </div>
          <div className="flex flex-wrap gap-4 font-mono text-xs font-bold uppercase">
            <Link
              href="/compare/manychat-alternative"
              className="inline-flex min-h-[44px] items-center gap-1 text-[#0f0f0f] underline decoration-2 underline-offset-4 hover:opacity-70"
            >
              <span>Compare vs ManyChat</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="rounded-[28px] border-2 border-[#0f0f0f] bg-[#fff100]/20 p-6 shadow-[0_18px_40px_rgba(15,15,15,0.08)] sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 border-b border-[#0f0f0f]/15 pb-7 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="rounded-full bg-[#0f0f0f] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#fff100]">
                Free for everyone
              </span>
              <p className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-5xl font-bold tabular-nums text-[#0f0f0f] sm:text-6xl">
                  $0
                </span>
                <span className="font-mono text-xs font-semibold uppercase text-[#525252]">
                  / forever · no credit card
                </span>
              </p>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#333333]">
                Every signed-in account gets full access to all automation, AI,
                inbox, email, and analytics features with unlimited contacts.
              </p>
            </div>
            <KineticCtaButton
              href="/login"
              label="Start Free Now"
              variant="obsidian"
              className="w-full shrink-0 md:w-auto"
            />
          </div>

          <div className="mt-7 grid gap-6 md:grid-cols-3">
            {FREE_INCLUDED_GROUPS.map((group) => (
              <div key={group.title}>
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0f0f0f]">
                  {group.title}
                </h3>
                <ul className="mt-3.5 space-y-2.5">
                  {group.items.map((feat) => (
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
            ))}
          </div>
        </div>
        </section>
      )}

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
