import type { FaqEntry } from "@/lib/seo";

export interface HubPageContent {
  slug: string;
  eyebrow: string;
  accentBg: string;
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
  h1: string;
  lead: string;
  metrics: Array<{ value: string; label: string }>;
  sample: {
    triggerLabel: string;
    followerHandle: string;
    followerMessage: string;
    dmReply: string;
    ctaButton: string;
    publicNote: string;
  };
  steps: Array<{ title: string; detail: string }>;
  beforeItems: string[];
  afterItems: string[];
  relatedTemplateIds: string[];
  faqs: FaqEntry[];
}

export const FEATURE_PAGES: HubPageContent[] = [
  {
    slug: "comment-to-dm",
    eyebrow: "PRODUCT · COMMENT TO DM",
    accentBg: "#fff100",
    seoTitle: "Instagram Comment-to-DM Automation for Reels & Posts",
    metaDescription:
      "Automatically reply to Instagram comments and send clickable links in Direct Messages whenever someone drops your keyword on a Reel or post.",
    keywords: [
      "Instagram Comment to DM",
      "Auto DM from Reel comments",
      "Instagram comment automation",
      "Send links in Instagram comments automatically",
    ],
    h1: "Turn comments into conversations that sell.",
    lead: "Every time someone comments your keyword on a Reel or post, cylrcDM posts a natural public reply to boost your reach and drops your link straight into their inbox.",
    metrics: [
      { value: "Under 1s", label: "Instant reply while excitement is high" },
      { value: "3x–5x", label: "More clicks than sending people to link-in-bio" },
      { value: "24/7", label: "Converts viewers while you film, sleep, or travel" },
    ],
    sample: {
      triggerLabel: "Reel Comment",
      followerHandle: "@chloe.builds",
      followerMessage: "Send me the GUIDE please!",
      dmReply:
        "Hey Chloe! Thanks for watching — tap below to grab the full 2026 Creator Playbook:",
      ctaButton: "Download Creator Playbook",
      publicNote: "Comment reply posted: \"Just sent it to your DMs! 🙌\"",
    },
    steps: [
      {
        title: "Pick a Reel or run across all posts",
        detail:
          "Select a specific Reel from your visual grid or switch on one keyword across every post you publish.",
      },
      {
        title: "Choose your trigger words",
        detail:
          "Catch exact words, phrases, or casual typos like \"lnk\" and \"linkk\" automatically.",
      },
      {
        title: "Watch links & sales roll out 24/7",
        detail:
          "Send warm personal messages, buttons, or visual product cards without lifting a finger.",
      },
    ],
    beforeItems: [
      "Copy-pasting the same link 200+ times after every Reel",
      "Telling people 'link in bio' and losing 80% along the way",
      "Waking up to hundreds of cold, unanswered comments",
    ],
    afterItems: [
      "1-tap clickable buttons right inside their Instagram DM",
      "Rotating comment replies double your post engagement",
      "Every viewer gets a personal response in under a second",
    ],
    relatedTemplateIds: [
      "comment-link",
      "sell-reel-comments",
      "comment-product-lineup",
      "comment-rsvp",
    ],
    faqs: [
      {
        q: "Will Comment-to-DM get my Instagram account flagged?",
        a: "Never! cylrcDM uses 100% official Meta-approved Instagram permissions — zero password sharing, zero shady bots, and full compliance with Instagram rules.",
      },
      {
        q: "What if someone misspells my keyword in the comments?",
        a: "Smart typo-safe matching catches common variations like \"lnk\" or \"linkkk\" so interested fans never get missed.",
      },
      {
        q: "Can each Reel send a different link?",
        a: "Yes! Every Reel can have its own unique keyword, message, and link — and older Reels keep working forever.",
      },
      {
        q: "Do I pay more if a Reel gets 50,000 comments?",
        a: "Nope. Unlike tools that hike your price as contacts grow, cylrcDM stays flat at $9/mo.",
      },
    ],
  },
  {
    slug: "follow-gate",
    eyebrow: "USE CASE · FOLLOW TO DM",
    accentBg: "#98e891",
    seoTitle: "Auto DM New Followers & Follow-First Gate for Instagram",
    metaDescription:
      "Turn viral Reel viewers into permanent followers. Politely check if commenters follow you first before unlocking your link or freebie in Instagram DMs.",
    keywords: [
      "Follow to DM Instagram",
      "Ask to follow before sending DM Instagram",
      "Grow followers from Reel comments",
      "Instagram follower check automation",
    ],
    h1: "Turn every viral view into a real follower.",
    lead: "Stop handing out freebies to viewers who scroll away forever. Ask non-followers to hit Follow first, and unlock your link the exact second they do.",
    metrics: [
      { value: "3.4x", label: "More new followers from every viral Reel" },
      { value: "1 Tap", label: "Frictionless confirmation right inside DMs" },
      { value: "100%", label: "Official Meta-approved relationship check" },
    ],
    sample: {
      triggerLabel: "Follow to Unlock",
      followerHandle: "@devon.media",
      followerMessage: "TEMPLATE",
      dmReply:
        "Hey Devon! Hit Follow on @creator.studio first, then tap below so I can unlock the template for you:",
      ctaButton: "I'm Following — Unlock!",
      publicNote: "Follow confirmed → Template delivered instantly!",
    },
    steps: [
      {
        title: "Flip on 'Ask to follow first'",
        detail:
          "Enable Follow Check in one click on any comment or Story automation.",
      },
      {
        title: "Greet non-followers warmly",
        detail:
          "Existing followers get your link right away; new visitors get a friendly invite to follow first.",
      },
      {
        title: "Unlock the reward automatically",
        detail:
          "As soon as they follow and tap your button, your resource drops straight into the chat.",
      },
    ],
    beforeItems: [
      "100K Reel views and 900 downloads, yet barely 20 new followers",
      "Writing 'must be following!' in captions with no way to check",
      "Watching viral traffic vanish the next day",
    ],
    afterItems: [
      "Every viral Reel compounds your follower count on autopilot",
      "Existing loyal fans skip straight to the reward with zero friction",
      "Warm, human prompts written 100% in your own tone",
    ],
    relatedTemplateIds: [
      "follow-gate",
      "grow-followers-comments-qa",
      "grow-followers-comments-fb",
      "run-giveaway",
    ],
    faqs: [
      {
        q: "What happens if the person is already following me?",
        a: "Loyal followers get your link immediately without any extra steps.",
      },
      {
        q: "What if someone taps 'I'm following' without actually following?",
        a: "cylrcDM checks live — if they haven't tapped Follow yet, it sends a friendly nudge asking them to follow first and try again.",
      },
      {
        q: "Can I customize the Follow prompt message?",
        a: "100%! Customize the greeting, button text, reminder note, and final reward link.",
      },
      {
        q: "Is Follow to DM included on the $9/mo Pro plan?",
        a: "Yes — with unlimited contacts and zero extra add-on fees.",
      },
    ],
  },
  {
    slug: "story-and-live-triggers",
    eyebrow: "PRODUCT · STORIES & IG LIVE",
    accentBg: "#96dae2",
    seoTitle: "Instagram Story Reply & Live DM Automation",
    metaDescription:
      "Turn 24-hour Instagram Stories and Live broadcasts into instant VIP coupon drops, lead magnets, and sales conversations.",
    keywords: [
      "Instagram Story reply automation",
      "Automate Instagram Live DMs",
      "Send coupon from Instagram Story reply",
    ],
    h1: "Turn Story replies and Lives into instant sales.",
    lead: "Your warmest fans hang out in your Stories and Lives. Automatically send VIP promo codes, booking links, and product cards the moment they reply.",
    metrics: [
      { value: "24/7", label: "Replies instantly before your 24h Story expires" },
      { value: "Cards", label: "Visual product carousels with photos & links" },
      { value: "0 Chaos", label: "Handles collab & FAQ questions hands-free" },
    ],
    sample: {
      triggerLabel: "Story Reply",
      followerHandle: "@ari.designs",
      followerMessage: "VIP",
      dmReply:
        "You made the VIP list! Here is your early-access link + secret 20% code:",
      ctaButton: "Shop VIP Drop (VIP20)",
      publicNote: "Tagged automatically: story-vip",
    },
    steps: [
      {
        title: "Post a Story or go Live",
        detail:
          "Tell viewers \"Reply VIP to this Story\" or \"Drop LINK in the Live chat\".",
      },
      {
        title: "Match your keyword",
        detail:
          "Only trigger on your chosen words so casual Story reactions stay natural.",
      },
      {
        title: "Deliver offers while attention peaks",
        detail:
          "Send promo codes, calendar links, or multi-card product lineups automatically.",
      },
    ],
    beforeItems: [
      "Waking up to expired Story replies asking where to buy",
      "Missing buyer questions during fast-moving Instagram Lives",
      "Answering the same FAQ in Story DMs every single day",
    ],
    afterItems: [
      "Every Story viewer gets your link while they still want it",
      "Live viewers get checkout links while you keep talking on camera",
      "FAQs and collab inquiries get answered on autopilot",
    ],
    relatedTemplateIds: [
      "story-reply",
      "story-coupons",
      "story-collabs",
      "live-offers",
      "gamify-ig-live",
      "story-faqs",
    ],
    faqs: [
      {
        q: "Will quick emoji reactions on my Story trigger promos by mistake?",
        a: "Nope! When you set a keyword like \"VIP\" or \"DROP\", casual fire or heart reactions won't trigger the promo.",
      },
      {
        q: "Does it work live while I'm streaming on Instagram Live?",
        a: "Yes! Viewers receive your DM offer in real time right while watching your Live.",
      },
      {
        q: "Can I send multiple products with photos in one DM?",
        a: "Yes — swipeable product carousels let followers browse photos, titles, and shop buttons right inside DMs.",
      },
    ],
  },
  {
    slug: "contacts-and-ctr-analytics",
    eyebrow: "PRODUCT · CLICKS, LEADS & FOLLOW-UPS",
    accentBg: "#d2b6de",
    seoTitle: "Instagram DM Click Tracking, Lead Capture & 23h Follow-Ups",
    metaDescription:
      "See which Reels drive real clicks, capture emails in Instagram DMs, and automatically nudge people who haven't tapped your link after 23 hours.",
    keywords: [
      "Instagram DM click tracking",
      "Collect emails in Instagram DMs",
      "23 hour follow up Instagram DM",
      "Instagram audience CRM",
    ],
    h1: "See every click — and win back the people who got busy.",
    lead: "Know which Reels actually make money. Track link clicks per campaign, collect emails conversationally, and send one polite 23-hour reminder only to people who haven't clicked yet.",
    metrics: [
      { value: "+28%", label: "Extra clicks recovered by 23-hour reminders" },
      { value: "Unlimited", label: "Contacts & leads with zero tier overages" },
      { value: "1-Click", label: "Export emails & VIP fans to CSV anytime" },
    ],
    sample: {
      triggerLabel: "23-Hour Smart Follow-Up",
      followerHandle: "@jordan.coach",
      followerMessage: "Requested link yesterday · hasn't tapped yet",
      dmReply:
        "Hey Jordan! Saw you asked for the Workshop Replay yesterday — want me to save your seat before it closes?",
      ctaButton: "Watch Workshop Replay",
      publicNote: "Tapped link! Marked as converted.",
    },
    steps: [
      {
        title: "Automatic click attribution",
        detail:
          "See total sends, link taps, and click-through rate for every Reel and automation.",
      },
      {
        title: "Smart 23-hour follow-up",
        detail:
          "If someone opened your DM while busy and forgot to tap, send one friendly nudge before the 24h window closes.",
      },
      {
        title: "Own & export your audience",
        detail:
          "Collect emails, tag warm buyers, and export clean CSV lists into your newsletter anytime.",
      },
    ],
    beforeItems: [
      "Having no clue which Reels actually drove sales clicks",
      "Paying $99–$265/mo just because old commenters sit in your contact list",
      "Losing warm leads who meant to click later and forgot",
    ],
    afterItems: [
      "Clear send-to-click analytics on every single campaign",
      "Keep 100,000+ contacts at a flat $9/mo — zero contact tax",
      "Automatic 23h reminders skip anyone who already clicked",
    ],
    relatedTemplateIds: [
      "opening-dm-followup",
      "grow-email-list",
      "grow-sms-list",
      "qualify-quiz",
    ],
    faqs: [
      {
        q: "Will people who already clicked my link get annoyed by a follow-up?",
        a: "Never! cylrcDM knows who already tapped your button and only nudges people who haven't clicked yet.",
      },
      {
        q: "Why does the follow-up send at 23 hours?",
        a: "Instagram allows follow-up messages within 24 hours of someone's last message — hour 23 is the sweet spot to recover clicks safely.",
      },
      {
        q: "Do you charge extra as my contact list grows?",
        a: "Zero extra charges. Grow from 100 contacts to 500,000 contacts at the exact same flat monthly price.",
      },
    ],
  },
  {
    slug: "live-chat-inbox",
    eyebrow: "PRODUCT · LIVE CHAT INBOX",
    accentBg: "#e1e090",
    seoTitle: "Instagram Live Chat Inbox & Human Takeover for Creators",
    metaDescription:
      "Jump into any automated Instagram DM conversation in real time. Filter open chats, track the 24-hour window, pause the bot during human takeover, and close deals personally.",
    keywords: [
      "Instagram Live Chat Inbox",
      "Instagram DM inbox for teams",
      "ManyChat Live Chat alternative",
      "Human takeover Instagram automation",
    ],
    h1: "Let automation start the chat — jump in when it counts.",
    lead: "Every Reel comment, Story reply, and automated DM lands in one clean Live Chat inbox. Filter unread leads, pause the bot with one click when a VIP replies, and close sales personally.",
    metrics: [
      { value: "1-Click", label: "Human takeover pauses bot replies instantly" },
      { value: "24h Timer", label: "Live countdown shows every open DM window" },
      { value: "CRM Built-In", label: "Tags, emails, phones & notes beside every chat" },
    ],
    sample: {
      triggerLabel: "Live Chat Handover",
      followerHandle: "@maya.studio",
      followerMessage: "Got the Creator Kit! Do you also offer 1-on-1 coaching?",
      dmReply:
        "Hey Maya! Jumping in personally — yes, I have 2 spots open this month. Want me to send the calendar link?",
      ctaButton: "Book Discovery Call",
      publicNote: "Bot paused automatically for 30m during live chat",
    },
    steps: [
      {
        title: "Automations greet & qualify 24/7",
        detail:
          "Let Comment-to-DM and Story flows answer routine link requests and capture emails automatically.",
      },
      {
        title: "Spot high-intent replies in Unread",
        detail:
          "Filter by Unread or 24h Active to focus only on real buyers asking questions right now.",
      },
      {
        title: "Reply personally with smart bot pause",
        detail:
          "Send a personal DM or saved quick reply — cylrcDM pauses bot triggers for that contact so it never interrupts you.",
      },
    ],
    beforeItems: [
      "Important buyer questions buried under hundreds of 'LINK' DMs",
      "Automated bots firing awkward replies while you're chatting live",
      "No notes, tags, or email context next to your Instagram DMs",
    ],
    afterItems: [
      "Clean Open, Unread, 24h Active, and Done inbox filters",
      "Automatic 30-minute bot pause whenever you reply personally",
      "Full contact profile, tags, and private notes right beside the thread",
    ],
    relatedTemplateIds: [
      "dm-keyword",
      "grow-email-list",
      "book-call",
      "qualify-quiz",
    ],
    faqs: [
      {
        q: "Will my automations interrupt me while I'm chatting with someone live?",
        a: "No! Whenever you send a manual reply in Live Chat (or flip the Bot Paused switch), cylrcDM pauses automated triggers for that person while keeping automations running for everyone else.",
      },
      {
        q: "Why do some conversations show a 24-hour window timer?",
        a: "Instagram's official messaging rules allow manual replies within 24 hours of a follower's last message, Story reply, or button tap. Live Chat shows the exact time remaining so you never miss a warm lead.",
      },
      {
        q: "Can I tag leads and save private notes while chatting?",
        a: "Yes! Every conversation includes a side-by-side contact profile with captured email, phone number, custom tags, and private notes.",
      },
    ],
  },
];

export const SOLUTION_PAGES: HubPageContent[] = [
  {
    slug: "viral-reel-comment-overload",
    eyebrow: "PROBLEM · CAN'T KEEP UP",
    accentBg: "#fff100",
    seoTitle: "Can't Keep Up With Instagram Comments & DMs? Automate Replies",
    metaDescription:
      "Tired of responding to comments and DMs all day? Reply to comments and send links automatically while you're offline.",
    keywords: [
      "Automate comment and DM replies",
      "Reply to Instagram comments automatically offline",
      "Drowning in Instagram DMs",
    ],
    h1: "You can't keep up. And it's costing you.",
    lead: "Growth shouldn't chain you to your phone. When a Reel takes off at 2 AM, every unanswered comment goes cold by morning — unless your DMs reply instantly while you sleep.",
    metrics: [
      { value: "12+ hrs", label: "Saved every single week vs manual replies" },
      { value: "24/7", label: "Replies while you film, sleep, or take a weekend off" },
      { value: "100%", label: "Every single commenter gets your link on time" },
    ],
    sample: {
      triggerLabel: "2:14 AM Viral Spike",
      followerHandle: "@mia.wellness",
      followerMessage: "RECIPE please!!",
      dmReply:
        "Here you go, Mia! Grab the full high-protein recipe guide right here:",
      ctaButton: "Open Recipe Guide",
      publicNote: "1,842 comments answered overnight while you slept",
    },
    steps: [
      {
        title: "Set your triggers",
        detail: "Pick your keyword once before or right after posting.",
      },
      {
        title: "They comment day or night",
        detail: "Whether 10 people comment or 20,000, nobody waits in line.",
      },
      {
        title: "They get the DM immediately",
        detail: "Your link lands in their inbox while excitement is highest.",
      },
    ],
    beforeItems: [
      "Dreading a viral Reel because your weekend disappears into DMs",
      "Getting temporary action blocks from pasting links manually",
      "Replying 14 hours late after the buyer already moved on",
    ],
    afterItems: [
      "Official Meta-approved replies never trigger copy-paste blocks",
      "Sub-second delivery captures buyers at peak curiosity",
      "Log off guilt-free while your inbox converts 24/7",
    ],
    relatedTemplateIds: [
      "comment-link",
      "dm-keyword",
      "solo-dm",
      "recognize-questions-ai",
    ],
    faqs: [
      {
        q: "Can I turn this on for a Reel that is already going viral right now?",
        a: "Yes! Pick the live Reel, set your keyword, hit Publish, and every new comment from that second onward gets your DM.",
      },
      {
        q: "Will it sound robotic?",
        a: "Not at all — write in your exact tone, slang, and emojis so fans feel like they're chatting right with you.",
      },
      {
        q: "Are there spam risks?",
        a: "Zero risk. cylrcDM uses official Meta-approved Instagram messaging with built-in safety pacing.",
      },
    ],
  },
  {
    slug: "replace-link-in-bio",
    eyebrow: "PROBLEM · WRONG LINK, WRONG TIME",
    accentBg: "#98e891",
    seoTitle: "Send Links Automatically to Followers — Ditch 'Link in Bio'",
    metaDescription:
      "Send the right link, offer, or product straight into Instagram DMs every time instead of losing 80% of people at your link-in-bio.",
    keywords: [
      "Sending links automatically to followers",
      "Link in bio alternative Instagram",
      "Auto send links in Instagram DM",
    ],
    h1: "You have the link. Just not when it matters.",
    lead: "Sending viewers on a 4-step detour — leave Reel → tap profile → open link tree → hunt through 15 buttons — kills sales. Drop the exact link straight into their DMs.",
    metrics: [
      { value: "3x–5x", label: "Higher click-through rate than link-in-bio" },
      { value: "1 Tap", label: "Opens your product or page straight from DMs" },
      { value: "+Reach", label: "Keyword comments push your Reel to more people" },
    ],
    sample: {
      triggerLabel: "Instant Link Drop",
      followerHandle: "@lucas.gear",
      followerMessage: "CAMERA",
      dmReply:
        "Here is the exact camera + mic setup I used to shoot that Reel:",
      ctaButton: "Shop Camera Setup",
      publicNote: "Zero bio detours · 1-tap checkout",
    },
    steps: [
      {
        title: "Say 'Comment KEYWORD' instead of 'Link in bio'",
        detail: "Give viewers one effortless action without leaving your video.",
      },
      {
        title: "Send the exact link they asked for",
        detail: "Serve one clear button or visual product carousel.",
      },
      {
        title: "Boost your Reel in the algorithm",
        detail: "More comments tell Instagram your video is worth pushing further.",
      },
    ],
    beforeItems: [
      "Constantly swapping links in your bio and breaking older Reels",
      "80% of people dropping off before your bio page even loads",
      "Quiet comment sections that stall organic views",
    ],
    afterItems: [
      "Reels from 6 months ago still send their exact link automatically",
      "Clickable buttons right inside Instagram Direct",
      "Floods of comments fuel organic Reel reach",
    ],
    relatedTemplateIds: [
      "auto-send-links-dm",
      "affiliate-cards",
      "grow-youtube",
      "sell-reel-comments",
    ],
    faqs: [
      {
        q: "Why does Comment-to-DM get way more views than 'Link in bio'?",
        a: "Instagram rewards videos that spark comments and DMs. Every person commenting your keyword boosts your video's reach while getting your link.",
      },
      {
        q: "Can 20 different Reels each send 20 different links?",
        a: "Yes! Every post or Reel keeps its own dedicated link forever.",
      },
      {
        q: "Can I send multiple links in one DM?",
        a: "Yes — use dual buttons or a swipeable product carousel with photos and titles.",
      },
    ],
  },
  {
    slug: "collect-emails-in-instagram-dms",
    eyebrow: "PROBLEM · RENTING YOUR AUDIENCE",
    accentBg: "#96dae2",
    seoTitle: "Collect Emails & Leads from Instagram Followers Automatically",
    metaDescription:
      "Stop renting your audience from social media algorithms. Collect verified emails and phone numbers right inside Instagram DMs.",
    keywords: [
      "Collect emails from Instagram followers",
      "Instagram DM email capture",
      "Grow email list on Instagram",
    ],
    h1: "You don't own your audience. The algorithm does.",
    lead: "Reach drops every time social platforms tweak the feed. Turn fleeting views into emails, SMS subscribers, and event RSVPs you can reach anytime.",
    metrics: [
      { value: "58%+", label: "Opt-in completion inside DMs vs cold web forms" },
      { value: "100%", label: "Owned audience list you can export anytime" },
      { value: "$0", label: "Extra fees no matter how big your list grows" },
    ],
    sample: {
      triggerLabel: "In-Chat Email Capture",
      followerHandle: "@priya.founders",
      followerMessage: "CHECKLIST",
      dmReply:
        "Awesome! Drop your best email right here in the chat and I'll send the Launch Checklist right over:",
      ctaButton: "Or Grab Instant Access",
      publicNote: "Email saved to your Contacts list!",
    },
    steps: [
      {
        title: "Offer a freebie worth trading an email for",
        detail: "Guides, templates, secret discounts, and mini-courses convert best.",
      },
      {
        title: "Ask right inside the DM chat",
        detail: "No clunky pop-ups or slow external pages — fans just reply with their email.",
      },
      {
        title: "Export & reach them forever",
        detail: "Download clean CSVs for your newsletter or email platform anytime.",
      },
    ],
    beforeItems: [
      "Building 100K followers when barely 8% see your posts",
      "Losing mobile visitors on slow external opt-in forms",
      "Paying bigger monthly SaaS bills as your subscriber count grows",
    ],
    afterItems: [
      "Chat opt-ins feel personal and take 3 seconds",
      "Own every email, handle, and VIP tag permanently",
      "Flat $9/mo price whether you collect 500 or 50,000 leads",
    ],
    relatedTemplateIds: [
      "grow-email-list",
      "grow-sms-list",
      "comment-rsvp",
      "course-launch",
    ],
    faqs: [
      {
        q: "Where do all my collected emails go?",
        a: "Every email, handle, and tag is saved cleanly in your Contacts tab and exports to CSV in one click.",
      },
      {
        q: "Can I ask people to follow me first AND collect their email?",
        a: "Yes! Combine Follow Check + Email Capture in one smooth conversation.",
      },
      {
        q: "Does my price go up when I collect more leads?",
        a: "Never. Unlimited contacts are included on our flat $9/mo Pro plan.",
      },
    ],
  },
  {
    slug: "no-per-contact-viral-tax",
    eyebrow: "PROBLEM · VIRAL BUT TAXED",
    accentBg: "#d2b6de",
    seoTitle: "Get Paid for Going Viral — Without Surprise Contact-Limit Bills",
    metaDescription:
      "One viral Reel shouldn't multiply your monthly chatbot bill. Switch to flat-rate Instagram DM automation with unlimited contacts.",
    keywords: [
      "Monetize viral Instagram Reels",
      "ManyChat contact limit alternative",
      "Unlimited contacts Instagram DM tool",
    ],
    h1: "You went viral. Your monthly bill shouldn't.",
    lead: "Contact-based tools charge you for every person who ever commented on a past Reel. One viral hit with 25,000 commenters can jump a $15 plan past $145/mo overnight. cylrcDM stays $9/mo flat.",
    metrics: [
      { value: "$0", label: "Per-contact & per-DM overage charges forever" },
      { value: "$9 / mo", label: "Flat Pro plan with unlimited contacts" },
      { value: "100%", label: "Keep your entire audience history without deleting leads" },
    ],
    sample: {
      triggerLabel: "Viral Week Comparison",
      followerHandle: "48,200 Reel Commenters",
      followerMessage: "61,400 automated DMs sent this month",
      dmReply:
        "Contact-metered bill: ~$265/mo. Your cylrcDM Pro bill: $9/mo flat.",
      ctaButton: "Calculate Your Savings",
      publicNote: "Celebrate going viral — never fear it",
    },
    steps: [
      {
        title: "Sign up free in 60 seconds",
        detail: "Connect your Instagram Creator or Business account safely.",
      },
      {
        title: "Pick from 29 proven templates",
        detail: "Comment-to-DM, Follow to DM, Story coupons, and giveaways ready to roll.",
      },
      {
        title: "Scale without contact limits",
        detail: "Grow to 10K, 50K, or 500K contacts at the same flat monthly rate.",
      },
    ],
    beforeItems: [
      "Deleting old contacts every month just to stop tier auto-upgrades",
      "Hitting a contact wall right in the middle of a product launch",
      "Paying separate high subscriptions for every client account",
    ],
    afterItems: [
      "Keep 100% of your historical audience & leads forever",
      "Flat $0 Free, $9/mo Pro (3 accounts), or $24/mo Agency (15 accounts)",
      "Predictable cost no matter how big your Reels blow up",
    ],
    relatedTemplateIds: [
      "comment-link",
      "follow-gate",
      "opening-dm-followup",
      "affiliate-cards",
    ],
    faqs: [
      {
        q: "Are contacts really unlimited on Pro ($9/mo) and Agency ($24/mo)?",
        a: "Yes! We never meter or penalize you for how many followers comment or message you.",
      },
      {
        q: "Do I still get all the flagship Instagram features?",
        a: "Every single one: Comment-to-DM, Follow to DM, Story & Live triggers, swipeable product carousels, click tracking, 23h reminders, and 29 templates.",
      },
      {
        q: "Can I cancel anytime?",
        a: "Yes — upgrade, downgrade, export your leads, or cancel in one click anytime.",
      },
    ],
  },
];

export function getFeatureBySlug(slug: string): HubPageContent | undefined {
  return FEATURE_PAGES.find((p) => p.slug === slug);
}

export function getSolutionBySlug(slug: string): HubPageContent | undefined {
  return SOLUTION_PAGES.find((p) => p.slug === slug);
}
