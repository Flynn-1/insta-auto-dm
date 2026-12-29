export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface IgAccount {
  id: string;
  igUserId: string;
  username: string;
  name: string | null;
  profilePictureUrl: string | null;
  tokenExpiresAt: string;
  isActive: boolean;
}

export interface IgMedia {
  id: string;
  caption?: string;
  media_type: string;
  media_product_type?: "REELS" | "FEED" | "STORY" | "LIVE" | string;
  thumbnail_url?: string;
  media_url?: string;
}

export type TriggerType = "COMMENT" | "DM" | "STORY_REPLY";
export type MatchMode = "CONTAINS" | "EXACT" | "ANY";

export interface AutomationRuleItem {
  id: string;
  accountId: string;
  name: string;
  triggerType: TriggerType;
  mediaId: string;
  mediaCaption: string | null;
  keywords: string;
  matchMode: MatchMode;
  dmMessage: string;
  buttonTitle: string | null;
  buttonUrl: string | null;
  publicReplyEnabled: boolean;
  publicReplyText: string | null;
  isActive: boolean;
  triggerCount: number;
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
}
