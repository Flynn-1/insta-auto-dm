export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface Account {
  id: string;
  igUserId: string;
  platform?: "INSTAGRAM" | "FACEBOOK";
  username: string;
  name: string | null;
  profilePictureUrl: string | null;
  tokenExpiresAt: string;
  isActive: boolean;
  _count?: { rules: number; dmJobs: number };
}

export interface MediaItem {
  id: string;
  caption?: string;
  media_type: string;
  thumbnail_url?: string;
  media_url?: string;
}

export type TriggerType =
  | "COMMENT"
  | "LIVE_COMMENT"
  | "DM"
  | "CLICK_TO_DM_AD"
  | "STORY_REPLY"
  | "STORY_MENTION"
  | "WELCOME"
  | "DEFAULT_FALLBACK";

export const TRIGGER_TYPE_OPTIONS: Array<{
  value: TriggerType;
  label: string;
  shortLabel: string;
}> = [
  { value: "COMMENT", label: "Comment on Post / Reel", shortLabel: "Comment" },
  { value: "DM", label: "Incoming Direct Message", shortLabel: "DM" },
  { value: "STORY_REPLY", label: "Instagram Story Reply", shortLabel: "Story Reply" },
  { value: "STORY_MENTION", label: "Instagram Story Mention", shortLabel: "Story Mention" },
  { value: "WELCOME", label: "Welcome Message (New Thread)", shortLabel: "Welcome" },
  { value: "DEFAULT_FALLBACK", label: "Default Fallback Reply", shortLabel: "Fallback" },
];

export type StepType =
  | "MESSAGE"
  | "QUICK_REPLY"
  | "DELAY"
  | "WAIT_FOR_INPUT"
  | "CONDITION"
  | "WEBHOOK"
  | "FOLLOW_UP_NUDGE";

export interface AutomationStepItem {
  id?: string;
  order: number;
  stepType: StepType;
  config: Record<string, unknown>;
}

export interface Rule {
  id: string;
  accountId: string;
  name: string;
  triggerType: TriggerType;
  mediaId: string;
  mediaCaption: string | null;
  keywords: string;
  matchMode: "CONTAINS" | "EXACT" | "ANY";
  dmMessage: string;
  buttonTitle: string | null;
  buttonUrl: string | null;
  button2Title?: string | null;
  button2Url?: string | null;
  trackLinks?: boolean;
  publicReplyEnabled: boolean;
  publicReplyText: string | null;
  requireFollow?: boolean;
  followPromptMessage?: string | null;
  followButtonLabel?: string | null;
  notFollowingMessage?: string | null;
  cooldownHours?: number;
  outboundWebhookUrl?: string | null;
  outboundWebhookSecret?: string | null;
  isActive: boolean;
  triggerCount: number;
  clicks?: number;
  account?: { id: string; username: string };
}

export interface DmJob {
  id: string;
  triggerType: string;
  recipientUsername: string | null;
  recipientId: string;
  triggerText: string | null;
  dmMessage: string;
  status: string;
  attempts: number;
  errorMessage: string | null;
  createdAt: string;
  rule?: { id: string; name: string } | null;
}

export interface WebhookLog {
  id: string;
  eventType: string;
  summary: string;
  payloadJson: string;
  createdAt: string;
}

export interface Stats {
  sentCount: number;
  pendingCount: number;
  awaitingFollowCount: number;
  failedCount: number;
  activeRules: number;
  totalClicks: number;
  flowsWaitingCount?: number;
  flowsDelayedCount?: number;
}

export interface RuleFunnelStat {
  ruleId: string;
  name: string;
  triggerType: string;
  isActive: boolean;
  triggered: number;
  followPrompted: number;
  sent: number;
  failed: number;
  clicks: number;
  ctrPercent: number;
}

export interface DailyClickPoint {
  date: string;
  clicks: number;
}

export interface AnalyticsTotals {
  triggered: number;
  followPrompted: number;
  sent: number;
  failed: number;
  clicks: number;
  ctrPercent: number;
}

export interface AnalyticsResponse {
  rules: RuleFunnelStat[];
  dailyClicks: DailyClickPoint[];
  totals: AnalyticsTotals;
  conversions?: {
    bookedCalls: number;
    orders: number;
    revenueUsd: number;
  };
}

export interface ContactItem {
  id: string;
  accountId: string;
  igUserId: string;
  username: string | null;
  name: string | null;
  avatarUrl?: string | null;
  email: string | null;
  phone: string | null;
  tags: string[];
  customFields: Record<string, unknown>;
  lastInteractionAt: string;
  createdAt: string;
  updatedAt: string;
  account?: { id: string; username: string };
}

export interface RuleFormValues {
  name: string;
  triggerType: TriggerType;
  mediaId: string;
  keywords: string;
  matchMode: "CONTAINS" | "EXACT" | "ANY";
  dmMessage: string;
  buttonTitle: string;
  buttonUrl: string;
  button2Title: string;
  button2Url: string;
  trackLinks: boolean;
  publicReplyEnabled: boolean;
  publicReplyText: string;
  requireFollow: boolean;
  followPromptMessage: string;
  followButtonLabel: string;
  notFollowingMessage: string;
  cooldownHours: number;
  outboundWebhookUrl: string;
  outboundWebhookSecret: string;
}

export interface RuleTemplate {
  id: string;
  title: string;
  description: string;
  tag: string;
  values: RuleFormValues;
}

export const DEFAULT_FORM_VALUES: RuleFormValues = {
  name: "Reel Link Drop",
  triggerType: "COMMENT",
  mediaId: "ALL",
  keywords: "link, guide, send",
  matchMode: "CONTAINS",
  dmMessage: "Hey {username}! Thanks for commenting. Here is the link you asked for:",
  buttonTitle: "Open Link",
  buttonUrl: "https://cylrc.com/resource",
  button2Title: "",
  button2Url: "",
  trackLinks: true,
  publicReplyEnabled: true,
  publicReplyText: "Just sent it to your DMs!\nCheck your inbox!",
  requireFollow: false,
  followPromptMessage:
    "Hey {username}! Please follow our page first so I can send you the link, then tap the button below.",
  followButtonLabel: "Yes, I followed!",
  notFollowingMessage:
    "It looks like you haven't followed yet! Tap Follow on our profile, then press the button below to verify.",
  cooldownHours: 0,
  outboundWebhookUrl: "",
  outboundWebhookSecret: "",
};

export const STARTER_TEMPLATES: RuleTemplate[] = [
  {
    id: "reel-lead-magnet",
    title: "Reel Lead Magnet",
    description: "Comment a keyword to receive a free resource with rotating public replies.",
    tag: "Comment → DM",
    values: {
      ...DEFAULT_FORM_VALUES,
      name: "Reel Lead Magnet",
      keywords: "link, guide, freebie",
      dmMessage:
        "Hey {username}! Here is the free guide you asked for. Tap below to grab it:",
      buttonTitle: "Download Guide",
      buttonUrl: "https://cylrc.com/guide",
      button2Title: "Watch Tutorial",
      button2Url: "https://cylrc.com/tutorial",
      publicReplyEnabled: true,
      publicReplyText:
        "Just sent it to your DMs!\nCheck your message requests!\nOn its way to your inbox!",
      requireFollow: false,
    },
  },
  {
    id: "follow-gated-freebie",
    title: "Follow-Gated Freebie",
    description: "Verify the commenter follows your account before unlocking the final DM link.",
    tag: "Follow Gate",
    values: {
      ...DEFAULT_FORM_VALUES,
      name: "Follow-Gated Freebie",
      keywords: "kit, template, send",
      dmMessage:
        "Thanks for following, {username}! Your exclusive template is unlocked below:",
      buttonTitle: "Unlock Template",
      buttonUrl: "https://cylrc.com/template",
      publicReplyEnabled: true,
      publicReplyText: "Sent! Check your DMs to unlock it.",
      requireFollow: true,
    },
  },
  {
    id: "story-flash-offer",
    title: "Story Flash Offer",
    description: "Deliver a discount code when followers reply to your Instagram Story.",
    tag: "Story Reply",
    values: {
      ...DEFAULT_FORM_VALUES,
      name: "Story Flash Offer",
      triggerType: "STORY_REPLY",
      keywords: "save, offer, deal",
      dmMessage:
        "Hey {username}! Use code SAVE20 at checkout before midnight to claim 20% off:",
      buttonTitle: "Claim 20% Off",
      buttonUrl: "https://cylrc.com/offer",
      publicReplyEnabled: false,
      requireFollow: false,
    },
  },
  {
    id: "dm-pricing-reply",
    title: "DM Pricing Reply",
    description: "Answer pricing inquiries automatically with packages and a booking link.",
    tag: "DM Keyword",
    values: {
      ...DEFAULT_FORM_VALUES,
      name: "DM Pricing Reply",
      triggerType: "DM",
      keywords: "price, pricing, rate, cost",
      dmMessage:
        "Thanks for reaching out, {username}! Here are our packages and calendar link:",
      buttonTitle: "View Packages",
      buttonUrl: "https://cylrc.com/pricing",
      button2Title: "Book a Call",
      button2Url: "https://cylrc.com/call",
      publicReplyEnabled: false,
      requireFollow: false,
    },
  },
];

export function ruleToFormValues(rule: Rule): RuleFormValues {
  return {
    name: rule.name,
    triggerType: rule.triggerType,
    mediaId: rule.mediaId || "ALL",
    keywords: rule.keywords || "",
    matchMode: rule.matchMode,
    dmMessage: rule.dmMessage,
    buttonTitle: rule.buttonTitle || "",
    buttonUrl: rule.buttonUrl || "",
    button2Title: rule.button2Title || "",
    button2Url: rule.button2Url || "",
    trackLinks: rule.trackLinks ?? true,
    publicReplyEnabled: rule.publicReplyEnabled,
    publicReplyText: rule.publicReplyText || "",
    requireFollow: Boolean(rule.requireFollow),
    followPromptMessage:
      rule.followPromptMessage || DEFAULT_FORM_VALUES.followPromptMessage,
    followButtonLabel:
      rule.followButtonLabel || DEFAULT_FORM_VALUES.followButtonLabel,
    notFollowingMessage:
      rule.notFollowingMessage || DEFAULT_FORM_VALUES.notFollowingMessage,
    cooldownHours: rule.cooldownHours ?? 0,
    outboundWebhookUrl: rule.outboundWebhookUrl || "",
    outboundWebhookSecret: rule.outboundWebhookSecret || "",
  };
}
