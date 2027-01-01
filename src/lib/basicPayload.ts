import type { SavedEmailTemplate } from "./emailTemplates";

export interface StoredStarterItem {
  title: string;
  reply: string;
}

export interface StoredPersistentMenuItem {
  title: string;
  type: "web_url" | "postback";
  url?: string;
  payload?: string;
}

export interface HealthAlertsSettings {
  enabled: boolean;
  emailEnabled: boolean;
  webhookUrl: string;
  alertEmail?: string;
  lastTokenAlertAt?: string;
  lastFailureAlertAt?: string;
}

export type AiVoiceTone =
  | "CASUAL_CREATOR"
  | "WARM_COACH"
  | "DIRECT_CLOSER"
  | "FRIENDLY_SUPPORT"
  | "WITTY"
  | "CUSTOM";

export interface AiCopilotFaq {
  q: string;
  a: string;
}

export interface AiCopilotApprovedLink {
  label: string;
  url: string;
  note?: string;
}

export interface AiCopilotProfile {
  voiceTone: AiVoiceTone;
  customToneNotes: string;
  replyLength: "SHORT" | "MEDIUM" | "DETAILED";
  emojiLevel: "NONE" | "LIGHT" | "EXPRESSIVE";
  language: string;
  sampleReplies: string[];
  voiceDna: string;
  guardrails: string;
  faqs: AiCopilotFaq[];
  approvedLinks: AiCopilotApprovedLink[];
  channels: {
    dms: "OFF" | "FALLBACK" | "ALL";
    storyReplies: boolean;
    storyMentions: boolean;
    liveComments: boolean;
    postComments: boolean;
  };
  intentRadar: {
    enabled: boolean;
    autoTagHotLeads: boolean;
    autoPauseOnHotLead: boolean;
    alertWebhookOnHotLead: boolean;
  };
  humanization: {
    delayMode: "ADAPTIVE" | "INSTANT";
    casualImperfections: "OFF" | "SUBTLE";
  };
}

export const DEFAULT_AI_COPILOT_PROFILE: AiCopilotProfile = {
  voiceTone: "CASUAL_CREATOR",
  customToneNotes: "",
  replyLength: "SHORT",
  emojiLevel: "LIGHT",
  language: "Auto-match follower",
  sampleReplies: [],
  voiceDna: "",
  guardrails: "",
  faqs: [],
  approvedLinks: [],
  channels: {
    dms: "FALLBACK",
    storyReplies: false,
    storyMentions: false,
    liveComments: false,
    postComments: false,
  },
  intentRadar: {
    enabled: true,
    autoTagHotLeads: true,
    autoPauseOnHotLead: false,
    alertWebhookOnHotLead: false,
  },
  humanization: {
    delayMode: "ADAPTIVE",
    casualImperfections: "SUBTLE",
  },
};

export interface ParsedBasicPayload {
  starters: StoredStarterItem[];
  persistentMenu: StoredPersistentMenuItem[];
  savedEmailTemplates: SavedEmailTemplate[];
  cannedReplies?: string[];
  healthAlerts?: HealthAlertsSettings;
  aiCopilot?: AiCopilotProfile;
}

const VALID_VOICE_TONES = new Set<AiVoiceTone>([
  "CASUAL_CREATOR",
  "WARM_COACH",
  "DIRECT_CLOSER",
  "FRIENDLY_SUPPORT",
  "WITTY",
  "CUSTOM",
]);

function parseAiCopilot(raw: unknown): AiCopilotProfile | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const ch =
    obj.channels && typeof obj.channels === "object" && !Array.isArray(obj.channels)
      ? (obj.channels as Record<string, unknown>)
      : {};
  const ir =
    obj.intentRadar && typeof obj.intentRadar === "object" && !Array.isArray(obj.intentRadar)
      ? (obj.intentRadar as Record<string, unknown>)
      : {};
  const hum =
    obj.humanization && typeof obj.humanization === "object" && !Array.isArray(obj.humanization)
      ? (obj.humanization as Record<string, unknown>)
      : {};

  const voiceTone = VALID_VOICE_TONES.has(obj.voiceTone as AiVoiceTone)
    ? (obj.voiceTone as AiVoiceTone)
    : "CASUAL_CREATOR";
  const replyLength =
    obj.replyLength === "MEDIUM" || obj.replyLength === "DETAILED"
      ? obj.replyLength
      : "SHORT";
  const emojiLevel =
    obj.emojiLevel === "NONE" || obj.emojiLevel === "EXPRESSIVE"
      ? obj.emojiLevel
      : "LIGHT";
  const dms =
    ch.dms === "OFF" || ch.dms === "ALL" ? ch.dms : "FALLBACK";

  const sampleReplies = Array.isArray(obj.sampleReplies)
    ? obj.sampleReplies
        .filter((s): s is string => typeof s === "string")
        .map((s) => s.trim().slice(0, 600))
        .filter(Boolean)
        .slice(0, 6)
    : [];

  const faqs: AiCopilotFaq[] = Array.isArray(obj.faqs)
    ? obj.faqs
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item) => ({
          q: typeof item.q === "string" ? item.q.trim().slice(0, 300) : "",
          a: typeof item.a === "string" ? item.a.trim().slice(0, 1000) : "",
        }))
        .filter((item) => item.q && item.a)
        .slice(0, 20)
    : [];

  const approvedLinks: AiCopilotApprovedLink[] = Array.isArray(obj.approvedLinks)
    ? obj.approvedLinks
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item) => ({
          label: typeof item.label === "string" ? item.label.trim().slice(0, 80) : "",
          url: typeof item.url === "string" ? item.url.trim().slice(0, 500) : "",
          note: typeof item.note === "string" ? item.note.trim().slice(0, 200) : undefined,
        }))
        .filter((item) => item.label && /^https:\/\//i.test(item.url))
        .slice(0, 15)
    : [];

  return {
    voiceTone,
    customToneNotes:
      typeof obj.customToneNotes === "string" ? obj.customToneNotes.slice(0, 1000) : "",
    replyLength,
    emojiLevel,
    language:
      typeof obj.language === "string" && obj.language.trim()
        ? obj.language.trim().slice(0, 60)
        : "Auto-match follower",
    sampleReplies,
    voiceDna: typeof obj.voiceDna === "string" ? obj.voiceDna.slice(0, 2000) : "",
    guardrails: typeof obj.guardrails === "string" ? obj.guardrails.slice(0, 1500) : "",
    faqs,
    approvedLinks,
    channels: {
      dms,
      storyReplies: Boolean(ch.storyReplies),
      storyMentions: Boolean(ch.storyMentions),
      liveComments: Boolean(ch.liveComments),
      postComments: Boolean(ch.postComments),
    },
    intentRadar: {
      enabled: ir.enabled !== false,
      autoTagHotLeads: ir.autoTagHotLeads !== false,
      autoPauseOnHotLead: Boolean(ir.autoPauseOnHotLead),
      alertWebhookOnHotLead: Boolean(ir.alertWebhookOnHotLead),
    },
    humanization: {
      delayMode: hum.delayMode === "INSTANT" ? "INSTANT" : "ADAPTIVE",
      casualImperfections: hum.casualImperfections === "OFF" ? "OFF" : "SUBTLE",
    },
  };
}

function parseHealthAlerts(raw: unknown): HealthAlertsSettings | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const result: HealthAlertsSettings = {
    enabled: Boolean(obj.enabled),
    emailEnabled: Boolean(obj.emailEnabled),
    webhookUrl: typeof obj.webhookUrl === "string" ? obj.webhookUrl : "",
  };
  if (typeof obj.alertEmail === "string" && obj.alertEmail.trim()) {
    result.alertEmail = obj.alertEmail.trim();
  }
  if (typeof obj.lastTokenAlertAt === "string" && obj.lastTokenAlertAt) {
    result.lastTokenAlertAt = obj.lastTokenAlertAt;
  }
  if (typeof obj.lastFailureAlertAt === "string" && obj.lastFailureAlertAt) {
    result.lastFailureAlertAt = obj.lastFailureAlertAt;
  }
  return result;
}

export function parseBasicPayload(
  raw: string | null | undefined
): ParsedBasicPayload {
  if (!raw) {
    return { starters: [], persistentMenu: [], savedEmailTemplates: [] };
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return {
        starters: parsed,
        persistentMenu: [],
        savedEmailTemplates: [],
      };
    }
    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      const result: ParsedBasicPayload = {
        starters: Array.isArray(obj.starters)
          ? (obj.starters as StoredStarterItem[])
          : [],
        persistentMenu: Array.isArray(obj.persistentMenu)
          ? (obj.persistentMenu as StoredPersistentMenuItem[])
          : [],
        savedEmailTemplates: Array.isArray(obj.savedEmailTemplates)
          ? (obj.savedEmailTemplates as SavedEmailTemplate[])
          : [],
      };
      if (Array.isArray(obj.cannedReplies)) {
        result.cannedReplies = obj.cannedReplies.filter(
          (item): item is string => typeof item === "string"
        );
      }
      const healthAlerts = parseHealthAlerts(obj.healthAlerts);
      if (healthAlerts) {
        result.healthAlerts = healthAlerts;
      }
      const aiCopilot = parseAiCopilot(obj.aiCopilot);
      if (aiCopilot) {
        result.aiCopilot = aiCopilot;
      }
      return result;
    }
  } catch {
    // ignore malformed JSON
  }
  return { starters: [], persistentMenu: [], savedEmailTemplates: [] };
}

export function serializeBasicPayload(payload: ParsedBasicPayload): string {
  const hasExtendedFields =
    payload.persistentMenu.length > 0 ||
    payload.savedEmailTemplates.length > 0 ||
    payload.cannedReplies !== undefined ||
    payload.healthAlerts !== undefined ||
    payload.aiCopilot !== undefined;

  if (!hasExtendedFields) {
    return JSON.stringify(payload.starters);
  }

  const out: Record<string, unknown> = {
    starters: payload.starters,
    persistentMenu: payload.persistentMenu,
    savedEmailTemplates: payload.savedEmailTemplates,
  };
  if (payload.cannedReplies !== undefined) {
    out.cannedReplies = payload.cannedReplies;
  }
  if (payload.healthAlerts !== undefined) {
    out.healthAlerts = payload.healthAlerts;
  }
  if (payload.aiCopilot !== undefined) {
    out.aiCopilot = payload.aiCopilot;
  }
  return JSON.stringify(out);
}
