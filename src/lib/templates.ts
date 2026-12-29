import type {
  CarouselCardItem,
  MatchMode,
  TriggerType,
} from "@/components/workspace/types";

export type TemplateGoal =
  | "GROW_FOLLOWERS"
  | "ENGAGE_AUDIENCE"
  | "DRIVE_TRAFFIC";

export type TemplateTriggerBucket =
  | "COMMENT"
  | "DM"
  | "STORY_REPLY"
  | "LIVE_COMMENT";

export type TemplateBadge = "POPULAR" | "AI";

export interface AutomationTemplate {
  id: string;
  title: string;
  description: string;
  badges?: TemplateBadge[];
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
  "Thanks! Please see DMs.",
  "Sent you a message! Check it out!",
  "Nice! Check your DMs!",
];

// Mirrors ManyChat's live Instagram template gallery order, builder types, and filter buckets.
// Duplicate "Respond to all your DMs" card from ManyChat's Discover section is omitted here.
export const AUTOMATION_TEMPLATES: AutomationTemplate[] = [
  // Recommended (3)
  {
    id: "comment-link",
    title: "Auto-DM links from comments",
    description: "Send a link when people comment on a post or reel",
    badges: ["POPULAR"],
    recommended: true,
    mode: "quick",
    goals: ["DRIVE_TRAFFIC"],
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
      "Hey there! So happy you're here — click below and I'll send you the link in just a sec.",
    followButtonLabel: "Send me the link",
    dmMessage:
      "Hey {username}! Thanks for commenting. Here is the link you asked for:",
    buttonTitle: "Open Link",
    buttonUrl: "https://cylrc.com/resource",
  },
  {
    id: "story-reply",
    title: "Generate leads with stories",
    description: "Use limited-time offers in your Stories to convert leads",
    recommended: true,
    mode: "quick",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "STORY_REPLY",
    name: "Generate leads with stories",
    folder: "Offers",
    triggerType: "STORY_REPLY",
    matchMode: "CONTAINS",
    keywords: "save, offer, deal",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Thanks for replying to my Story. Use code SAVE20 before midnight:",
    buttonTitle: "Claim Offer",
    buttonUrl: "https://cylrc.com/offer",
  },
  {
    id: "dm-keyword",
    title: "Respond to all your DMs",
    description: "Auto-send customized replies when people DM you",
    recommended: true,
    mode: "quick",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "Respond to all your DMs",
    folder: "Inbox",
    triggerType: "DM",
    matchMode: "ANY",
    keywords: "",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Thanks for reaching out, {username}! Here is everything you need to know:",
    buttonTitle: "View Details",
    buttonUrl: "https://cylrc.com/details",
  },

  // Discover more Templates (26 unique — exact ManyChat order)
  {
    id: "grow-followers-comments-qa",
    title: "Grow followers from comments",
    description: "Incentivize a follow to grow your account",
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
      "Hey {username}! Follow our page first so I can send your bonus link, then tap below.",
    followButtonLabel: "Yes, I followed!",
    notFollowingMessage:
      "Looks like you haven't followed yet! Tap Follow on our profile and press confirm again.",
    dmMessage: "Welcome aboard, {username}! Here is your bonus link:",
    buttonTitle: "Open Bonus",
    buttonUrl: "https://cylrc.com/bonus",
  },
  {
    id: "affiliate-cards",
    title: "Send affiliate product links",
    description:
      "Include product card with photos and links of your affiliate collabs",
    mode: "quick",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "COMMENT",
    name: "Send affiliate product links",
    folder: "Offers",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "shop, link, gear",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: false,
    messageFormat: "CAROUSEL",
    dmMessage: "Here are my affiliate picks from this post, {username}:",
    buttonTitle: "Shop All Picks",
    buttonUrl: "https://cylrc.com/shop",
    carouselCards: [
      {
        title: "Featured Pick #1",
        subtitle: "Seen in this Reel",
        imageUrl: "",
        buttonTitle: "Shop Now",
        buttonUrl: "https://cylrc.com/pick-1",
      },
      {
        title: "Featured Pick #2",
        subtitle: "Everyday favorite",
        imageUrl: "",
        buttonTitle: "View Details",
        buttonUrl: "https://cylrc.com/pick-2",
      },
      {
        title: "Featured Pick #3",
        subtitle: "Best value option",
        imageUrl: "",
        buttonTitle: "Check Price",
        buttonUrl: "https://cylrc.com/pick-3",
      },
    ],
  },
  {
    id: "automate-with-ai",
    title: "Automate conversations with AI",
    description:
      "Let AI collect info, pitch your offer, and even recommend what to buy — without breaking a sweat",
    badges: ["AI"],
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE"],
    triggerBucket: "DM",
    name: "Automate conversations with AI",
    folder: "Inbox",
    triggerType: "DM",
    matchMode: "ANY",
    keywords: "",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Tell me what you're looking for and I'll send the best option right over:",
    buttonTitle: "Browse Options",
    buttonUrl: "https://cylrc.com/offers",
  },
  {
    id: "comment-product-lineup",
    title: "Auto-reply to comment in DM",
    description: "Send a product lineup in Instagram DMs",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "COMMENT",
    name: "Auto-reply to comment in DM",
    folder: "Offers",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "product, drop, shop",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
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
    id: "auto-send-links-dm",
    title: "Auto-send links in DM",
    description:
      "Automate DMs to send followers to your website. Sick of saying “link in bio” like a broken record? Just slide your website link right into their DMs",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "Auto-send links in DM",
    folder: "Lead Magnets",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "link, website, site",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Skip the link in bio — here's the direct website link:",
    buttonTitle: "Open Website",
    buttonUrl: "https://cylrc.com",
  },
  {
    id: "follow-gate",
    title: "Follow first, then freebie",
    description:
      "Wanna freebie? Gotta follow first. Reward the fans, not the lurkers.",
    mode: "flow",
    goals: ["GROW_FOLLOWERS"],
    triggerBucket: "COMMENT",
    name: "Follow first, then freebie",
    folder: "Growth",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "freebie, kit, template",
    publicReplyEnabled: true,
    publicReplies: [
      "Check your DMs to unlock it!",
      "Sent the unlock step to your inbox!",
      "Just messaged you!",
    ],
    requireFollow: true,
    followPromptMessage:
      "Hey {username}! Please follow our page first to unlock the freebie, then tap below.",
    followButtonLabel: "Yes, I followed!",
    notFollowingMessage:
      "Looks like you haven't followed yet! Tap Follow on our profile and press confirm again.",
    dmMessage:
      "Thanks for following, {username}! Here is your freebie download:",
    buttonTitle: "Download Freebie",
    buttonUrl: "https://cylrc.com/freebie",
  },
  {
    id: "grow-email-list",
    title: "Grow your email list",
    description: "Collect emails on Instagram with a freebie offer",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "Grow your email list",
    folder: "Leads",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "email, newsletter, freebie",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Reply with your email address below and I'll send the freebie straight to your inbox:",
    buttonTitle: "Or Sign Up Here",
    buttonUrl: "https://cylrc.com/newsletter",
  },
  {
    id: "run-giveaway",
    title: "Run a giveaway",
    description:
      "Run a giveaway to grow Instagram followers. Want your IG comment section to look like a Black Friday line? Run a giveaway. People love free stuff, and they’ll happily engage with your content to get it",
    mode: "flow",
    goals: ["GROW_FOLLOWERS", "ENGAGE_AUDIENCE"],
    triggerBucket: "COMMENT",
    name: "Run a giveaway",
    folder: "Growth",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "win, enter, giveaway",
    publicReplyEnabled: true,
    publicReplies: [
      "Check DMs to finish your entry!",
      "Sent your giveaway entry step!",
      "Almost entered — check your inbox!",
    ],
    requireFollow: true,
    followPromptMessage:
      "To lock in your entry, {username}, follow our page first and tap Confirm Entry below!",
    followButtonLabel: "Confirm Entry",
    notFollowingMessage:
      "Tap Follow first so your entry counts, then hit Confirm Entry again!",
    dmMessage:
      "You're officially entered, {username}! Winner will be announced soon:",
    buttonTitle: "Giveaway Rules",
    buttonUrl: "https://cylrc.com/giveaway",
  },
  {
    id: "grow-followers-comments-fb",
    title: "Grow followers from comments",
    description: "Incentivize a follow to grow your account",
    mode: "flow",
    goals: ["GROW_FOLLOWERS"],
    triggerBucket: "COMMENT",
    name: "Grow followers from comments (Flow)",
    folder: "Growth",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "follow, guide, send",
    publicReplyEnabled: true,
    publicReplies: DEFAULT_REPLIES,
    requireFollow: true,
    followPromptMessage:
      "Follow our account first, {username}, then tap below to unlock the link!",
    followButtonLabel: "I followed!",
    notFollowingMessage:
      "Not seeing your follow yet — tap Follow on our profile and press confirm again.",
    dmMessage: "Thanks for following, {username}! Here's what I promised:",
    buttonTitle: "Open Link",
    buttonUrl: "https://cylrc.com/resource",
  },
  {
    id: "grow-youtube",
    title: "Grow your YouTube",
    description:
      "Get YouTube subscribers via IG DMs. Turn your IG audience into YouTube subscribers without begging. Just sneak that subscribe CTA into your DMs like a smooth operator",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "Grow your YouTube",
    folder: "Growth",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "youtube, video, watch",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Here's the full video on YouTube — subscribe so you don't miss the next drop:",
    buttonTitle: "Watch on YouTube",
    buttonUrl: "https://youtube.com",
  },
  {
    id: "opening-dm-followup",
    title: "Opening DM + Follow-up",
    description:
      "Send your link, then a reminder 23 hours later if they haven’t clicked it.",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "Opening DM + Follow-up",
    folder: "Lead Magnets",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "guide, link, send",
    publicReplyEnabled: false,
    requireFollow: false,
    followPromptMessage:
      "Hey {username}! Ready for the link? Tap below and I'll send it over.",
    followButtonLabel: "Yes, send it!",
    dmMessage: "Here is the link you asked for, {username}:",
    buttonTitle: "Open Link",
    buttonUrl: "https://cylrc.com/guide",
    followUpEnabled: true,
    followUpDelayHours: 23,
    followUpMessage:
      "Hey {username}, just checking in — did you get a chance to check out the link above?",
  },
  {
    id: "recognize-questions-ai",
    title: "Recognize questions in DM with AI",
    description: "Identify and respond to common user inquiries",
    badges: ["AI"],
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "Recognize questions in DM with AI",
    folder: "Inbox",
    triggerType: "DM",
    matchMode: "FUZZY",
    keywords: "help, question, price, shipping, how",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Great question, {username}! Here's our quick FAQ hub — or reply here and we'll jump in:",
    buttonTitle: "Open FAQs",
    buttonUrl: "https://cylrc.com/faq",
  },
  {
    id: "solo-dm",
    title: "Solo DM",
    description:
      "Send your link in one DM as soon as someone comments on the post.",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "DM",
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
    description:
      "Start the conversation first, then send your link once they reply.",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE"],
    triggerBucket: "DM",
    name: "Opening DM",
    folder: "Lead Magnets",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "info, yes, hi",
    publicReplyEnabled: false,
    requireFollow: false,
    followPromptMessage:
      "Hey {username}! Thanks for reaching out — want me to send the link?",
    followButtonLabel: "Yes please!",
    dmMessage: "Awesome! Here are all the details you asked for:",
    buttonTitle: "View Details",
    buttonUrl: "https://cylrc.com/details",
  },
  {
    id: "story-collabs",
    title: "Get more collabs from Story replies",
    description:
      "When your Story sparks collab requests, your automation’s got answers — so you don’t have to copy-paste all day",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "STORY_REPLY",
    name: "Get more collabs from Story replies",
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
    id: "story-coupons",
    title: "Give coupons in stories",
    description:
      "Someone watched your story? Treat ‘em like a VIP with a secret DM coupon",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "STORY_REPLY",
    name: "Give coupons in stories",
    folder: "Offers",
    triggerType: "STORY_REPLY",
    matchMode: "CONTAINS",
    keywords: "code, vip, coupon",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage: "VIP perk unlocked, {username}! Use code STORY15 at checkout:",
    buttonTitle: "Use Coupon",
    buttonUrl: "https://cylrc.com/shop",
    followUpEnabled: true,
    followUpDelayHours: 18,
    followUpMessage:
      "Heads-up, {username} — your STORY15 coupon expires soon!",
  },
  {
    id: "gamify-ig-live",
    title: "Gamify Instagram live",
    description:
      "Want more comments and sales during Lives? Turn your audience into contestants with DM-triggered giveaways",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE"],
    triggerBucket: "LIVE_COMMENT",
    name: "Gamify Instagram live",
    folder: "Live",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "win, play, enter",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "You're in the Live giveaway, {username}! Tap below for the bonus entry details:",
    buttonTitle: "Bonus Entry",
    buttonUrl: "https://cylrc.com/live-giveaway",
  },
  {
    id: "live-offers",
    title: "Send offers in DMs during Live",
    description:
      "Every “WHERE IS THIS FROM?” moment is a missed sale — unless your automation’s on it. Catch ‘em while the vibes are hot",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "LIVE_COMMENT",
    name: "Send offers in DMs during Live",
    folder: "Live",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "where, buy, drop",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Thanks for tuning in live, {username}! Here's the offer we just featured:",
    buttonTitle: "Grab Live Offer",
    buttonUrl: "https://cylrc.com/live-offer",
  },
  {
    id: "sell-reel-comments",
    title: "Sell from Reel comments",
    description:
      "A reel got people talking? Slide into their DMs with something worth buying",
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
      "Hey {username}! Thanks for watching the Reel — grab yours right here:",
    buttonTitle: "Buy Now",
    buttonUrl: "https://cylrc.com/checkout",
    button2Title: "See Details",
    button2Url: "https://cylrc.com/product",
  },
  {
    id: "ig-to-whatsapp",
    title: "Go from Instagram to WhatsApp",
    description: "Get Instagram followers to move to WhatsApp",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "Go from Instagram to WhatsApp",
    folder: "Leads",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "whatsapp, chat, support",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Let's continue on WhatsApp for faster support:",
    buttonTitle: "Open WhatsApp",
    buttonUrl: "https://wa.me/15550000000",
  },
  {
    id: "comment-rsvp",
    title: "Turn comments into RSVPs",
    description:
      "“Comment to join” becomes “You're registered.” No forms, no fuss",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "COMMENT",
    name: "Turn comments into RSVPs",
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
    dmMessage: "You're almost in, {username}! Confirm your seat below:",
    buttonTitle: "Save My Seat",
    buttonUrl: "https://cylrc.com/rsvp",
    followUpEnabled: true,
    followUpDelayHours: 12,
    followUpMessage:
      "Quick reminder, {username} — spots are filling up! Did you lock in your RSVP?",
  },
  {
    id: "qualify-quiz",
    title: "Qualify with a quiz",
    description:
      "People love to talk about themselves. So, let ‘em. Quiz ‘em, tag ‘em, and send the right offer at the right time.",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "Qualify with a quiz",
    folder: "Leads",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "quiz, start, recommend",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Let's find the best fit for you, {username}! Pick an option below:",
    buttonTitle: "Option A: Beginner",
    buttonUrl: "https://cylrc.com/starter",
    button2Title: "Option B: Pro",
    button2Url: "https://cylrc.com/pro",
  },
  {
    id: "course-launch",
    title: "DM your course like a closer",
    description:
      "Give followers early access to a new launch. Instagram launch day chaos? Not anymore. Let followers DM you for a sneak peek and serve up your new product instantly",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "DM your course like a closer",
    folder: "Offers",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "course, waitlist, launch",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Hey {username}! Early access is open — sneak a peek at the full curriculum here:",
    buttonTitle: "View Curriculum",
    buttonUrl: "https://cylrc.com/course",
    followUpEnabled: true,
    followUpDelayHours: 23,
    followUpMessage:
      "Have any questions before enrollment closes, {username}? Reply here anytime!",
  },
  {
    id: "trigger-ig-live",
    title: "Trigger DMs during IG Live",
    description:
      "Use Lives to spark DMs, drop links, and collect leads while eyeballs are actually on you",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "LIVE_COMMENT",
    name: "Trigger DMs during IG Live",
    folder: "Live",
    triggerType: "COMMENT",
    matchMode: "CONTAINS",
    keywords: "link, live, info",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Glad you're watching Live, {username}! Here's the link I just mentioned:",
    buttonTitle: "Open Live Link",
    buttonUrl: "https://cylrc.com/live",
  },
  {
    id: "grow-sms-list",
    title: "Grow an SMS list",
    description:
      "Did we just become text friends? Get Instagram followers on your SMS list",
    mode: "flow",
    goals: ["DRIVE_TRAFFIC"],
    triggerBucket: "DM",
    name: "Grow an SMS list",
    folder: "Leads",
    triggerType: "DM",
    matchMode: "CONTAINS",
    keywords: "sms, text, vip",
    publicReplyEnabled: false,
    requireFollow: false,
    dmMessage:
      "Want VIP text alerts, {username}? Reply with your phone number below (or sign up here):",
    buttonTitle: "Join SMS List",
    buttonUrl: "https://cylrc.com/sms",
  },
  {
    id: "story-faqs",
    title: "Answer FAQs from story replies",
    description: "Reply to your followers’ questions ASAP",
    mode: "flow",
    goals: ["ENGAGE_AUDIENCE", "DRIVE_TRAFFIC"],
    triggerBucket: "STORY_REPLY",
    name: "Answer FAQs from story replies",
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
];

export function getTemplateById(id: string | null | undefined) {
  if (!id) return undefined;
  return AUTOMATION_TEMPLATES.find((t) => t.id === id);
}
