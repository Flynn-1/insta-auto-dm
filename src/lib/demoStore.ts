import {
  DEFAULT_FOLLOW_BUTTON,
  DEFAULT_FOLLOW_PROMPT,
  DEFAULT_NOT_FOLLOWING,
  interpolateMessage,
  makeShortCode,
  matchesKeywords,
} from "./automation";
import { encryptToken } from "./crypto";
import type {
  AnalyticsResponse,
  DailyClickPoint,
  RuleFunnelStat,
  TriggerType,
} from "@/components/portal/types";
import type {
  AiAgentConfigItem,
  AiProvider,
  AiTriggerMode,
  BasicSettingsItem,
  ConversationStarter,
  SmtpConfigItem,
} from "@/components/workspace/types";

export const DEMO_USER_ID = "demo-preview-user";

export const DEMO_USER = {
  id: DEMO_USER_ID,
  name: "Alex Rivera",
  email: "demo@autodm.local",
  role: "OWNER",
};

export function isDemoModeEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_DEMO_MODE === "true"
  );
}

export function isDemoUser(user: { id: string } | null | undefined): boolean {
  return isDemoModeEnabled() && user?.id === DEMO_USER_ID;
}

interface DemoAccount {
  id: string;
  igUserId: string;
  platform: "INSTAGRAM" | "FACEBOOK";
  username: string;
  name: string | null;
  profilePictureUrl: string | null;
  tokenExpiresAt: string;
  isActive: boolean;
  createdAt: string;
}

interface DemoTrackedLink {
  code: string;
  ruleId: string;
  targetUrl: string;
  clicks: number;
}

interface DemoClickEvent {
  ruleId: string;
  createdAt: string;
}

interface DemoRule {
  id: string;
  accountId: string;
  name: string;
  folder: string | null;
  triggerType: TriggerType;
  mediaId: string;
  mediaCaption: string | null;
  mediaThumbnail: string | null;
  keywords: string;
  matchMode: "CONTAINS" | "EXACT" | "FUZZY" | "ANY";
  dmMessage: string;
  buttonTitle: string | null;
  buttonUrl: string | null;
  button2Title: string | null;
  button2Url: string | null;
  carouselJson: string | null;
  trackLinks: boolean;
  publicReplyEnabled: boolean;
  publicReplyText: string | null;
  requireFollow: boolean;
  followPromptMessage: string | null;
  followButtonLabel: string | null;
  notFollowingMessage: string | null;
  followUpEnabled: boolean;
  followUpDelayHours: number;
  followUpMessage: string | null;
  cooldownHours: number;
  outboundWebhookUrl: string | null;
  outboundWebhookSecret: string | null;
  isActive: boolean;
  triggerCount: number;
  clicks: number;
  createdAt: string;
}

interface DemoJob {
  id: string;
  accountId: string;
  ruleId: string | null;
  triggerType: string;
  recipientId: string;
  recipientUsername: string | null;
  triggerText: string | null;
  dmMessage: string;
  status: "PENDING" | "AWAITING_FOLLOW" | "SENT" | "FAILED";
  attempts: number;
  errorMessage: string | null;
  createdAt: string;
}

interface DemoWebhook {
  id: string;
  eventType: string;
  summary: string;
  payloadJson: string;
  createdAt: string;
}

export interface DemoStoredAiConfig extends AiAgentConfigItem {
  apiKeyEnc: string | null;
}

export interface DemoStoredSmtpConfig extends SmtpConfigItem {
  passwordEnc: string | null;
}

export interface DemoRuleStep {
  id: string;
  ruleId: string;
  order: number;
  stepType: string;
  config: Record<string, unknown>;
}

interface DemoState {
  accounts: DemoAccount[];
  rules: DemoRule[];
  trackedLinks: DemoTrackedLink[];
  clickEvents: DemoClickEvent[];
  jobs: DemoJob[];
  webhooks: DemoWebhook[];
  basicSettings: Record<string, BasicSettingsItem>;
  aiConfigs?: Record<string, DemoStoredAiConfig>;
  smtpConfigs?: Record<string, DemoStoredSmtpConfig>;
  ruleSteps?: Record<string, DemoRuleStep[]>;
}

const DEMO_MEDIA = [
  {
    id: "demo_reel_1",
    caption: 'Comment "LINK" to get my free 2026 Creator Kit!',
    media_type: "VIDEO",
    media_product_type: "REELS",
  },
  {
    id: "demo_reel_3",
    caption: 'Reply "PRICING" for our 2026 studio packages.',
    media_type: "VIDEO",
    media_product_type: "REELS",
  },
  {
    id: "demo_post_2",
    caption: 'Drop "GUIDE" below and I will DM you the full checklist.',
    media_type: "IMAGE",
    media_product_type: "FEED",
  },
  {
    id: "demo_post_4",
    caption: "Carousel: 5 Instagram hooks that doubled our Reel saves.",
    media_type: "CAROUSEL_ALBUM",
    media_product_type: "FEED",
  },
  {
    id: "demo_story_1",
    caption: 'Story: Reply "TEMPLATE" for today’s Notion link.',
    media_type: "IMAGE",
    media_product_type: "STORY",
  },
  {
    id: "demo_live_1",
    caption: 'Live Q&A: Comment "VIP" during stream for bonus access.',
    media_type: "VIDEO",
    media_product_type: "LIVE",
  },
];

const DEMO_FB_MEDIA = [
  {
    id: "demo_fb_reel_1",
    caption: 'Facebook Reel: Comment "LINK" to get our 2026 Studio Blueprint!',
    media_type: "VIDEO",
    media_product_type: "REELS",
  },
  {
    id: "demo_fb_reel_2",
    caption: 'Facebook Reel: Drop "GUIDE" below for our Page Growth checklist.',
    media_type: "VIDEO",
    media_product_type: "REELS",
  },
  {
    id: "demo_fb_post_1",
    caption: 'Page Post: Comment "PRICING" for our 2026 studio packages.',
    media_type: "IMAGE",
    media_product_type: "FEED",
  },
];

function createSeedClickEvents(now: number): DemoClickEvent[] {
  const dayMs = 24 * 60 * 60 * 1000;
  const distribution: Array<{
    daysAgo: number;
    rule1: number;
    rule2: number;
    fb1: number;
  }> = [
    { daysAgo: 6, rule1: 3, rule2: 1, fb1: 1 },
    { daysAgo: 5, rule1: 4, rule2: 2, fb1: 2 },
    { daysAgo: 4, rule1: 2, rule2: 1, fb1: 0 },
    { daysAgo: 3, rule1: 6, rule2: 2, fb1: 2 },
    { daysAgo: 2, rule1: 5, rule2: 1, fb1: 1 },
    { daysAgo: 1, rule1: 4, rule2: 2, fb1: 2 },
    { daysAgo: 0, rule1: 5, rule2: 2, fb1: 1 },
  ];
  const events: DemoClickEvent[] = [];
  for (const row of distribution) {
    const base = now - row.daysAgo * dayMs;
    for (let i = 0; i < row.rule1; i += 1) {
      events.push({
        ruleId: "demo_rule_1",
        createdAt: new Date(base - i * 1000 * 60).toISOString(),
      });
    }
    for (let i = 0; i < row.rule2; i += 1) {
      events.push({
        ruleId: "demo_rule_2",
        createdAt: new Date(base - (i + 1) * 1000 * 90).toISOString(),
      });
    }
    for (let i = 0; i < row.fb1; i += 1) {
      events.push({
        ruleId: "demo_rule_fb_1",
        createdAt: new Date(base - (i + 1) * 1000 * 120).toISOString(),
      });
    }
  }
  return events;
}

function createSeedState(): DemoState {
  const now = Date.now();
  const iso = (msOffset: number) => new Date(now + msOffset).toISOString();

  return {
    accounts: [
      {
        id: "demo_acc_1",
        igUserId: "demo_alex.creates",
        platform: "INSTAGRAM",
        username: "alex.creates",
        name: "Alex Creates (Demo)",
        profilePictureUrl: null,
        tokenExpiresAt: iso(48 * 24 * 60 * 60 * 1000),
        isActive: true,
        createdAt: iso(-12 * 24 * 60 * 60 * 1000),
      },
      {
        id: "demo_fb_1",
        igUserId: "demo_fb_alexstudio",
        platform: "FACEBOOK",
        username: "AlexStudioPage",
        name: "Alex Creates Studio (Facebook Page)",
        profilePictureUrl: null,
        tokenExpiresAt: iso(3650 * 24 * 60 * 60 * 1000),
        isActive: true,
        createdAt: iso(-8 * 24 * 60 * 60 * 1000),
      },
    ],
    rules: [
      {
        id: "demo_rule_1",
        accountId: "demo_acc_1",
        name: "Reel Creator Kit Drop",
        folder: "Lead Magnets",
        triggerType: "COMMENT",
        mediaId: "demo_reel_1",
        mediaCaption: DEMO_MEDIA[0].caption,
        mediaThumbnail: null,
        keywords: "link, kit, send",
        matchMode: "CONTAINS",
        dmMessage:
          "Hey {username}! Thanks for commenting. Here is your free 2026 Creator Kit:",
        buttonTitle: "Download Kit",
        buttonUrl: "https://cylrc.com/kit",
        button2Title: "Watch Walkthrough",
        button2Url: "https://cylrc.com/video",
        carouselJson: null,
        trackLinks: true,
        publicReplyEnabled: true,
        publicReplyText:
          "Just sent it to your DMs!\nCheck your message requests!\nSent you the kit!",
        requireFollow: true,
        followPromptMessage: DEFAULT_FOLLOW_PROMPT,
        followButtonLabel: DEFAULT_FOLLOW_BUTTON,
        notFollowingMessage: DEFAULT_NOT_FOLLOWING,
        followUpEnabled: true,
        followUpDelayHours: 23,
        followUpMessage:
          "Hey {username}, just checking in — did you grab the Creator Kit link above?",
        cooldownHours: 0,
        outboundWebhookUrl: null,
        outboundWebhookSecret: null,
        isActive: true,
        triggerCount: 42,
        clicks: 29,
        createdAt: iso(-3 * 24 * 60 * 60 * 1000),
      },
      {
        id: "demo_rule_2",
        accountId: "demo_acc_1",
        name: "Story Flash Offer",
        folder: "Offers",
        triggerType: "STORY_REPLY",
        mediaId: "ALL",
        mediaCaption: null,
        mediaThumbnail: null,
        keywords: "save, offer",
        matchMode: "CONTAINS",
        dmMessage:
          "Hey {username}! Use code SAVE20 at checkout before midnight:",
        buttonTitle: "Claim 20% Off",
        buttonUrl: "https://cylrc.com/offer",
        button2Title: null,
        button2Url: null,
        carouselJson: null,
        trackLinks: true,
        publicReplyEnabled: false,
        publicReplyText: null,
        requireFollow: false,
        followPromptMessage: null,
        followButtonLabel: null,
        notFollowingMessage: null,
        followUpEnabled: false,
        followUpDelayHours: 23,
        followUpMessage: null,
        cooldownHours: 24,
        outboundWebhookUrl: null,
        outboundWebhookSecret: null,
        isActive: true,
        triggerCount: 18,
        clicks: 11,
        createdAt: iso(-1 * 24 * 60 * 60 * 1000),
      },
      {
        id: "demo_rule_fb_1",
        accountId: "demo_fb_1",
        name: "Facebook Reel Link Drop",
        folder: "Facebook Reels",
        triggerType: "COMMENT",
        mediaId: "demo_fb_reel_1",
        mediaCaption: DEMO_FB_MEDIA[0].caption,
        mediaThumbnail: null,
        keywords: "link, blueprint, send",
        matchMode: "CONTAINS",
        dmMessage:
          "Hey {username}! Thanks for commenting on our Facebook Reel. Here is the Studio Blueprint:",
        buttonTitle: "Open Blueprint",
        buttonUrl: "https://cylrc.com/blueprint",
        button2Title: null,
        button2Url: null,
        carouselJson: null,
        trackLinks: true,
        publicReplyEnabled: true,
        publicReplyText:
          "Just sent it to your Messenger!\nCheck your Messenger inbox!",
        requireFollow: false,
        followPromptMessage: null,
        followButtonLabel: null,
        notFollowingMessage: null,
        followUpEnabled: false,
        followUpDelayHours: 23,
        followUpMessage: null,
        cooldownHours: 0,
        outboundWebhookUrl: null,
        outboundWebhookSecret: null,
        isActive: true,
        triggerCount: 14,
        clicks: 9,
        createdAt: iso(-2 * 24 * 60 * 60 * 1000),
      },
    ],
    trackedLinks: [
      {
        code: "kit26a",
        ruleId: "demo_rule_1",
        targetUrl: "https://cylrc.com/kit",
        clicks: 21,
      },
      {
        code: "vid26b",
        ruleId: "demo_rule_1",
        targetUrl: "https://cylrc.com/video",
        clicks: 8,
      },
      {
        code: "save20",
        ruleId: "demo_rule_2",
        targetUrl: "https://cylrc.com/offer",
        clicks: 11,
      },
    ],
    clickEvents: createSeedClickEvents(now),
    jobs: [
      {
        id: "demo_job_1",
        accountId: "demo_acc_1",
        ruleId: "demo_rule_1",
        triggerType: "COMMENT",
        recipientId: "ig_user_101",
        recipientUsername: "maya.studio",
        triggerText: "LINK please!",
        dmMessage:
          "Hey @maya.studio! Thanks for commenting. Here is your free 2026 Creator Kit:",
        status: "SENT",
        attempts: 1,
        errorMessage: null,
        createdAt: iso(-8 * 60 * 1000),
      },
      {
        id: "demo_job_2",
        accountId: "demo_acc_1",
        ruleId: "demo_rule_2",
        triggerType: "STORY_REPLY",
        recipientId: "ig_user_102",
        recipientUsername: "dev.karthik",
        triggerText: "SAVE",
        dmMessage:
          "Hey @dev.karthik! Use code SAVE20 at checkout before midnight:",
        status: "SENT",
        attempts: 1,
        errorMessage: null,
        createdAt: iso(-34 * 60 * 1000),
      },
      {
        id: "demo_job_3",
        accountId: "demo_acc_1",
        ruleId: "demo_rule_1",
        triggerType: "COMMENT",
        recipientId: "ig_user_103",
        recipientUsername: "nina.designs",
        triggerText: "Can you send the kit?",
        dmMessage: interpolateMessage(DEFAULT_FOLLOW_PROMPT, "nina.designs"),
        status: "AWAITING_FOLLOW",
        attempts: 1,
        errorMessage: null,
        createdAt: iso(-2 * 60 * 1000),
      },
    ],
    webhooks: [
      {
        id: "demo_wh_1",
        eventType: "SIMULATED_COMMENT",
        summary: '@maya.studio: "LINK please!"',
        payloadJson: JSON.stringify({ triggerType: "COMMENT", text: "LINK please!" }),
        createdAt: iso(-8 * 60 * 1000),
      },
      {
        id: "demo_wh_2",
        eventType: "SIMULATED_STORY_REPLY",
        summary: '@dev.karthik: "SAVE"',
        payloadJson: JSON.stringify({ triggerType: "STORY_REPLY", text: "SAVE" }),
        createdAt: iso(-34 * 60 * 1000),
      },
    ],
    basicSettings: {},
    ruleSteps: {
      demo_rule_1: [
        {
          id: "demo_step_demo_rule_1_0",
          ruleId: "demo_rule_1",
          order: 0,
          stepType: "WAIT_FOR_INPUT",
          config: {
            field: "email",
            prompt:
              "Drop your best email below and I'll send the 2026 Creator Kit PDF straight to your inbox!",
            invalidPrompt:
              "That doesn't look like a valid email address. Reply with your email so I can send the kit.",
          },
        },
        {
          id: "demo_step_demo_rule_1_1",
          ruleId: "demo_rule_1",
          order: 1,
          stepType: "SEND_EMAIL",
          config: {
            emailMode: "TEMPLATE",
            toField: "email",
            subject: "Your 2026 Creator Kit is ready, {username}!",
            headerTitle: "2026 Creator Kit",
            brandColor: "#1D4ED8",
            body: "Hey {username},\n\nThanks for reaching out on Instagram! Here is your 2026 Creator Kit with 30 Reel hooks and our DM swipe file.\n\nClick the button below to download your copy anytime.",
            ctaLabel: "Download Creator Kit",
            ctaUrl: "https://cylrc.com/kit",
            footerText:
              "Sent via cylrcDM Studio · Reply to this email if you have any questions.",
            fallbackDmMessage:
              "Here is your direct link to the 2026 Creator Kit: https://cylrc.com/kit",
          },
        },
      ],
    },
  };
}

const globalForDemo = globalThis as unknown as {
  __autodmDemoState?: DemoState;
};

function getState(): DemoState {
  if (!globalForDemo.__autodmDemoState) {
    globalForDemo.__autodmDemoState = createSeedState();
  }
  return globalForDemo.__autodmDemoState;
}

export function demoListAccounts() {
  const s = getState();
  return s.accounts.map((acc) => ({
    ...acc,
    _count: {
      rules: s.rules.filter((r) => r.accountId === acc.id).length,
      dmJobs: s.jobs.filter((j) => j.accountId === acc.id).length,
    },
  }));
}

export function demoCreateAccount(
  rawUsername: string,
  platform: "INSTAGRAM" | "FACEBOOK" = "INSTAGRAM"
) {
  const s = getState();
  const username = rawUsername.trim().replace(/^@/, "") || "demo_creator";
  const igUserId =
    platform === "FACEBOOK"
      ? `demo_fb_${username.toLowerCase()}`
      : `demo_${username.toLowerCase()}`;
  const existing = s.accounts.find((a) => a.igUserId === igUserId);
  if (existing) {
    existing.isActive = true;
    return existing;
  }
  const acc: DemoAccount = {
    id:
      platform === "FACEBOOK"
        ? `demo_fb_${Date.now()}`
        : `demo_acc_${Date.now()}`,
    igUserId,
    platform,
    username,
    name:
      platform === "FACEBOOK"
        ? `${username} (Facebook Page)`
        : `${username} (Demo)`,
    profilePictureUrl: null,
    tokenExpiresAt: new Date(
      Date.now() + (platform === "FACEBOOK" ? 3650 : 60) * 24 * 60 * 60 * 1000
    ).toISOString(),
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  s.accounts.unshift(acc);
  return acc;
}

export function demoGetMedia(accountId?: string | null) {
  if (accountId) {
    const acc = getState().accounts.find(
      (a) => a.id === accountId || a.igUserId === accountId
    );
    if (acc?.platform === "FACEBOOK") {
      return DEMO_FB_MEDIA;
    }
  }
  return DEMO_MEDIA;
}

export function demoListRules(accountId?: string | null) {
  const s = getState();
  return s.rules
    .filter((r) => !accountId || r.accountId === accountId)
    .map((r) => {
      const acc = s.accounts.find((a) => a.id === r.accountId);
      const linkClicks = s.trackedLinks
        .filter((l) => l.ruleId === r.id)
        .reduce((sum, l) => sum + l.clicks, 0);
      return {
        ...r,
        clicks: Math.max(r.clicks, linkClicks),
        account: acc ? { id: acc.id, username: acc.username } : undefined,
      };
    });
}

function syncDemoTrackedLinks(rule: DemoRule) {
  const s = getState();
  if (!rule.trackLinks) return;
  for (const rawUrl of [rule.buttonUrl, rule.button2Url]) {
    if (!rawUrl) continue;
    const exists = s.trackedLinks.some(
      (l) => l.ruleId === rule.id && l.targetUrl === rawUrl
    );
    if (!exists) {
      s.trackedLinks.push({
        code: makeShortCode(),
        ruleId: rule.id,
        targetUrl: rawUrl,
        clicks: 0,
      });
    }
  }
}

export function demoCreateRule(input: {
  accountId: string;
  name: string;
  folder?: string | null;
  triggerType: TriggerType;
  mediaId: string;
  mediaCaption?: string | null;
  mediaThumbnail?: string | null;
  keywords: string;
  matchMode: "CONTAINS" | "EXACT" | "FUZZY" | "ANY";
  dmMessage: string;
  buttonTitle?: string | null;
  buttonUrl?: string | null;
  button2Title?: string | null;
  button2Url?: string | null;
  carouselJson?: string | null;
  trackLinks?: boolean;
  publicReplyEnabled: boolean;
  publicReplyText?: string | null;
  requireFollow?: boolean;
  followPromptMessage?: string | null;
  followButtonLabel?: string | null;
  notFollowingMessage?: string | null;
  followUpEnabled?: boolean;
  followUpDelayHours?: number;
  followUpMessage?: string | null;
  cooldownHours?: number;
  outboundWebhookUrl?: string | null;
  outboundWebhookSecret?: string | null;
  isActive: boolean;
}) {
  const s = getState();
  const rule: DemoRule = {
    id: `demo_rule_${Date.now()}`,
    accountId: input.accountId,
    name: input.name,
    folder: input.folder?.trim() || null,
    triggerType: input.triggerType,
    mediaId: input.mediaId || "ALL",
    mediaCaption: input.mediaCaption || null,
    mediaThumbnail: input.mediaThumbnail || null,
    keywords: input.keywords,
    matchMode: input.matchMode,
    dmMessage: input.dmMessage,
    buttonTitle: input.buttonTitle?.trim() || null,
    buttonUrl: input.buttonUrl?.trim() || null,
    button2Title: input.button2Title?.trim() || null,
    button2Url: input.button2Url?.trim() || null,
    carouselJson: input.carouselJson || null,
    trackLinks: input.trackLinks ?? true,
    publicReplyEnabled: input.publicReplyEnabled,
    publicReplyText: input.publicReplyText?.trim() || null,
    requireFollow: Boolean(input.requireFollow),
    followPromptMessage: input.followPromptMessage?.trim() || null,
    followButtonLabel: input.followButtonLabel?.trim() || null,
    notFollowingMessage: input.notFollowingMessage?.trim() || null,
    followUpEnabled: Boolean(input.followUpEnabled),
    followUpDelayHours: input.followUpDelayHours ?? 23,
    followUpMessage: input.followUpMessage?.trim() || null,
    cooldownHours: input.cooldownHours ?? 0,
    outboundWebhookUrl: input.outboundWebhookUrl?.trim() || null,
    outboundWebhookSecret: input.outboundWebhookSecret?.trim() || null,
    isActive: input.isActive,
    triggerCount: 0,
    clicks: 0,
    createdAt: new Date().toISOString(),
  };
  s.rules.unshift(rule);
  syncDemoTrackedLinks(rule);
  return rule;
}

export function demoToggleAccount(id: string, isActive: boolean) {
  const s = getState();
  const acc = s.accounts.find((a) => a.id === id);
  if (!acc) return null;
  acc.isActive = isActive;
  return acc;
}

export function demoDeleteAccount(id: string) {
  const s = getState();
  const removed = s.accounts.some((a) => a.id === id);
  if (!removed) return false;
  s.accounts = s.accounts.filter((a) => a.id !== id);
  const removedRuleIds = new Set(
    s.rules.filter((r) => r.accountId === id).map((r) => r.id)
  );
  s.rules = s.rules.filter((r) => r.accountId !== id);
  s.jobs = s.jobs.filter((j) => j.accountId !== id);
  s.trackedLinks = s.trackedLinks.filter((l) => !removedRuleIds.has(l.ruleId));
  return true;
}

export function demoGetBasicSettings(accountId: string): BasicSettingsItem {
  const s = getState();
  if (!s.basicSettings) s.basicSettings = {};
  if (!s.basicSettings[accountId]) {
    s.basicSettings[accountId] = {
      accountId,
      conversationStarters: [
        {
          title: "What's your pricing?",
          reply: "Hey! Check out our packages at cylrc.com/pricing.",
        },
        {
          title: "Get the free guide",
          reply: "Here's your guide: cylrc.com/guide",
        },
      ],
      optOutEnabled: true,
      optOutKeywords: "stop, unsubscribe",
      optOutMessage:
        "You've been unsubscribed from automated DMs. Send START anytime to opt back in.",
      moderationEnabled: false,
      moderationBlockLinks: true,
      moderationKeywords:
        "crypto, whatsapp me, telegram, free money, dm for promo",
    };
  }
  return s.basicSettings[accountId];
}

export function demoUpdateBasicSettings(
  accountId: string,
  patch: {
    conversationStarters: ConversationStarter[];
    optOutEnabled: boolean;
    optOutKeywords: string;
    optOutMessage: string;
    moderationEnabled?: boolean;
    moderationBlockLinks?: boolean;
    moderationKeywords?: string;
  }
): BasicSettingsItem {
  const s = getState();
  if (!s.basicSettings) s.basicSettings = {};
  s.basicSettings[accountId] = {
    accountId,
    conversationStarters: patch.conversationStarters.slice(0, 4),
    optOutEnabled: patch.optOutEnabled,
    optOutKeywords: patch.optOutKeywords,
    optOutMessage: patch.optOutMessage,
    moderationEnabled: patch.moderationEnabled ?? false,
    moderationBlockLinks: patch.moderationBlockLinks ?? true,
    moderationKeywords:
      patch.moderationKeywords ??
      "crypto, whatsapp me, telegram, free money, dm for promo",
  };
  return s.basicSettings[accountId];
}

const DEFAULT_DEMO_AI_PROMPT =
  "You are a warm, concise Instagram DM assistant for @alex.creates. Answer questions about our free 2026 Creator Kit (30 Reel hooks + DM swipe file) and Studio Bundle ($29/mo), and invite agencies to share their email for custom quotes.";

export function demoGetStoredAiConfig(accountId: string): DemoStoredAiConfig {
  const s = getState();
  if (!s.aiConfigs) s.aiConfigs = {};
  if (!s.aiConfigs[accountId]) {
    s.aiConfigs[accountId] = {
      accountId,
      enabled: false,
      provider: "OPENAI",
      model: "gpt-4o-mini",
      hasApiKey: false,
      apiKeyHint: null,
      apiKeyEnc: null,
      customBaseUrl: "",
      agentName: "Studio Assistant",
      systemPrompt: DEFAULT_DEMO_AI_PROMPT,
      knowledgeBase:
        "- Free 2026 Creator Kit: https://cylrc.com/kit (includes 30 Reel hooks + DM swipe file)\n- Flash Offer: 20% off with code SAVE20 at https://cylrc.com/offer\n- Multi-brand Agency Bundle: starts at $29/mo",
      temperature: 0.4,
      maxReplyChars: 600,
      triggerMode: "FALLBACK",
      maxTurnsPerContact: 8,
      dailyRequestCap: 250,
      handoffKeywords: "human, agent, support, refund, manager",
    };
  }
  return s.aiConfigs[accountId];
}

export function demoGetAiConfig(accountId: string): AiAgentConfigItem {
  const { apiKeyEnc, ...rest } = demoGetStoredAiConfig(accountId);
  return {
    ...rest,
    hasApiKey: Boolean(apiKeyEnc),
  };
}

export function demoUpdateAiConfig(
  accountId: string,
  patch: Partial<Omit<AiAgentConfigItem, "accountId" | "hasApiKey" | "apiKeyHint">> & {
    rawApiKey?: string;
    apiKeyHint?: string | null;
  }
): AiAgentConfigItem {
  const current = demoGetStoredAiConfig(accountId);
  const { rawApiKey, ...rest } = patch;
  let nextEnc = current.apiKeyEnc;
  let nextHint = current.apiKeyHint;
  if (rawApiKey && rawApiKey.trim()) {
    nextEnc = encryptToken(rawApiKey.trim());
    nextHint = patch.apiKeyHint ?? current.apiKeyHint;
  }
  const s = getState();
  if (!s.aiConfigs) s.aiConfigs = {};
  s.aiConfigs[accountId] = {
    ...current,
    ...rest,
    accountId,
    apiKeyEnc: nextEnc,
    apiKeyHint: nextHint,
    hasApiKey: Boolean(nextEnc),
  };
  return demoGetAiConfig(accountId);
}

export function demoClearAiKey(accountId: string): AiAgentConfigItem {
  const current = demoGetStoredAiConfig(accountId);
  const s = getState();
  if (!s.aiConfigs) s.aiConfigs = {};
  s.aiConfigs[accountId] = {
    ...current,
    enabled: false,
    hasApiKey: false,
    apiKeyEnc: null,
    apiKeyHint: null,
  };
  return demoGetAiConfig(accountId);
}

export function demoGetStoredSmtpConfig(accountId: string): DemoStoredSmtpConfig {
  const s = getState();
  if (!s.smtpConfigs) s.smtpConfigs = {};
  if (!s.smtpConfigs[accountId]) {
    s.smtpConfigs[accountId] = {
      accountId,
      enabled: false,
      provider: "HOSTINGER",
      host: "smtp.hostinger.com",
      port: 465,
      secure: true,
      username: "hello@alexcreates.studio",
      hasPassword: false,
      passwordHint: null,
      passwordEnc: null,
      fromName: "Alex Creates Studio",
      fromEmail: "hello@alexcreates.studio",
      replyTo: "hello@alexcreates.studio",
      dailySendCap: 200,
    };
  }
  return s.smtpConfigs[accountId];
}

export function demoGetSmtpConfig(accountId: string): SmtpConfigItem {
  const { passwordEnc, ...rest } = demoGetStoredSmtpConfig(accountId);
  return {
    ...rest,
    hasPassword: Boolean(passwordEnc),
  };
}

export function demoUpdateSmtpConfig(
  accountId: string,
  patch: Partial<
    Omit<SmtpConfigItem, "accountId" | "hasPassword" | "passwordHint">
  > & {
    rawPassword?: string;
    passwordHint?: string | null;
  }
): SmtpConfigItem {
  const current = demoGetStoredSmtpConfig(accountId);
  const { rawPassword, ...rest } = patch;
  const nextHost = rest.host !== undefined ? rest.host.trim() : current.host.trim();
  const nextUsername =
    rest.username !== undefined ? rest.username.trim() : current.username.trim();
  const canReuseSavedPassword =
    Boolean(current.passwordEnc) &&
    nextHost.toLowerCase() === current.host.trim().toLowerCase() &&
    nextUsername === current.username.trim();
  let nextEnc = canReuseSavedPassword ? current.passwordEnc : null;
  let nextHint = canReuseSavedPassword ? current.passwordHint : null;
  if (rawPassword && rawPassword.trim()) {
    nextEnc = encryptToken(rawPassword.trim());
    nextHint = patch.passwordHint ?? current.passwordHint;
  }
  const s = getState();
  if (!s.smtpConfigs) s.smtpConfigs = {};
  s.smtpConfigs[accountId] = {
    ...current,
    ...rest,
    accountId,
    passwordEnc: nextEnc,
    passwordHint: nextHint,
    hasPassword: Boolean(nextEnc),
  };
  return demoGetSmtpConfig(accountId);
}

export function demoClearSmtpPassword(accountId: string): SmtpConfigItem {
  const current = demoGetStoredSmtpConfig(accountId);
  const s = getState();
  if (!s.smtpConfigs) s.smtpConfigs = {};
  s.smtpConfigs[accountId] = {
    ...current,
    enabled: false,
    hasPassword: false,
    passwordEnc: null,
    passwordHint: null,
  };
  return demoGetSmtpConfig(accountId);
}

export function demoGetRuleSteps(ruleId: string): DemoRuleStep[] {
  const s = getState();
  if (!s.ruleSteps) s.ruleSteps = {};
  return (s.ruleSteps[ruleId] || []).map((step) => ({
    ...step,
    config: { ...step.config },
  }));
}

export function demoSaveRuleSteps(
  ruleId: string,
  steps: Array<{
    order: number;
    stepType: string;
    config: Record<string, unknown>;
  }>
): DemoRuleStep[] {
  const s = getState();
  if (!s.ruleSteps) s.ruleSteps = {};
  const saved: DemoRuleStep[] = steps.map((step, index) => ({
    id: `demo_step_${ruleId}_${index}`,
    ruleId,
    order: index,
    stepType: step.stepType,
    config: { ...step.config },
  }));
  s.ruleSteps[ruleId] = saved;
  return demoGetRuleSteps(ruleId);
}

export function demoUpdateRule(
  id: string,
  patch: Partial<Omit<DemoRule, "id" | "accountId" | "createdAt">>
) {
  const s = getState();
  const rule = s.rules.find((r) => r.id === id);
  if (!rule) return null;
  Object.assign(rule, patch);
  syncDemoTrackedLinks(rule);
  return rule;
}

export function demoDeleteRule(id: string) {
  const s = getState();
  s.rules = s.rules.filter((r) => r.id !== id);
  s.trackedLinks = s.trackedLinks.filter((l) => l.ruleId !== id);
  if (s.clickEvents) {
    s.clickEvents = s.clickEvents.filter((e) => e.ruleId !== id);
  }
}

export function demoResolveTrackedLink(code: string): string | null {
  const s = getState();
  const link = s.trackedLinks.find((l) => l.code === code);
  if (!link) return null;
  link.clicks += 1;
  const rule = s.rules.find((r) => r.id === link.ruleId);
  if (rule) rule.clicks += 1;
  if (!s.clickEvents) s.clickEvents = [];
  s.clickEvents.push({
    ruleId: link.ruleId,
    createdAt: new Date().toISOString(),
  });
  return link.targetUrl;
}

export function demoGetLogs() {
  const s = getState();
  const totalClicks = s.trackedLinks.reduce((sum, l) => sum + l.clicks, 0);
  const jobs = s.jobs.slice(0, 40).map((j) => {
    const rule = s.rules.find((r) => r.id === j.ruleId);
    const acc = s.accounts.find((a) => a.id === j.accountId);
    return {
      ...j,
      rule: rule ? { id: rule.id, name: rule.name } : null,
      account: acc ? { id: acc.id, username: acc.username } : undefined,
    };
  });
  return {
    stats: {
      sentCount: s.jobs.filter((j) => j.status === "SENT").length,
      pendingCount: s.jobs.filter(
        (j) => j.status === "PENDING" || j.status === "AWAITING_FOLLOW"
      ).length,
      awaitingFollowCount: s.jobs.filter((j) => j.status === "AWAITING_FOLLOW")
        .length,
      failedCount: s.jobs.filter((j) => j.status === "FAILED").length,
      activeRules: s.rules.filter((r) => r.isActive).length,
      totalClicks,
      flowsWaitingCount: 0,
      flowsDelayedCount: 0,
    },
    jobs,
    webhooks: s.webhooks.slice(0, 25),
  };
}

export function demoGetAnalytics(accountId?: string | null): AnalyticsResponse {
  const s = getState();
  const filteredRules = s.rules.filter(
    (r) => !accountId || r.accountId === accountId
  );
  const ruleIds = new Set(filteredRules.map((r) => r.id));

  const rules: RuleFunnelStat[] = filteredRules.map((rule) => {
    const ruleJobs = s.jobs.filter((j) => j.ruleId === rule.id);
    const sentFromJobs = ruleJobs.filter((j) => j.status === "SENT").length;
    const followFromJobs = ruleJobs.filter(
      (j) => j.status === "AWAITING_FOLLOW"
    ).length;
    const failedFromJobs = ruleJobs.filter((j) => j.status === "FAILED").length;
    const linkClicks = s.trackedLinks
      .filter((l) => l.ruleId === rule.id)
      .reduce((sum, l) => sum + l.clicks, 0);
    const clicks = Math.max(rule.clicks, linkClicks);
    // Keep realistic seeded funnel ratios alongside newly simulated jobs
    const sent =
      rule.id === "demo_rule_1"
        ? 28 + sentFromJobs
        : rule.id === "demo_rule_2"
          ? 15 + sentFromJobs
          : rule.id === "demo_rule_fb_1"
            ? 12 + sentFromJobs
            : sentFromJobs;
    const followPrompted =
      rule.id === "demo_rule_1" ? 10 + followFromJobs : followFromJobs;
    const failed = rule.id === "demo_rule_1" ? 2 + failedFromJobs : failedFromJobs;
    const ctrPercent =
      rule.triggerCount > 0
        ? Math.round((clicks / rule.triggerCount) * 1000) / 10
        : 0;

    return {
      ruleId: rule.id,
      name: rule.name,
      triggerType: rule.triggerType,
      isActive: rule.isActive,
      triggered: rule.triggerCount,
      followPrompted,
      sent,
      failed,
      clicks,
      ctrPercent,
    };
  });

  const now = new Date();
  const dayKeys: string[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)
    );
    dayKeys.push(d.toISOString().slice(0, 10));
  }
  const buckets = new Map<string, number>();
  for (const key of dayKeys) buckets.set(key, 0);

  for (const evt of s.clickEvents || []) {
    if (accountId && !ruleIds.has(evt.ruleId)) continue;
    const key = evt.createdAt.slice(0, 10);
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
  }
  const dailyClicks: DailyClickPoint[] = dayKeys.map((date) => ({
    date,
    clicks: buckets.get(date) ?? 0,
  }));

  const totalsBase = rules.reduce(
    (acc, r) => {
      acc.triggered += r.triggered;
      acc.followPrompted += r.followPrompted;
      acc.sent += r.sent;
      acc.failed += r.failed;
      acc.clicks += r.clicks;
      return acc;
    },
    { triggered: 0, followPrompted: 0, sent: 0, failed: 0, clicks: 0 }
  );

  return {
    rules,
    dailyClicks,
    totals: {
      ...totalsBase,
      ctrPercent:
        totalsBase.triggered > 0
          ? Math.round((totalsBase.clicks / totalsBase.triggered) * 1000) / 10
          : 0,
    },
  };
}

export function demoSimulate(input: {
  accountId: string;
  triggerType: TriggerType;
  mediaId?: string;
  username: string;
  text: string;
}) {
  const s = getState();
  const nowIso = new Date().toISOString();

  s.webhooks.unshift({
    id: `demo_wh_${Date.now()}`,
    eventType: `SIMULATED_${input.triggerType}`,
    summary: `@${input.username}: "${input.text}"`,
    payloadJson: JSON.stringify(input),
    createdAt: nowIso,
  });

  const candidates = s.rules
    .filter(
      (r) =>
        r.accountId === input.accountId &&
        r.triggerType === input.triggerType &&
        r.isActive
    )
    .sort((a, b) => {
      if (a.mediaId !== "ALL" && b.mediaId === "ALL") return -1;
      if (a.mediaId === "ALL" && b.mediaId !== "ALL") return 1;
      return 0;
    });

  const matched = candidates.find((rule) => {
    if (
      input.triggerType === "COMMENT" &&
      rule.mediaId !== "ALL" &&
      input.mediaId &&
      input.mediaId !== "ALL" &&
      rule.mediaId !== input.mediaId
    ) {
      return false;
    }
    if (
      rule.triggerType === "WELCOME" ||
      rule.triggerType === "DEFAULT_FALLBACK"
    ) {
      return true;
    }
    return matchesKeywords(input.text, rule.keywords, rule.matchMode);
  });

  if (!matched) {
    const aiCfg = demoGetStoredAiConfig(input.accountId);
    if (
      aiCfg.enabled &&
      aiCfg.triggerMode !== "FLOW_ONLY" &&
      (input.triggerType === "DM" || input.triggerType === "STORY_REPLY") &&
      input.text.trim()
    ) {
      const handle = `@${input.username.replace(/^@/, "")}`;
      const lower = input.text.toLowerCase();
      const simulatedReply =
        lower.includes("price") || lower.includes("bundle")
          ? `Hey ${handle}! Our Creator Kit is free (https://cylrc.com/kit) and our Agency Bundle starts at $29/mo. Drop your email if you want a custom walkthrough!`
          : `Hey ${handle}! ${aiCfg.agentName || "Studio Assistant"} here — yes, our 2026 Creator Kit includes all 30 Reel hook templates: https://cylrc.com/kit`;
      const job: DemoJob = {
        id: `demo_job_${Date.now()}`,
        accountId: input.accountId,
        ruleId: null,
        triggerType: "AI_AGENT",
        recipientId: `sim_user_${Date.now()}`,
        recipientUsername: input.username,
        triggerText: input.text,
        dmMessage: simulatedReply,
        status: "SENT",
        attempts: 1,
        errorMessage: null,
        createdAt: nowIso,
      };
      s.jobs.unshift(job);
      return {
        matched: true,
        jobId: job.id,
        status: "SENT",
        message: simulatedReply,
      };
    }
    return { matched: false };
  }

  matched.triggerCount += 1;

  if (matched.requireFollow) {
    const promptMessage = interpolateMessage(
      matched.followPromptMessage?.trim() || DEFAULT_FOLLOW_PROMPT,
      input.username
    );
    const buttonLabel =
      matched.followButtonLabel?.trim() || DEFAULT_FOLLOW_BUTTON;

    const job: DemoJob = {
      id: `demo_job_${Date.now()}`,
      accountId: input.accountId,
      ruleId: matched.id,
      triggerType: input.triggerType,
      recipientId: `sim_user_${Date.now()}`,
      recipientUsername: input.username,
      triggerText: input.text,
      dmMessage: promptMessage,
      status: "AWAITING_FOLLOW",
      attempts: 1,
      errorMessage: null,
      createdAt: nowIso,
    };
    s.jobs.unshift(job);

    return {
      matched: true,
      jobId: job.id,
      ruleId: matched.id,
      status: "AWAITING_FOLLOW",
      promptMessage,
      buttonLabel,
    };
  }

  const personalized = interpolateMessage(matched.dmMessage, input.username);
  const job: DemoJob = {
    id: `demo_job_${Date.now()}`,
    accountId: input.accountId,
    ruleId: matched.id,
    triggerType: input.triggerType,
    recipientId: `sim_user_${Date.now()}`,
    recipientUsername: input.username,
    triggerText: input.text,
    dmMessage: personalized,
    status: "SENT",
    attempts: 1,
    errorMessage: null,
    createdAt: nowIso,
  };
  s.jobs.unshift(job);

  return {
    matched: true,
    jobId: job.id,
    ruleId: matched.id,
    status: "SENT",
    message: personalized,
    buttonTitle: matched.buttonTitle,
    buttonUrl: matched.buttonUrl,
    button2Title: matched.button2Title,
    button2Url: matched.button2Url,
  };
}

export function demoSimulateFollowCheck(input: {
  accountId: string;
  ruleId: string;
  username: string;
  isFollowing: boolean;
}) {
  const s = getState();
  const nowIso = new Date().toISOString();
  const rule = s.rules.find(
    (r) => r.id === input.ruleId && r.accountId === input.accountId
  );

  s.webhooks.unshift({
    id: `demo_wh_${Date.now()}`,
    eventType: "SIMULATED_POSTBACK",
    summary: `@${input.username} clicked verify (following=${input.isFollowing})`,
    payloadJson: JSON.stringify(input),
    createdAt: nowIso,
  });

  if (!rule) {
    return { matched: false };
  }

  const buttonLabel = rule.followButtonLabel?.trim() || DEFAULT_FOLLOW_BUTTON;

  if (!input.isFollowing) {
    const reminder = interpolateMessage(
      rule.notFollowingMessage?.trim() || DEFAULT_NOT_FOLLOWING,
      input.username
    );
    const job: DemoJob = {
      id: `demo_job_${Date.now()}`,
      accountId: input.accountId,
      ruleId: rule.id,
      triggerType: "FOLLOW_CHECK",
      recipientId: `sim_user_${Date.now()}`,
      recipientUsername: input.username,
      triggerText: buttonLabel,
      dmMessage: reminder,
      status: "AWAITING_FOLLOW",
      attempts: 1,
      errorMessage: null,
      createdAt: nowIso,
    };
    s.jobs.unshift(job);

    return {
      matched: true,
      jobId: job.id,
      ruleId: rule.id,
      status: "AWAITING_FOLLOW",
      isFollowing: false,
      message: reminder,
      buttonLabel,
    };
  }

  const personalized = interpolateMessage(rule.dmMessage, input.username);
  const job: DemoJob = {
    id: `demo_job_${Date.now()}`,
    accountId: input.accountId,
    ruleId: rule.id,
    triggerType: "FOLLOW_CHECK",
    recipientId: `sim_user_${Date.now()}`,
    recipientUsername: input.username,
    triggerText: buttonLabel,
    dmMessage: personalized,
    status: "SENT",
    attempts: 1,
    errorMessage: null,
    createdAt: nowIso,
  };
  s.jobs.unshift(job);

  return {
    matched: true,
    jobId: job.id,
    ruleId: rule.id,
    status: "SENT",
    isFollowing: true,
    message: personalized,
    buttonTitle: rule.buttonTitle,
    buttonUrl: rule.buttonUrl,
    button2Title: rule.button2Title,
    button2Url: rule.button2Url,
  };
}
