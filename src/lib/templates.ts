import type { CarouselCardItem, MatchMode, TriggerType } from "@/components/workspace/types";

export type TemplateGoal =
  | "GROW_FOLLOWERS"
  | "ENGAGE_AUDIENCE"
  | "DRIVE_TRAFFIC";

export type TemplateTriggerBucket =
  | "COMMENT"
  | "DM"
  | "STORY_REPLY"
  | "LIVE_COMMENT";

export interface AutomationTemplate {
  id: string;
  title: string;
  description: string;
  badge?: "POPULAR" | "GROWTH" | "CAROUSEL" | "LIVE";
  recommended?: boolean;
  mode: "quick" | "flow";
  goals: TemplateGoal[];
  triggerBucket: TemplateTriggerBucket;
  // Exact prefill values synced into Quick Automation & Flow Builder
  name: string;
  folder: string;
  triggerType: TriggerType;
  matchMode: MatchMode;
  keywords: string;
  publicReplyEnabled: boolean;
  publicReplies?: [string, string, string];
  requireFollow: boolean;
  followPromptMessage?: string;
  followButtonLabel?: string;
  notFollowingMessage?: string;
  messageFormat?: "TEXT" | "CAROUSEL";
  dmMessage: string;
  buttonTitle: string;
  buttonUrl: string;
  button2Title?: string;
  button2Url?: string;
  carouselCards?: CarouselCardItem[];
  followUpEnabled?: boolean;
  followUpDelayHours?: number;
  followUpMessage?: string;
}

export const TEMPLATE_GOALS: Array<{ id: TemplateGoal; label: string }> = [
  { id: "GROW_FOLLOWERS", label: "Grow your followers" },
  { id: "ENGAGE_AUDIENCE", label: "Engage your audience" },
  { id: "DRIVE_TRAFFIC", label: "Drive traffic" },
];

export const TEMPLATE_TRIGGERS: Array<{
  id: TemplateTriggerBucket;
  label: string;
}> = [
  { id: "COMMENT", label: "Post or Reel comment" },
  { id: "DM", label: "DM" },
  { id: "STORY_REPLY", label: "Story reply" },
  { id: "LIVE_COMMENT", label: "Live comment" },
];

const DEFAULT_REPLIES: [string, string, string] = [
  "Just sent it to your DMs!",
  "Check your message requests!",
  "Sent you the link!",
];

export const AUTOMATION_TEMPLATES: AutomationTemplate[] = [
  // Recommended (Top 3 — exact ManyChat order)
  {
    id: "comment-link",
    title: "Auto-DM links from comments",
    description: "Send a link when people comment a keyword on a post or Reel.",
    badge: "POPULAR",
    recommended: true,
    mode: "quick",
    goals: ["DRIVE_TRAFFIC", "ENGAGE_AUDIENCE"],
    triggerBucket: "COMMENT",
    name: "Auto-DM links from comments",
    folder: "Lead Magnets",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "link, guide, send",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: false,
    followPromptMessage:
      "Hey {username}! So glad you're here. Tap below and I'll send the link right away.",
    followButtonLabel: "Send me the link",
    dmMessage:
      "Hey {username}! Thanks for commenting. Here is the link you asked for:",
    buttonTitle: "Open Link",
    buttonUrl: "https://cylrc.com/resource",
  },
  {
    id: "story-reply",
    title: "Generate leads with stories",
    description: "Use limited-time offers in your Stories to convert replies into DMs.",
    recommended: true,
    mode: "quick",
    goals: ["DRIVE_TRAFFIC", "ENGAGE_AUDIENCE"],
    triggerBucket: "STORY_REPLY",
    name: "Story Flash Offer",
    folder: "Offers",
    triggerType: "STORY_REPLY",
    matchMode: "CONTAINS",
    keywords: "save, offer, deal",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Thanks for replying to my Story. Use code SAVE20 before midnight:",
    buttonTitle: "Claim 20% Off",
    buttonUrl: "https://cylrc.com/offer",
  },
  {
    id: "dm-keyword",
    title: "Respond to all your DMs",
    description: "Auto-send customized replies when people message your inbox.",
    recommended: true,
    mode: "quick",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "DM Pricing Reply",
    folder: "Inbox",
    triggerType: "DM",
    matchMode: "FUZZY",
    keywords: "price, pricing, rate",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Thanks for reaching out, {username}! Here are our current packages and details:",
    buttonTitle: "View Packages",
    buttonUrl: "https://cylrc.com/pricing",
  },

  // Discover more Templates
  {
    id: "follow-gate",
    title: "Follow first, then freebie",
    description: "Ask commenters to follow first and verify via Meta API before unlocking the link.",
    badge: "GROWTH",
    mode: "flow",
    goals: ["GROW_FOLLOWERS", "DRIVE_TRAFFIC"],
    triggerBucket: "COMMENT",
    name: "Follow first, then freebie",
    folder: "Growth",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "kit, template, freebie",
    publicReplyEnabled: true,
    publicReplies: [
      "Check your DMs to unlock it!",
      "Sent the unlock link to your inbox!",
      "Just messaged you!",
    ],
    requireFollow: true,
    followPromptMessage:
      "Hey {username}! Please follow our page first so I can send your freebie, then tap below.",
    followButtonLabel: "Yes, I followed!",
    notFollowingMessage:
      "Looks like you haven't followed yet! Tap Follow on our profile and press confirm again.",
    dmMessage:
      "Thanks for following, {username}! Here is your free Creator Kit:",
    buttonTitle: "Download Freebie",
    buttonUrl: "https://cylrc.com/kit",
  },
  {
    id: "grow-followers-comments",
    title: "Grow followers from comments",
    description: "Incentivize a follow whenever someone comments on your post or Reel.",
    badge: "GROWTH",
    mode: "quick",
    goals: ["GROW_FOLLOWERS"],
    triggerBucket: "COMMENT",
    name: "Grow followers from comments",
    folder: "Growth",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "follow, bonus, guide",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: true,
    followPromptMessage:
      "Tap Follow on our profile first, {username}, then click below and I'll send the bonus!",
    followButtonLabel: "I'm following!",
    notFollowingMessage:
      "Almost there! Make sure you're following first, then tap the button again.",
    dmMessage: "Welcome aboard, {username}! Here is your bonus link:",
    buttonTitle: "Open Bonus",
    buttonUrl: "https://cylrc.com/bonus",
  },
  {
    id: "affiliate-cards",
    title: "Send affiliate product links",
    description: "Include swipeable product cards with photos and links in Instagram DMs.",
    badge: "CAROUSEL",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "COMMENT",
    name: "Affiliate Product Lineup",
    folder: "Offers",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "shop, gear, links",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: false,
    messageFormat: "CAROUSEL",
    dmMessage: "Here are my top picks from this post, {username}:",
    buttonTitle: "Shop Picks",
    buttonUrl: "https://cylrc.com/shop",
    carouselCards: [
      {
        title: "Top Pick #1",
        subtitle: "Featured in this Reel",
        imageUrl: "",
        buttonTitle: "Shop Now",
        buttonUrl: "https://cylrc.com/pick-1",
      },
      {
        title: "Top Pick #2",
        subtitle: "Everyday favorite",
        imageUrl: "",
        buttonTitle: "View Details",
        buttonUrl: "https://cylrc.com/pick-2",
      },
      {
        title: "Top Pick #3",
        subtitle: "Best budget option",
        imageUrl: "",
        buttonTitle: "Check Price",
        buttonUrl: "https://cylrc.com/pick-3",
      },
    ],
  },
  {
    id: "comment-product-lineup",
    title: "Auto-reply to comment in DM",
    description: "2-stage Private Reply into a 24h product DM with an automatic check-in.",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC", "ENGAGE_AUDIENCE"],
    triggerBucket: "COMMENT",
    name: "Auto-reply to comment in DM",
    folder: "Offers",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "product, drop, shop",
    publicReplyEnabled: true,
    publicReplies: [
      "Thanks! Please see DMs.",
      "Sent you a message! Check it out!",
      "Nice! Check your DMs!",
    ],
    requireFollow: false,
    followPromptMessage:
      "I'm so excited you'd like to see what I've got on offer!",
    followButtonLabel: "See Products",
    dmMessage: "Tap below to check 'em out!",
    buttonTitle: "Click here",
    buttonUrl: "https://cylrc.com/products",
    followUpEnabled: true,
    followUpDelayHours: 1,
    followUpMessage:
      "Did you have any questions about the new drop? I'm here to help!",
  },
  {
    id: "opening-dm-followup",
    title: "Opening DM + Follow-up",
    description: "Send your link, then a gentle reminder 23 hours later inside Meta's window.",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC", "ENGAGE_AUDIENCE"],
    triggerBucket: "COMMENT",
    name: "Opening DM + Follow-up",
    folder: "Lead Magnets",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "guide, link, send",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: false,
    followPromptMessage:
      "Hey {username}! Ready for the link? Tap below and I'll send it over.",
    followButtonLabel: "Yes, send it!",
    dmMessage: "Here is the guide you requested, {username}:",
    buttonTitle: "Open Guide",
    buttonUrl: "https://cylrc.com/guide",
    followUpEnabled: true,
    followUpDelayHours: 23,
    followUpMessage:
      "Hey {username}, just checking in — did you get a chance to open the guide?",
  },
  {
    id: "solo-dm",
    title: "Solo DM",
    description: "Send your link in one immediate DM as soon as someone comments.",
    mode: "quick",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "COMMENT",
    name: "Solo DM",
    folder: "Lead Magnets",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "link, drop",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: false,
    dmMessage: "Here's your link, {username}:",
    buttonTitle: "Open Link",
    buttonUrl: "https://cylrc.com",
  },
  {
    id: "opening-dm",
    title: "Opening DM",
    description: "Start the conversation first, then send your link once they tap confirm.",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE"],
    triggerBucket: "COMMENT",
    name: "Opening DM",
    folder: "Lead Magnets",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "info, yes, interested",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: false,
    followPromptMessage:
      "Hey {username}! Thanks for reaching out — want me to drop the details here?",
    followButtonLabel: "Yes please!",
    dmMessage: "Awesome! Here are all the details you need:",
    buttonTitle: "View Details",
    buttonUrl: "https://cylrc.com/details",
  },
  {
    id: "sell-reel-comments",
    title: "Sell from Reel comments",
    description: "Turn high-intent Reel comments into direct checkout DMs.",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "COMMENT",
    name: "Sell from Reel comments",
    folder: "Offers",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "buy, order, want",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Thanks for checking out the Reel. Grab yours straight from the link below:",
    buttonTitle: "Buy Now",
    buttonUrl: "https://cylrc.com/checkout",
    button2Title: "See Details",
    button2Url: "https://cylrc.com/product",
  },
  {
    id: "comment-rsvp",
    title: "Turn comments into RSVPs",
    description: "Convert 'Comment to join' posts into instant event registrations.",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "COMMENT",
    name: "Comment to RSVP",
    folder: "Events",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "rsvp, join, seat",
    publicReplyEnabled: true,
    publicReplies: [
      "Sent your invite link!",
      "Check your DMs to save your spot!",
      "Invite sent — see you there!",
    ],
    requireFollow: false,
    dmMessage:
      "You're almost in, {username}! Tap below to confirm your seat:",
    buttonTitle: "Save My Seat",
    buttonUrl: "https://cylrc.com/rsvp",
    followUpEnabled: true,
    followUpDelayHours: 12,
    followUpMessage:
      "Quick reminder, {username} — spots are filling up! Did you lock in your RSVP?",
  },
  {
    id: "grow-youtube",
    title: "Grow your YouTube",
    description: "Send IG commenters directly to your latest video or channel subscribe CTA.",
    mode: "flow",
    goals: ["GROW_FOLLOWERS", "DRIVE_TRAFFIC"],
    triggerBucket: "COMMENT",
    name: "Grow your YouTube",
    folder: "Growth",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "video, youtube, watch",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Here is the full video on YouTube — subscribe so you don't miss the next one:",
    buttonTitle: "Watch on YouTube",
    buttonUrl: "https://youtube.com",
  },
  {
    id: "ig-to-whatsapp",
    title: "Go from Instagram to WhatsApp",
    description: "Move warm Instagram leads directly into your WhatsApp chat.",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC", "ENGAGE_AUDIENCE"],
    triggerBucket: "COMMENT",
    name: "Instagram to WhatsApp",
    folder: "Leads",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "whatsapp, chat, help",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Let's continue on WhatsApp for faster support:",
    buttonTitle: "Open WhatsApp",
    buttonUrl: "https://wa.me/15550000000",
  },
  {
    id: "story-coupons",
    title: "Give coupons in stories",
    description: "Reward Story replies with an exclusive DM discount code.",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC", "ENGAGE_AUDIENCE"],
    triggerBucket: "STORY_REPLY",
    name: "Story Coupon Drop",
    folder: "Offers",
    triggerType: "STORY_REPLY",
    matchMode: "CONTAINS",
    keywords: "code, vip, coupon",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "VIP perk unlocked, {username}! Use code STORY15 at checkout:",
    buttonTitle: "Use Coupon",
    buttonUrl: "https://cylrc.com/shop",
    followUpEnabled: true,
    followUpDelayHours: 18,
    followUpMessage:
      "Just a heads-up, {username} — your STORY15 code expires soon!",
  },
  {
    id: "story-collabs",
    title: "Get more collabs from Story replies",
    description: "Auto-reply to sponsorship and collaboration inquiries from Stories.",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE"],
    triggerBucket: "STORY_REPLY",
    name: "Story Collab Inquiries",
    folder: "Inbox",
    triggerType: "STORY_REPLY",
    matchMode: "CONTAINS",
    keywords: "collab, sponsor, partner",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Thanks for reaching out about a collab, {username}! Here's our media kit and booking link:",
    buttonTitle: "Media Kit",
    buttonUrl: "https://cylrc.com/media-kit",
    button2Title: "Book a Call",
    button2Url: "https://cylrc.com/book",
  },
  {
    id: "story-faqs",
    title: "Answer FAQs from story replies",
    description: "Reply to common Story questions instantly with typo-safe fuzzy matching.",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE"],
    triggerBucket: "STORY_REPLY",
    name: "Story FAQ Responder",
    folder: "Inbox",
    triggerType: "STORY_REPLY",
    matchMode: "FUZZY",
    keywords: "faq, help, shipping, size",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Happy to help, {username}! Here are quick answers to our most asked questions:",
    buttonTitle: "View FAQs",
    buttonUrl: "https://cylrc.com/faq",
  },
  {
    id: "live-offers",
    title: "Send offers in DMs during Live",
    description: "Capture 'Where is this from?' comments live (public replies off per Meta Live rules).",
    badge: "LIVE",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC", "ENGAGE_AUDIENCE"],
    triggerBucket: "LIVE_COMMENT",
    name: "IG Live Offer Drop",
    folder: "Live",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "where, buy, drop, live",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Thanks for tuning into the Live, {username}! Here's the offer we just featured:",
    buttonTitle: "Grab Live Offer",
    buttonUrl: "https://cylrc.com/live-offer",
  },
  {
    id: "course-launch",
    title: "DM your course like a closer",
    description: "Give early-access followers a DM sneak peek and follow-up nudge.",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC", "ENGAGE_AUDIENCE"],
    triggerBucket: "DM",
    name: "Course Launch Closer",
    folder: "Offers",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "course, waitlist, launch",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Early access is open — take a sneak peek at the full curriculum here:",
    buttonTitle: "View Curriculum",
    buttonUrl: "https://cylrc.com/course",
    followUpEnabled: true,
    followUpDelayHours: 23,
    followUpMessage:
      "Have any questions before enrollment closes, {username}? Reply here anytime!",
  },
  {
    id: "run-giveaway",
    title: "Run a giveaway",
    description: "Verify followers on giveaway comments and send entry confirmation automatically.",
    badge: "GROWTH",
    mode: "flow",
    goals: ["GROW_FOLLOWERS", "ENGAGE_AUDIENCE"],
    triggerBucket: "COMMENT",
    name: "Instagram Giveaway",
    folder: "Growth",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "win, enter, giveaway",
    publicReplyEnabled: true,
    publicReplies: [
      "Check DMs to complete your entry!",
      "Sent your entry step to DMs!",
      "Almost entered — check your inbox!",
    ],
    requireFollow: true,
    followPromptMessage:
      "To lock in your giveaway entry, {username}, make sure you're following our page and tap below!",
    followButtonLabel: "Confirm Entry",
    notFollowingMessage:
      "Tap Follow first to count your entry, then hit Confirm Entry again!",
    dmMessage:
      "You're officially entered, {username}! Good luck — winner announced soon:",
    buttonTitle: "Giveaway Rules",
    buttonUrl: "https://cylrc.com/giveaway",
  },
];

export function getTemplateById(id: string | null | undefined) {
  if (!id) return undefined;
  return AUTOMATION_TEMPLATES.find((t) => t.id === id);
}
