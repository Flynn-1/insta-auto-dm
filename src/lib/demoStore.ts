import {
  DEFAULT_FOLLOW_BUTTON,
  DEFAULT_FOLLOW_PROMPT,
  DEFAULT_NOT_FOLLOWING,
  matchesKeywords,
} from "./automation";

export const DEMO_USER_ID = "demo-preview-user";

export const DEMO_USER = {
  id: DEMO_USER_ID,
  name: "Alex Rivera",
  email: "demo@autodm.local",
  role: "OWNER",
};

export function isDemoModeEnabled(): boolean {
  return process.env.NODE_ENV !== "production";
}

export function isDemoUser(user: { id: string } | null | undefined): boolean {
  return isDemoModeEnabled() && user?.id === DEMO_USER_ID;
}

interface DemoAccount {
  id: string;
  igUserId: string;
  username: string;
  name: string | null;
  profilePictureUrl: string | null;
  tokenExpiresAt: string;
  isActive: boolean;
  createdAt: string;
}

interface DemoRule {
  id: string;
  accountId: string;
  name: string;
  triggerType: "COMMENT" | "DM" | "STORY_REPLY";
  mediaId: string;
  mediaCaption: string | null;
  mediaThumbnail: string | null;
  keywords: string;
  matchMode: "CONTAINS" | "EXACT" | "ANY";
  dmMessage: string;
  buttonTitle: string | null;
  buttonUrl: string | null;
  publicReplyEnabled: boolean;
  publicReplyText: string | null;
  requireFollow: boolean;
  followPromptMessage: string | null;
  followButtonLabel: string | null;
  notFollowingMessage: string | null;
  isActive: boolean;
  triggerCount: number;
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

interface DemoState {
  accounts: DemoAccount[];
  rules: DemoRule[];
  jobs: DemoJob[];
  webhooks: DemoWebhook[];
}

const DEMO_MEDIA = [
  {
    id: "demo_reel_1",
    caption: 'Comment "LINK" to get my free 2026 Creator Kit!',
    media_type: "VIDEO",
  },
  {
    id: "demo_post_2",
    caption: 'Drop "GUIDE" below and I will DM you the full checklist.',
    media_type: "IMAGE",
  },
];

function createSeedState(): DemoState {
  const now = Date.now();
  const iso = (msOffset: number) => new Date(now + msOffset).toISOString();

  return {
    accounts: [
      {
        id: "demo_acc_1",
        igUserId: "demo_alex.creates",
        username: "alex.creates",
        name: "Alex Creates (Demo)",
        profilePictureUrl: null,
        tokenExpiresAt: iso(60 * 24 * 60 * 60 * 1000),
        isActive: true,
        createdAt: iso(-5 * 24 * 60 * 60 * 1000),
      },
    ],
    rules: [
      {
        id: "demo_rule_1",
        accountId: "demo_acc_1",
        name: "Reel Creator Kit Drop",
        triggerType: "COMMENT",
        mediaId: "ALL",
        mediaCaption: DEMO_MEDIA[0].caption,
        mediaThumbnail: null,
        keywords: "link, kit, send",
        matchMode: "CONTAINS",
        dmMessage:
          "Hey! Thanks for commenting. Here is your free 2026 Creator Kit:",
        buttonTitle: "Download Kit",
        buttonUrl: "https://cylrc.com/kit",
        publicReplyEnabled: true,
        publicReplyText: "Just sent it to your DMs!",
        requireFollow: true,
        followPromptMessage: DEFAULT_FOLLOW_PROMPT,
        followButtonLabel: DEFAULT_FOLLOW_BUTTON,
        notFollowingMessage: DEFAULT_NOT_FOLLOWING,
        isActive: true,
        triggerCount: 42,
        createdAt: iso(-3 * 24 * 60 * 60 * 1000),
      },
      {
        id: "demo_rule_2",
        accountId: "demo_acc_1",
        name: "Story Flash Offer",
        triggerType: "STORY_REPLY",
        mediaId: "ALL",
        mediaCaption: null,
        mediaThumbnail: null,
        keywords: "save, offer",
        matchMode: "CONTAINS",
        dmMessage: "You're in! Use code SAVE20 at checkout before midnight:",
        buttonTitle: "Claim 20% Off",
        buttonUrl: "https://cylrc.com/offer",
        publicReplyEnabled: false,
        publicReplyText: null,
        requireFollow: false,
        followPromptMessage: null,
        followButtonLabel: null,
        notFollowingMessage: null,
        isActive: true,
        triggerCount: 18,
        createdAt: iso(-1 * 24 * 60 * 60 * 1000),
      },
    ],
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
          "Hey! Thanks for commenting. Here is your free 2026 Creator Kit:",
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
        dmMessage: "You're in! Use code SAVE20 at checkout before midnight:",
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
        dmMessage: DEFAULT_FOLLOW_PROMPT,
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

export function demoCreateAccount(rawUsername: string) {
  const s = getState();
  const username = rawUsername.trim().replace(/^@/, "") || "demo_creator";
  const igUserId = `demo_${username.toLowerCase()}`;
  const existing = s.accounts.find((a) => a.igUserId === igUserId);
  if (existing) {
    existing.isActive = true;
    return existing;
  }
  const acc: DemoAccount = {
    id: `demo_acc_${Date.now()}`,
    igUserId,
    username,
    name: `${username} (Demo)`,
    profilePictureUrl: null,
    tokenExpiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  s.accounts.unshift(acc);
  return acc;
}

export function demoGetMedia() {
  return DEMO_MEDIA;
}

export function demoListRules(accountId?: string | null) {
  const s = getState();
  return s.rules
    .filter((r) => !accountId || r.accountId === accountId)
    .map((r) => {
      const acc = s.accounts.find((a) => a.id === r.accountId);
      return {
        ...r,
        account: acc ? { id: acc.id, username: acc.username } : undefined,
      };
    });
}

export function demoCreateRule(input: {
  accountId: string;
  name: string;
  triggerType: "COMMENT" | "DM" | "STORY_REPLY";
  mediaId: string;
  mediaCaption?: string | null;
  mediaThumbnail?: string | null;
  keywords: string;
  matchMode: "CONTAINS" | "EXACT" | "ANY";
  dmMessage: string;
  buttonTitle?: string | null;
  buttonUrl?: string | null;
  publicReplyEnabled: boolean;
  publicReplyText?: string | null;
  requireFollow?: boolean;
  followPromptMessage?: string | null;
  followButtonLabel?: string | null;
  notFollowingMessage?: string | null;
  isActive: boolean;
}) {
  const s = getState();
  const rule: DemoRule = {
    id: `demo_rule_${Date.now()}`,
    accountId: input.accountId,
    name: input.name,
    triggerType: input.triggerType,
    mediaId: input.mediaId || "ALL",
    mediaCaption: input.mediaCaption || null,
    mediaThumbnail: input.mediaThumbnail || null,
    keywords: input.keywords,
    matchMode: input.matchMode,
    dmMessage: input.dmMessage,
    buttonTitle: input.buttonTitle?.trim() || null,
    buttonUrl: input.buttonUrl?.trim() || null,
    publicReplyEnabled: input.publicReplyEnabled,
    publicReplyText: input.publicReplyText?.trim() || null,
    requireFollow: Boolean(input.requireFollow),
    followPromptMessage: input.followPromptMessage?.trim() || null,
    followButtonLabel: input.followButtonLabel?.trim() || null,
    notFollowingMessage: input.notFollowingMessage?.trim() || null,
    isActive: input.isActive,
    triggerCount: 0,
    createdAt: new Date().toISOString(),
  };
  s.rules.unshift(rule);
  return rule;
}

export function demoUpdateRule(
  id: string,
  patch: Partial<Omit<DemoRule, "id" | "accountId" | "createdAt">>
) {
  const s = getState();
  const rule = s.rules.find((r) => r.id === id);
  if (!rule) return null;
  Object.assign(rule, patch);
  return rule;
}

export function demoDeleteRule(id: string) {
  const s = getState();
  s.rules = s.rules.filter((r) => r.id !== id);
}

export function demoGetLogs() {
  const s = getState();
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
      failedCount: s.jobs.filter((j) => j.status === "FAILED").length,
      activeRules: s.rules.filter((r) => r.isActive).length,
    },
    jobs,
    webhooks: s.webhooks.slice(0, 25),
  };
}

export function demoSimulate(input: {
  accountId: string;
  triggerType: "COMMENT" | "DM" | "STORY_REPLY";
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
    return matchesKeywords(input.text, rule.keywords, rule.matchMode);
  });

  if (!matched) {
    return { matched: false };
  }

  matched.triggerCount += 1;

  if (matched.requireFollow) {
    const promptMessage =
      matched.followPromptMessage?.trim() || DEFAULT_FOLLOW_PROMPT;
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

  const job: DemoJob = {
    id: `demo_job_${Date.now()}`,
    accountId: input.accountId,
    ruleId: matched.id,
    triggerType: input.triggerType,
    recipientId: `sim_user_${Date.now()}`,
    recipientUsername: input.username,
    triggerText: input.text,
    dmMessage: matched.dmMessage,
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
    message: matched.dmMessage,
    buttonTitle: matched.buttonTitle,
    buttonUrl: matched.buttonUrl,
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
    const reminder = rule.notFollowingMessage?.trim() || DEFAULT_NOT_FOLLOWING;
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

  const job: DemoJob = {
    id: `demo_job_${Date.now()}`,
    accountId: input.accountId,
    ruleId: rule.id,
    triggerType: "FOLLOW_CHECK",
    recipientId: `sim_user_${Date.now()}`,
    recipientUsername: input.username,
    triggerText: buttonLabel,
    dmMessage: rule.dmMessage,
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
    message: rule.dmMessage,
    buttonTitle: rule.buttonTitle,
    buttonUrl: rule.buttonUrl,
  };
}
