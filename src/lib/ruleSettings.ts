import type {
  MediaAttachmentType,
  RuleAdvancedSettings,
} from "@/components/workspace/types";

export const DEFAULT_RULE_ADVANCED_SETTINGS: RuleAdvancedSettings = {
  excludeKeywords: "",
  autoTags: [],
  startsAt: "",
  endsAt: "",
  maxDmsPerMinute: 0,
  mediaAttachmentType: "NONE",
  mediaAttachmentUrl: "",
  builderMode: "quick",
  flowGraphJson: "",
};

const VALID_MEDIA_TYPES = new Set<MediaAttachmentType>([
  "NONE",
  "AUDIO",
  "IMAGE",
  "VIDEO",
]);

function safeParseObject(
  raw: string | null | undefined
): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function extractRuleAdvancedSettings(
  steps:
    | Array<{
        stepType: string;
        config?: Record<string, unknown> | null;
        configJson?: string | null;
      }>
    | null
    | undefined
): RuleAdvancedSettings {
  if (!Array.isArray(steps)) return { ...DEFAULT_RULE_ADVANCED_SETTINGS };
  const row = steps.find((s) => s.stepType === "RULE_SETTINGS");
  if (!row) return { ...DEFAULT_RULE_ADVANCED_SETTINGS };

  const raw =
    row.config && typeof row.config === "object"
      ? row.config
      : safeParseObject(row.configJson);

  const rawMediaType =
    typeof raw.mediaAttachmentType === "string"
      ? (raw.mediaAttachmentType as MediaAttachmentType)
      : "NONE";
  const maxPerMin = Number(raw.maxDmsPerMinute);

  return {
    excludeKeywords:
      typeof raw.excludeKeywords === "string" ? raw.excludeKeywords : "",
    autoTags: Array.isArray(raw.autoTags)
      ? raw.autoTags
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 10)
      : [],
    startsAt: typeof raw.startsAt === "string" ? raw.startsAt : "",
    endsAt: typeof raw.endsAt === "string" ? raw.endsAt : "",
    maxDmsPerMinute: Number.isFinite(maxPerMin)
      ? Math.max(0, Math.min(500, Math.round(maxPerMin)))
      : 0,
    mediaAttachmentType: VALID_MEDIA_TYPES.has(rawMediaType)
      ? rawMediaType
      : "NONE",
    mediaAttachmentUrl:
      typeof raw.mediaAttachmentUrl === "string" ? raw.mediaAttachmentUrl : "",
    builderMode: raw.builderMode === "flow" ? "flow" : "quick",
    flowGraphJson:
      typeof raw.flowGraphJson === "string"
        ? raw.flowGraphJson.slice(0, 100000)
        : "",
  };
}

const CLIENT_SECRET_MASK = "••••••••";

type RawFlowNode = {
  kind?: unknown;
  actionTags?: unknown;
  actionFieldKey?: unknown;
  actionFieldValue?: unknown;
  actionNotifyLiveChat?: unknown;
  actionPreset?: unknown;
  actionDestinationUrl?: unknown;
  actionApiKey?: unknown;
};

export interface CompiledActionStep {
  stepType: "ACTION";
  config: {
    addTags: string[];
    removeTags: string[];
    setCustomFieldKey: string | null;
    setCustomFieldValue: string | null;
    pauseBotMinutes: number;
    notifyLiveChat: boolean;
    preset: "NONE" | "GOOGLE_SHEETS" | "KLAVIYO";
    destinationUrl: string | null;
    apiKey: string | null;
  };
}

export function extractActionStepsFromFlowGraph(
  flowGraphJson: string | null | undefined
): CompiledActionStep[] {
  if (!flowGraphJson?.trim()) return [];
  const parsed = safeParseObject(flowGraphJson);
  const rawNodes = Array.isArray(parsed.nodes) ? parsed.nodes : [];
  const out: CompiledActionStep[] = [];

  for (const item of rawNodes) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const node = item as RawFlowNode;
    if (node.kind !== "action") continue;

    const tags =
      typeof node.actionTags === "string"
        ? node.actionTags
            .split(",")
            .map((t) => t.trim().slice(0, 40))
            .filter(Boolean)
            .slice(0, 10)
        : [];
    const presetRaw =
      node.actionPreset === "GOOGLE_SHEETS" || node.actionPreset === "KLAVIYO"
        ? node.actionPreset
        : "NONE";
    const fieldKey =
      typeof node.actionFieldKey === "string"
        ? node.actionFieldKey.trim().slice(0, 40)
        : "";
    const fieldValue =
      typeof node.actionFieldValue === "string"
        ? node.actionFieldValue.trim().slice(0, 500)
        : "";
    const destinationUrl =
      typeof node.actionDestinationUrl === "string"
        ? node.actionDestinationUrl.trim().slice(0, 1000)
        : "";
    const apiKey =
      typeof node.actionApiKey === "string"
        ? node.actionApiKey.trim().slice(0, 300)
        : "";

    out.push({
      stepType: "ACTION",
      config: {
        addTags: tags,
        removeTags: [],
        setCustomFieldKey: fieldKey || null,
        setCustomFieldValue: fieldValue || null,
        pauseBotMinutes: 0,
        notifyLiveChat: Boolean(node.actionNotifyLiveChat),
        preset: presetRaw,
        destinationUrl: presetRaw === "GOOGLE_SHEETS" && destinationUrl ? destinationUrl : null,
        apiKey: presetRaw === "KLAVIYO" && apiKey ? apiKey : null,
      },
    });
  }

  return out;
}

export function scrubSecretsFromFlowGraphJson(
  flowGraphJson: string | null | undefined
): string {
  if (!flowGraphJson?.trim()) return "";
  try {
    const parsed = JSON.parse(flowGraphJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.nodes)) {
      return flowGraphJson.slice(0, 100000);
    }
    const nodes = parsed.nodes.map((node) => {
      if (!node || typeof node !== "object" || Array.isArray(node)) return node;
      const rec = node as Record<string, unknown>;
      if (typeof rec.actionApiKey === "string" && rec.actionApiKey.trim()) {
        return { ...rec, actionApiKey: CLIENT_SECRET_MASK };
      }
      return rec;
    });
    return JSON.stringify({ ...parsed, nodes }).slice(0, 100000);
  } catch {
    return flowGraphJson.slice(0, 100000);
  }
}

export interface CompiledSplitTestVariant {
  key: string;
  label: string;
  weight: number;
  message: string;
  buttonTitle: string | null;
  buttonUrl: string | null;
}

export interface CompiledSplitTestStep {
  stepType: "SPLIT_TEST";
  config: {
    variants: CompiledSplitTestVariant[];
  };
}

export interface CompiledAiAgentStep {
  stepType: "AI_AGENT";
  config: {
    mode:
      | "SINGLE_REPLY"
      | "QA_SUPPORT"
      | "QUALIFY_COLLECT"
      | "SALES_CLOSER"
      | "CUSTOM";
    openingMessage: string | null;
    goalPrompt: string;
    collectField: "NONE" | "EMAIL" | "PHONE" | "NAME" | "CUSTOM";
    customFieldKey: string | null;
    maxTurns: number;
    useGlobalVoice: boolean;
    toneOverride: string | null;
    stepKnowledge: string | null;
    handoffOnEscalation: boolean;
  };
}

const VARIANT_KEYS = ["A", "B", "C", "D", "E", "F"];

export function extractSplitTestStepsFromFlowGraph(
  flowGraphJson: string | null | undefined
): CompiledSplitTestStep[] {
  if (!flowGraphJson?.trim()) return [];
  const parsed = safeParseObject(flowGraphJson);
  const rawNodes = Array.isArray(parsed.nodes) ? parsed.nodes : [];
  const out: CompiledSplitTestStep[] = [];

  for (const item of rawNodes) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const node = item as Record<string, unknown>;
    if (node.kind !== "splitTest") continue;

    let variants: CompiledSplitTestVariant[] = [];
    if (Array.isArray(node.splitVariants) && node.splitVariants.length >= 2) {
      variants = node.splitVariants
        .slice(0, 6)
        .map((v, idx) => {
          const rec =
            v && typeof v === "object" && !Array.isArray(v)
              ? (v as Record<string, unknown>)
              : {};
          const key =
            typeof rec.key === "string" && rec.key.trim()
              ? rec.key.trim().slice(0, 12)
              : VARIANT_KEYS[idx] || `V${idx + 1}`;
          const label =
            typeof rec.label === "string" && rec.label.trim()
              ? rec.label.trim().slice(0, 40)
              : `Variant ${key}`;
          const rawWeight = Number(rec.weight);
          const weight = Number.isFinite(rawWeight)
            ? Math.max(1, Math.min(100, Math.round(rawWeight)))
            : 10;
          const message =
            typeof rec.message === "string" && rec.message.trim()
              ? rec.message.trim().slice(0, 1000)
              : `Hey {username}! Variant ${key} message.`;
          const buttonTitle =
            typeof rec.buttonTitle === "string" && rec.buttonTitle.trim()
              ? rec.buttonTitle.trim().slice(0, 20)
              : null;
          const buttonUrl =
            typeof rec.buttonUrl === "string" && rec.buttonUrl.trim()
              ? rec.buttonUrl.trim().slice(0, 1000)
              : null;
          return { key, label, weight, message, buttonTitle, buttonUrl };
        });
    } else {
      const weightA = Math.max(
        1,
        Math.min(99, Math.round(Number(node.splitWeightA) || 50))
      );
      const msgA =
        typeof node.text === "string" && node.text.trim()
          ? node.text.trim().slice(0, 1000)
          : "Hey {username}! Here is Variant A — grab your link below.";
      const msgB =
        typeof node.splitMessageB === "string" && node.splitMessageB.trim()
          ? node.splitMessageB.trim().slice(0, 1000)
          : "Hey {username}! Quick gift for you — tap to open.";
      variants = [
        {
          key: "A",
          label: "Variant A",
          weight: weightA,
          message: msgA,
          buttonTitle: null,
          buttonUrl: null,
        },
        {
          key: "B",
          label: "Variant B",
          weight: Math.max(1, 100 - weightA),
          message: msgB,
          buttonTitle: null,
          buttonUrl: null,
        },
      ];
    }

    if (variants.length >= 2) {
      out.push({ stepType: "SPLIT_TEST", config: { variants } });
    }
  }

  return out;
}

const VALID_AI_MODES = new Set<CompiledAiAgentStep["config"]["mode"]>([
  "SINGLE_REPLY",
  "QA_SUPPORT",
  "QUALIFY_COLLECT",
  "SALES_CLOSER",
  "CUSTOM",
]);

const VALID_AI_COLLECT = new Set<CompiledAiAgentStep["config"]["collectField"]>([
  "NONE",
  "EMAIL",
  "PHONE",
  "NAME",
  "CUSTOM",
]);

export function extractAiAgentStepsFromFlowGraph(
  flowGraphJson: string | null | undefined
): CompiledAiAgentStep[] {
  if (!flowGraphJson?.trim()) return [];
  const parsed = safeParseObject(flowGraphJson);
  const rawNodes = Array.isArray(parsed.nodes) ? parsed.nodes : [];
  const out: CompiledAiAgentStep[] = [];

  for (const item of rawNodes) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const node = item as Record<string, unknown>;
    if (node.kind !== "aiAgent") continue;

    const modeRaw =
      typeof node.aiMode === "string"
        ? (node.aiMode as CompiledAiAgentStep["config"]["mode"])
        : "QUALIFY_COLLECT";
    const mode = VALID_AI_MODES.has(modeRaw) ? modeRaw : "QUALIFY_COLLECT";

    const collectRaw =
      typeof node.aiCollectField === "string"
        ? (node.aiCollectField as CompiledAiAgentStep["config"]["collectField"])
        : mode === "QUALIFY_COLLECT"
          ? "EMAIL"
          : "NONE";
    const collectField = VALID_AI_COLLECT.has(collectRaw) ? collectRaw : "NONE";

    const goalPrompt =
      typeof node.text === "string" && node.text.trim()
        ? node.text.trim().slice(0, 1500)
        : "Answer follower questions naturally in your creator voice.";
    const openingMessage =
      typeof node.aiOpeningMessage === "string" && node.aiOpeningMessage.trim()
        ? node.aiOpeningMessage.trim().slice(0, 1000)
        : null;
    const customFieldKey =
      typeof node.aiCustomFieldKey === "string" && node.aiCustomFieldKey.trim()
        ? node.aiCustomFieldKey.trim().slice(0, 40)
        : null;
    const rawTurns = Number(node.aiMaxTurns);
    const maxTurns = Number.isFinite(rawTurns)
      ? Math.max(1, Math.min(10, Math.round(rawTurns)))
      : 3;
    const toneOverride =
      typeof node.aiToneOverride === "string" && node.aiToneOverride.trim()
        ? node.aiToneOverride.trim().slice(0, 400)
        : null;
    const stepKnowledge =
      typeof node.aiStepKnowledge === "string" && node.aiStepKnowledge.trim()
        ? node.aiStepKnowledge.trim().slice(0, 4000)
        : null;

    out.push({
      stepType: "AI_AGENT",
      config: {
        mode,
        openingMessage,
        goalPrompt,
        collectField,
        customFieldKey: collectField === "CUSTOM" ? customFieldKey : null,
        maxTurns: mode === "SINGLE_REPLY" ? 1 : maxTurns,
        useGlobalVoice: node.aiUseGlobalVoice !== false,
        toneOverride,
        stepKnowledge,
        handoffOnEscalation: node.aiHandoffOnEscalation !== false,
      },
    });
  }

  return out;
}
