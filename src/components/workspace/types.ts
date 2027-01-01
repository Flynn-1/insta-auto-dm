export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface IgAccount {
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

export interface IgMedia {
  id: string;
  caption?: string;
  media_type: string;
  media_product_type?: "REELS" | "FEED" | "STORY" | "LIVE" | string;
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
export type MatchMode = "CONTAINS" | "EXACT" | "FUZZY" | "ANY";

export type MediaAttachmentType = "NONE" | "AUDIO" | "IMAGE" | "VIDEO";

export interface RuleAdvancedSettings {
  excludeKeywords: string;
  autoTags: string[];
  startsAt: string;
  endsAt: string;
  maxDmsPerMinute: number;
  mediaAttachmentType: MediaAttachmentType;
  mediaAttachmentUrl: string;
  builderMode?: "quick" | "flow";
  flowGraphJson?: string;
}

export interface PersistentMenuItem {
  title: string;
  type: "web_url" | "postback";
  url?: string;
  payload?: string;
}

export interface CarouselCardItem {
  title: string;
  subtitle: string;
  imageUrl: string;
  buttonTitle: string;
  buttonUrl: string;
}

export interface ConversationStarter {
  title: string;
  reply: string;
}

export interface BasicSettingsItem {
  accountId: string;
  conversationStarters: ConversationStarter[];
  persistentMenu?: PersistentMenuItem[];
  optOutEnabled: boolean;
  optOutKeywords: string;
  optOutMessage: string;
  moderationEnabled?: boolean;
  moderationBlockLinks?: boolean;
  moderationKeywords?: string;
}

export type AiProvider =
  | "OPENAI"
  | "GEMINI"
  | "ANTHROPIC"
  | "GROQ"
  | "OPENROUTER";

export type AiTriggerMode = "FALLBACK" | "ALL_DMS" | "FLOW_ONLY";

export interface AiAgentConfigItem {
  accountId: string;
  enabled: boolean;
  provider: AiProvider;
  model: string;
  hasApiKey: boolean;
  apiKeyHint: string | null;
  customBaseUrl: string;
  agentName: string;
  systemPrompt: string;
  knowledgeBase: string;
  temperature: number;
  maxReplyChars: number;
  triggerMode: AiTriggerMode;
  maxTurnsPerContact: number;
  dailyRequestCap: number;
  handoffKeywords: string;
}

export type SmtpProviderPreset =
  | "GMAIL"
  | "HOSTINGER"
  | "BREVO"
  | "RESEND"
  | "MAILGUN"
  | "CUSTOM";

export interface SmtpConfigItem {
  accountId: string;
  enabled: boolean;
  provider: SmtpProviderPreset;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  hasPassword: boolean;
  passwordHint: string | null;
  fromName: string;
  fromEmail: string;
  replyTo: string | null;
  dailySendCap: number;
}

export interface AutomationRuleItem {
  id: string;
  accountId: string;
  name: string;
  folder?: string | null;
  triggerType: TriggerType;
  mediaId: string;
  mediaCaption: string | null;
  keywords: string;
  matchMode: MatchMode;
  dmMessage: string;
  buttonTitle: string | null;
  buttonUrl: string | null;
  button2Title?: string | null;
  button2Url?: string | null;
  carouselJson?: string | null;
  trackLinks?: boolean;
  publicReplyEnabled: boolean;
  publicReplyText: string | null;
  requireFollow?: boolean;
  followPromptMessage?: string | null;
  followButtonLabel?: string | null;
  notFollowingMessage?: string | null;
  followUpEnabled?: boolean;
  followUpDelayHours?: number;
  followUpMessage?: string | null;
  outboundWebhookUrl?: string | null;
  outboundWebhookSecret?: string | null;
  isActive: boolean;
  triggerCount: number;
  clicks?: number;
  account?: { id: string; username: string };
}

export interface DmJobItem {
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

export interface WebhookLogItem {
  id: string;
  eventType: string;
  summary: string;
  payloadJson: string;
  createdAt: string;
}

export interface DashboardStats {
  sentCount: number;
  pendingCount: number;
  failedCount: number;
  activeRules: number;
  totalClicks?: number;
  awaitingFollowCount?: number;
}
