"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Film,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  Mail,
  MessageCircle,
  Plus,
  Radio,
  Redo2,
  Sparkles,
  Undo2,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import PhoneSimulator from "./PhoneSimulator";
import LeadEmailBuilderCard from "./LeadEmailBuilderCard";
import type { AiFlowStepDraft, FlowCanvasHandle } from "./FlowCanvasView";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import { invalidateCachedJson } from "@/lib/clientCache";
import {
  DEFAULT_STUDIO_LEAD_EMAIL_CONFIG,
  stepsToStudioLeadEmailConfig,
  studioLeadEmailConfigToSteps,
  type StudioLeadEmailConfig,
} from "@/lib/emailTemplates";
import {
  DEFAULT_RULE_ADVANCED_SETTINGS,
  extractActionStepsFromFlowGraph,
  extractAiAgentStepsFromFlowGraph,
  extractRuleAdvancedSettings,
  extractSplitTestStepsFromFlowGraph,
  scrubSecretsFromFlowGraphJson,
} from "@/lib/ruleSettings";
import type { MediaAttachmentType, RuleAdvancedSettings } from "./types";

const FlowCanvasView = dynamic(() => import("./FlowCanvasView"), {
  ssr: false,
  loading: () => (
    <div className="bg-blueprint-grid-dark flex min-h-[calc(100dvh-56px)] flex-1 items-center justify-center bg-[#0f0f0f] font-mono text-xs uppercase tracking-wider text-[#fff100]">
      Loading Flow Canvas…
    </div>
  ),
});
import JellyTabs from "@/components/ui/JellyTabs";
import { getTemplateById } from "@/lib/templates";
import type {
  AutomationRuleItem,
  CarouselCardItem,
  DashboardStats,
  IgAccount,
  IgMedia,
  MatchMode,
  TriggerType,
} from "./types";

const EMPTY_CARD: CarouselCardItem = {
  title: "",
  subtitle: "",
  imageUrl: "",
  buttonTitle: "View Offer",
  buttonUrl: "https://cylrc.com",
};

function getMediaKind(item: IgMedia): "REELS" | "FEED" | "STORY" | "LIVE" {
  const product = (item.media_product_type || "").toUpperCase();
  if (product === "STORY") return "STORY";
  if (product === "LIVE") return "LIVE";
  if (
    product === "REELS" ||
    (item.media_type === "VIDEO" && product !== "FEED")
  ) {
    return "REELS";
  }
  return "FEED";
}

function splitReplies(raw?: string | null): [string, string, string] {
  const lines = (raw || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return [lines[0] || "", lines[1] || "", lines[2] || ""];
}

export default function ReelStudio() {
  const router = useRouter();
  const dmInputRef = useRef<HTMLTextAreaElement>(null);
  const appliedQueryRef = useRef(false);
  const flowHandleRef = useRef<FlowCanvasHandle | null>(null);
  const [historyState, setHistoryState] = useState({
    canUndo: false,
    canRedo: false,
  });

  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [media, setMedia] = useState<IgMedia[]>([]);
  const [rules, setRules] = useState<AutomationRuleItem[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    activeRules: 0,
    sentCount: 0,
    pendingCount: 0,
    failedCount: 0,
    totalClicks: 0,
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // ManyChat-style editor controls
  const [builderMode, setBuilderMode] = useState<"quick" | "flow">("quick");
  const [modeLocked, setModeLocked] = useState(false);
  const [hasFlowOnlyNodes, setHasFlowOnlyNodes] = useState(false);
  const [pendingModeSwitch, setPendingModeSwitch] = useState<
    "quick" | "flow" | null
  >(null);
  const [flowRebuildKey, setFlowRebuildKey] = useState(0);
  const [canvasTab, setCanvasTab] = useState<"preview" | "insights">("preview");
  const [showFlowPreview, setShowFlowPreview] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [quickChannel, setQuickChannel] = useState<
    "POST" | "STORY" | "LIVE" | "DM"
  >("POST");

  // Rule state
  const [name, setName] = useState("Auto-DM links from comments");
  const [folder, setFolder] = useState("Lead Magnets");
  const [triggerType, setTriggerType] = useState<TriggerType>("COMMENT");
  const [mediaId, setMediaId] = useState("ALL");
  const [matchMode, setMatchMode] = useState<MatchMode>("CONTAINS");
  const [keywords, setKeywords] = useState("Link");
  const [replyLines, setReplyLines] = useState<[string, string, string]>([
    "Thanks! Please see DMs.",
    "Sent you a message! Check it out!",
    "Nice! Check your DMs!",
  ]);
  const [publicReplyEnabled, setPublicReplyEnabled] = useState(true);

  const [requireFollow, setRequireFollow] = useState(false);
  const [followPromptMessage, setFollowPromptMessage] = useState(
    "Hey there! Please follow our page first so I can send you the link, then tap below."
  );
  const [followButtonLabel, setFollowButtonLabel] =
    useState("Yes, I followed!");
  const [notFollowingMessage, setNotFollowingMessage] = useState(
    "Looks like you haven't followed yet! Tap Follow on our profile and press confirm again."
  );

  const [messageFormat, setMessageFormat] = useState<"TEXT" | "CAROUSEL">(
    "TEXT"
  );
  const [dmMessage, setDmMessage] = useState(
    "Hey {username}! I'm so happy you're here — here is the link you asked for:"
  );
  const [buttonTitle, setButtonTitle] = useState("Send me the link");
  const [buttonUrl, setButtonUrl] = useState("https://cylrc.com/resource");
  const [button2Title, setButton2Title] = useState("");
  const [button2Url, setButton2Url] = useState("");
  const [carouselCards, setCarouselCards] = useState<CarouselCardItem[]>([
    {
      title: "2026 Creator Kit",
      subtitle: "Templates, hooks & checklists",
      imageUrl: "",
      buttonTitle: "Get Kit",
      buttonUrl: "https://cylrc.com/kit",
    },
  ]);

  const [followUpEnabled, setFollowUpEnabled] = useState(false);
  const [followUpDelayHours, setFollowUpDelayHours] = useState(23);
  const [followUpMessage, setFollowUpMessage] = useState(
    "Hey {username}, just checking in — did you grab the link above?"
  );
  const [aiStep, setAiStep] = useState<AiFlowStepDraft | null>(null);
  const [aiOpeningMessage, setAiOpeningMessage] = useState<string | null>(null);
  const [leadEmailConfig, setLeadEmailConfig] = useState<StudioLeadEmailConfig>(
    DEFAULT_STUDIO_LEAD_EMAIL_CONFIG
  );
  const [advancedSettings, setAdvancedSettings] =
    useState<RuleAdvancedSettings>(DEFAULT_RULE_ADVANCED_SETTINGS);
  const [autoTagDraft, setAutoTagDraft] = useState("");
  const [generatingReplies, setGeneratingReplies] = useState(false);
  const [preservedOtherSteps, setPreservedOtherSteps] = useState<
    Array<{ stepType: string; config: Record<string, unknown> }>
  >([]);
  const [stepsHydrated, setStepsHydrated] = useState(false);
  const [stepsLoadFailed, setStepsLoadFailed] = useState(false);
  const [showFlowLeadModal, setShowFlowLeadModal] = useState(false);
  const [savingRule, setSavingRule] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, rulesRes, logsRes] = await Promise.all([
        fetch("/api/accounts"),
        fetch("/api/rules"),
        fetch("/api/logs"),
      ]);

      if (accRes.status === 401 || rulesRes.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }

      if (accRes.ok) {
        const data = await accRes.json();
        const list: IgAccount[] = data.accounts || [];
        setAccounts(list);
        setSelectedAccountId((prev) => prev || list[0]?.id || "");
      }
      if (rulesRes.ok) {
        const data = await rulesRes.json();
        setRules(data.rules || []);
      }
      if (logsRes.ok) {
        const data = await logsRes.json();
        if (data.stats) setStats(data.stats);
      }
    } catch {
      setErrorBanner("Could not load builder data. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadWorkspace();
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => {
        import("./FlowCanvasView").catch(() => undefined);
      });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => {
      import("./FlowCanvasView").catch(() => undefined);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [loadWorkspace]);

  useEffect(() => {
    if (!selectedAccountId) return;
    fetch(`/api/media?accountId=${encodeURIComponent(selectedAccountId)}`)
      .then((r) => (r.ok ? r.json() : { media: [] }))
      .then((d) => setMedia(d.media || []))
      .catch(() => setMedia([]));
  }, [selectedAccountId]);

  useEffect(() => {
    if (appliedQueryRef.current || loading) return;
    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");
    const templateId = params.get("template");
    const mode = params.get("mode");
    if (mode === "flow") setBuilderMode("flow");

    if (editId) {
      const target = rules.find((r) => r.id === editId);
      if (!target) {
        appliedQueryRef.current = true;
        setErrorBanner("Automation to edit was not found.");
        return;
      }
      appliedQueryRef.current = true;
      setEditingRuleId(target.id);
      setIsActive(Boolean(target.isActive));
      setSelectedAccountId(target.accountId);
      setName(target.name);
      setFolder(target.folder || "");
      setTriggerType(target.triggerType);
      setMediaId(target.mediaId || "ALL");
      setMatchMode(target.matchMode);
      setKeywords(target.keywords);
      setDmMessage(target.dmMessage);
      setButtonTitle(target.buttonTitle || "");
      setButtonUrl(target.buttonUrl || "");
      setButton2Title(target.button2Title || "");
      setButton2Url(target.button2Url || "");

      let parsedCards: CarouselCardItem[] = [];
      if (target.carouselJson) {
        try {
          const raw = JSON.parse(target.carouselJson);
          if (Array.isArray(raw)) parsedCards = raw;
        } catch {
          parsedCards = [];
        }
      }
      if (parsedCards.length > 0) {
        setMessageFormat("CAROUSEL");
        setCarouselCards(parsedCards.slice(0, 3));
        setBuilderMode("flow");
      } else {
        setMessageFormat("TEXT");
      }

      setRequireFollow(Boolean(target.requireFollow));
      if (target.followPromptMessage)
        setFollowPromptMessage(target.followPromptMessage);
      if (target.followButtonLabel)
        setFollowButtonLabel(target.followButtonLabel);
      if (target.notFollowingMessage)
        setNotFollowingMessage(target.notFollowingMessage);
      setFollowUpEnabled(Boolean(target.followUpEnabled));
      setFollowUpDelayHours(target.followUpDelayHours ?? 23);
      if (target.followUpMessage) setFollowUpMessage(target.followUpMessage);
      setPublicReplyEnabled(Boolean(target.publicReplyEnabled));
      if (target.publicReplyText) setReplyLines(splitReplies(target.publicReplyText));
      return;
    }

    const tpl = getTemplateById(templateId);
    if (tpl) {
      appliedQueryRef.current = true;
      setName(tpl.name);
      setFolder(tpl.folder);
      setTriggerType(tpl.triggerType);
      setMediaId("ALL");
      setMatchMode(tpl.matchMode);
      setKeywords(tpl.keywords);
      setPublicReplyEnabled(tpl.publicReplyEnabled);
      if (tpl.publicReplies) setReplyLines([...tpl.publicReplies]);
      setRequireFollow(tpl.requireFollow);
      setFollowPromptMessage(tpl.followPromptMessage || "");
      if (tpl.followButtonLabel) setFollowButtonLabel(tpl.followButtonLabel);
      if (tpl.notFollowingMessage)
        setNotFollowingMessage(tpl.notFollowingMessage);
      setDmMessage(tpl.dmMessage);
      setButtonTitle(tpl.buttonTitle);
      setButtonUrl(tpl.buttonUrl);
      setButton2Title(tpl.button2Title || "");
      setButton2Url(tpl.button2Url || "");
      if (tpl.messageFormat === "CAROUSEL" && tpl.carouselCards?.length) {
        setMessageFormat("CAROUSEL");
        setCarouselCards(tpl.carouselCards.slice(0, 3));
      } else {
        setMessageFormat("TEXT");
      }
      setFollowUpEnabled(Boolean(tpl.followUpEnabled));
      setFollowUpDelayHours(tpl.followUpDelayHours ?? 23);
      if (tpl.followUpMessage) setFollowUpMessage(tpl.followUpMessage);
      if (!mode) setBuilderMode(tpl.mode);
      return;
    }

    if (!mode) {
      try {
        const pref = localStorage.getItem("u_9a1f");
        if (pref === "flow" || pref === "quick") setBuilderMode(pref);
      } catch {
        // ignore storage errors
      }
    }

    appliedQueryRef.current = true;
  }, [loading, rules]);

  useEffect(() => {
    if (!editingRuleId) {
      setModeLocked(false);
      setHasFlowOnlyNodes(false);
      setLeadEmailConfig(DEFAULT_STUDIO_LEAD_EMAIL_CONFIG);
      setAdvancedSettings(DEFAULT_RULE_ADVANCED_SETTINGS);
      setPreservedOtherSteps([]);
      setAiStep(null);
      setAiOpeningMessage(null);
      setStepsHydrated(false);
      setStepsLoadFailed(false);
      return;
    }

    setStepsHydrated(false);
    setStepsLoadFailed(false);
    const controller = new AbortController();
    fetch(`/api/rules/${encodeURIComponent(editingRuleId)}/steps`, {
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) {
          throw new Error(`Failed to load automation steps (${r.status})`);
        }
        return r.json();
      })
      .then((data) => {
        const rawSteps: Array<{
          stepType: string;
          config?: Record<string, unknown>;
        }> = Array.isArray(data?.steps) ? data.steps : [];

        const extractedAdv = extractRuleAdvancedSettings(rawSteps);
        setLeadEmailConfig(stepsToStudioLeadEmailConfig(rawSteps));
        setAdvancedSettings(extractedAdv);
        setModeLocked(true);

        const hasFlowStep = rawSteps.some((s) =>
          ["AI_AGENT", "ACTION", "SPLIT_TEST", "MEDIA"].includes(s.stepType)
        );
        const hasCarousel = Boolean(
          rules.find((r) => r.id === editingRuleId)?.carouselJson
        );
        const shouldOpenInFlow =
          extractedAdv.builderMode === "flow" ||
          hasFlowStep ||
          hasCarousel;
        setBuilderMode(shouldOpenInFlow ? "flow" : "quick");

        const aiIdx = rawSteps.findIndex((s) => s.stepType === "AI_AGENT");
        const foundAi = aiIdx >= 0 ? rawSteps[aiIdx] : undefined;
        const pairedAiMsgIdx =
          aiIdx >= 0 && rawSteps[aiIdx + 1]?.stepType === "MESSAGE"
            ? aiIdx + 1
            : -1;

        setPreservedOtherSteps(
          rawSteps
            .filter(
              (s, idx) =>
                s.stepType !== "WAIT_FOR_INPUT" &&
                s.stepType !== "SEND_EMAIL" &&
                s.stepType !== "RULE_SETTINGS" &&
                !(
                  shouldOpenInFlow &&
                  (s.stepType === "ACTION" ||
                    s.stepType === "SPLIT_TEST" ||
                    s.stepType === "AI_AGENT")
                ) &&
                idx !== aiIdx &&
                idx !== pairedAiMsgIdx
            )
            .map((s) => ({
              stepType: s.stepType,
              config:
                s.config && typeof s.config === "object" ? s.config : {},
            }))
        );

        if (foundAi?.config) {
          setAiOpeningMessage(
            typeof foundAi.config.openingMessage === "string" &&
              foundAi.config.openingMessage.trim()
              ? foundAi.config.openingMessage
              : null
          );
          setAiStep({
            goalPrompt:
              typeof foundAi.config.goalPrompt === "string" &&
              foundAi.config.goalPrompt
                ? foundAi.config.goalPrompt
                : "Answer follower questions and ask for their email.",
            collectField:
              foundAi.config.collectField === "PHONE" ||
              foundAi.config.collectField === "NONE"
                ? foundAi.config.collectField
                : "EMAIL",
            maxTurns: Number(foundAi.config.maxTurns || 3),
          });
          setBuilderMode("flow");
        } else {
          setAiStep(null);
          setAiOpeningMessage(null);
        }

        setStepsHydrated(true);
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setStepsHydrated(false);
        setStepsLoadFailed(true);
        setErrorBanner(
          "Could not load existing Lead & Email steps. Reload before editing steps so existing sequence steps are preserved."
        );
      });

    return () => controller.abort();
  }, [editingRuleId]);

  const handleGraphJsonChange = useCallback(
    (json: string, flowOnly: boolean) => {
      setHasFlowOnlyNodes(flowOnly);
      setAdvancedSettings((prev) =>
        prev.flowGraphJson === json ? prev : { ...prev, flowGraphJson: json }
      );
    },
    []
  );

  const confirmSwitchToFlow = () => {
    setAdvancedSettings((prev) => ({
      ...prev,
      builderMode: "flow",
      flowGraphJson: "",
    }));
    setFlowRebuildKey((k) => k + 1);
    setBuilderMode("flow");
    setPendingModeSwitch(null);
    showToast("Converted to Flow Builder — click Update/Set Live to save.");
  };

  const confirmSwitchToQuick = () => {
    setAdvancedSettings((prev) => ({
      ...prev,
      builderMode: "quick",
      flowGraphJson: "",
    }));
    setHasFlowOnlyNodes(false);
    setBuilderMode("quick");
    setPendingModeSwitch(null);
    showToast("Switched to Quick Automation — click Update/Set Live to save.");
  };

  const publicReplyText = replyLines
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");

  const insertUsername = () => {
    const el = dmInputRef.current;
    if (!el) {
      setDmMessage((prev) => `${prev} {username}`.trimStart());
      return;
    }
    const start = el.selectionStart ?? dmMessage.length;
    const end = el.selectionEnd ?? dmMessage.length;
    setDmMessage(
      dmMessage.slice(0, start) + "{username}" + dmMessage.slice(end)
    );
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + 10, start + 10);
    });
  };

  const updateCard = (
    idx: number,
    key: keyof CarouselCardItem,
    value: string
  ) => {
    setCarouselCards((prev) =>
      prev.map((card, i) => (i === idx ? { ...card, [key]: value } : card))
    );
  };

  const handleSaveRule = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorBanner(null);
    if (!selectedAccountId) {
      setErrorBanner(
        "Connect an Instagram account or create a Demo Account in Settings first."
      );
      return;
    }

    setSavingRule(true);
    try {
      const selectedMedia = media.find((m) => m.id === mediaId);
      const isLive = selectedMedia && getMediaKind(selectedMedia) === "LIVE";
      const validCards = carouselCards.filter((c) => c.title.trim());
      const activeAcc = accounts.find((a) => a.id === selectedAccountId);
      const effectiveRequireFollow =
        activeAcc?.platform === "FACEBOOK" ? false : requireFollow;

      const payload = {
        name: name.trim() || "Untitled Automation",
        folder: folder.trim() || null,
        triggerType,
        mediaId,
        mediaCaption: selectedMedia?.caption || null,
        keywords,
        matchMode,
        dmMessage,
        buttonTitle:
          messageFormat === "TEXT" ? buttonTitle.trim() || null : null,
        buttonUrl: messageFormat === "TEXT" ? buttonUrl.trim() || null : null,
        button2Title:
          messageFormat === "TEXT" ? button2Title.trim() || null : null,
        button2Url:
          messageFormat === "TEXT" ? button2Url.trim() || null : null,
        carouselJson:
          messageFormat === "CAROUSEL" && validCards.length > 0
            ? JSON.stringify(validCards.slice(0, 3))
            : null,
        trackLinks: true,
        publicReplyEnabled:
          triggerType === "COMMENT" && !isLive && publicReplyEnabled,
        publicReplyText: publicReplyText || null,
        requireFollow: effectiveRequireFollow,
        followPromptMessage: effectiveRequireFollow
          ? followPromptMessage.trim() || null
          : null,
        followButtonLabel: effectiveRequireFollow
          ? followButtonLabel.trim() || null
          : null,
        notFollowingMessage: effectiveRequireFollow
          ? notFollowingMessage.trim() || null
          : null,
        followUpEnabled,
        followUpDelayHours,
        followUpMessage: followUpEnabled
          ? followUpMessage.trim() || null
          : null,
        isActive,
      };

      const res = editingRuleId
        ? await fetch(`/api/rules/${editingRuleId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/rules", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...payload,
              accountId: selectedAccountId,
              mediaThumbnail: selectedMedia?.thumbnail_url || null,
            }),
          });

      const resJson = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof resJson.error === "string"
            ? resJson.error
            : JSON.stringify(resJson.error || "Failed to save rule")
        );
      }

      const savedRuleId: string | undefined =
        editingRuleId || resJson?.rule?.id || resJson?.id;
      const leadSteps = studioLeadEmailConfigToSteps(leadEmailConfig);
      const hasAdvancedSettings =
        builderMode === "flow" ||
        Boolean(advancedSettings.excludeKeywords.trim()) ||
        advancedSettings.autoTags.length > 0 ||
        Boolean(advancedSettings.startsAt.trim()) ||
        Boolean(advancedSettings.endsAt.trim()) ||
        advancedSettings.maxDmsPerMinute > 0 ||
        advancedSettings.mediaAttachmentType !== "NONE" ||
        Boolean(advancedSettings.flowGraphJson);
      const ruleSettingsSteps = hasAdvancedSettings
        ? [
            {
              stepType: "RULE_SETTINGS",
              config: {
                excludeKeywords: advancedSettings.excludeKeywords.trim(),
                autoTags: advancedSettings.autoTags,
                startsAt: advancedSettings.startsAt.trim(),
                endsAt: advancedSettings.endsAt.trim(),
                maxDmsPerMinute: Math.max(
                  0,
                  Math.min(500, Number(advancedSettings.maxDmsPerMinute) || 0)
                ),
                mediaAttachmentType: advancedSettings.mediaAttachmentType,
                mediaAttachmentUrl: advancedSettings.mediaAttachmentUrl.trim(),
                builderMode,
                flowGraphJson:
                  builderMode === "flow"
                    ? scrubSecretsFromFlowGraphJson(
                        advancedSettings.flowGraphJson
                      )
                    : "",
              },
            },
          ]
        : [];
      const actionSteps =
        builderMode === "flow"
          ? extractActionStepsFromFlowGraph(advancedSettings.flowGraphJson)
          : [];
      const splitTestSteps =
        builderMode === "flow"
          ? extractSplitTestStepsFromFlowGraph(advancedSettings.flowGraphJson)
          : [];
      const graphAiSteps =
        builderMode === "flow"
          ? extractAiAgentStepsFromFlowGraph(advancedSettings.flowGraphJson)
          : [];
      const shouldSaveSteps = editingRuleId
        ? stepsHydrated
        : leadSteps.length > 0 ||
          aiStep !== null ||
          graphAiSteps.length > 0 ||
          splitTestSteps.length > 0 ||
          actionSteps.length > 0 ||
          hasAdvancedSettings;

      if (savedRuleId && shouldSaveSteps) {
        const aiSteps =
          graphAiSteps.length > 0
            ? graphAiSteps
            : aiStep
              ? [
                  {
                    stepType: "AI_AGENT",
                    config: {
                      openingMessage:
                        aiOpeningMessage ||
                        "Got your message! Quick question before I send the link — how can I help, or what's the best email to send it to?",
                      goalPrompt: aiStep.goalPrompt,
                      collectField: aiStep.collectField,
                      maxTurns: aiStep.maxTurns,
                    },
                  },
                  {
                    stepType: "MESSAGE",
                    config: {
                      text:
                        dmMessage.trim() ||
                        "Thanks! Here is the link you requested:",
                      buttonTitle:
                        messageFormat === "TEXT"
                          ? buttonTitle.trim().slice(0, 20) || null
                          : null,
                      buttonUrl:
                        messageFormat === "TEXT"
                          ? buttonUrl.trim() || null
                          : null,
                    },
                  },
                ]
              : [];
        const stepsPayload = [
          ...ruleSettingsSteps,
          ...leadSteps,
          ...aiSteps,
          ...splitTestSteps,
          ...actionSteps,
          ...preservedOtherSteps,
        ];

        const stepsRes = await fetch(
          `/api/rules/${encodeURIComponent(savedRuleId)}/steps`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ steps: stepsPayload }),
          }
        );
        if (!stepsRes.ok) {
          const stepsErr = await stepsRes.json().catch(() => ({}));
          throw new Error(
            typeof stepsErr.error === "string"
              ? `Rule saved, but failed to save Lead & Email steps: ${stepsErr.error}`
              : "Rule saved, but failed to save Lead & Email steps. Please check your Lead & Email fields and retry."
          );
        }
      }

      invalidateCachedJson("/api/");
      showToast(
        editingRuleId ? `Updated "${name}".` : `Saved "${name}".`
      );
      router.push("/dashboard/automations");
      router.refresh();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to save automation."
      );
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleActive = async () => {
    const next = !isActive;
    setIsActive(next);
    if (!editingRuleId) return;
    const res = await fetch(`/api/rules/${editingRuleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: next }),
    });
    if (res.ok) {
      invalidateCachedJson("/api/");
      showToast(next ? "Automation is now LIVE." : "Automation stopped.");
    }
  };

  const handleSimulateComment = async (text: string) => {
    const res = await fetch("/api/webhook/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId: selectedAccountId,
        triggerType,
        mediaId,
        username: "test_follower",
        text,
      }),
    });
    const data = await res.json();
    await loadWorkspace();
    if (data.matched) showToast(`Test DM matched (${data.status}).`);
    return { matched: Boolean(data.matched), status: data.status };
  };

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const isFacebook = selectedAccount?.platform === "FACEBOOK";
  const selectedMedia = media.find((m) => m.id === mediaId);
  const editingRule = editingRuleId
    ? rules.find((r) => r.id === editingRuleId)
    : undefined;
  const sends = editingRule?.triggerCount ?? stats.sentCount;
  const clicks = editingRule?.clicks ?? stats.totalClicks ?? 0;
  const ctrDenominator = Math.max(editingRule?.triggerCount ?? 0, sends, clicks);
  const ctrPercent =
    ctrDenominator > 0
      ? Math.min(100, Math.round((clicks / ctrDenominator) * 100))
      : 0;

  useEffect(() => {
    if (!showFlowPreview && !showFlowLeadModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowFlowPreview(false);
        setShowFlowLeadModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showFlowPreview, showFlowLeadModal]);

  const hasButtons =
    messageFormat === "TEXT" && Boolean(buttonTitle.trim() && buttonUrl.trim());
  const dmCharLimit = hasButtons ? 640 : 1000;
  const dmCharsLeft = dmCharLimit - dmMessage.length;

  const pickablePosts = media.filter((item) => {
    const k = getMediaKind(item);
    if (triggerType === "STORY_REPLY" || quickChannel === "STORY") {
      return k === "STORY";
    }
    if (quickChannel === "LIVE") return k === "LIVE";
    return k !== "STORY" && k !== "LIVE";
  });

  return (
    <div
      className={`flex flex-col bg-transparent text-[var(--lg-text-primary)] ${
        builderMode === "flow"
          ? "h-[calc(100dvh-152px)] max-h-[calc(100dvh-152px)] shrink-0 overflow-hidden md:h-[100dvh] md:max-h-[100dvh]"
          : "min-h-[100dvh] flex-1 lg:h-[100dvh] lg:max-h-[100dvh] lg:flex-none lg:shrink-0 lg:overflow-hidden"
      }`}
    >
      {/* Liquid Glass Builder Top Bar */}
      <header className="lg-clear-glass sticky top-0 z-40 flex min-h-[56px] shrink-0 flex-wrap items-center justify-between gap-2 border-x-0 border-t-0 px-3 py-2 md:flex-nowrap md:gap-3 lg:px-4">
        {/* Left: Breadcrumb Automations > Editable Title + LIVE/STOPPED badge */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
          <Link
            href="/dashboard/automations"
            aria-label="Back to Automations"
            title="Automations"
            className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] sm:min-h-[36px] 2xl:px-2.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden 2xl:inline">Automations</span>
          </Link>
          <span className="shrink-0 text-xs text-[var(--lg-text-muted)]" aria-hidden="true">
            ›
          </span>
          <input
            aria-label="Automation name"
            title={name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-w-0 max-w-[220px] shrink truncate rounded-lg bg-transparent px-1.5 py-1 text-base font-semibold text-[var(--lg-text-primary)] hover:bg-[var(--lg-surface-2)] focus:bg-[var(--lg-surface-2)] focus:outline-none sm:text-sm"
          />
          <span
            className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide"
            style={
              isActive
                ? {
                    backgroundColor: "var(--mc-live-bg)",
                    color: "var(--mc-live-text)",
                  }
                : {
                    backgroundColor: "var(--mc-stopped-bg)",
                    color: "var(--mc-stopped-text)",
                  }
            }
          >
            {isActive ? "LIVE" : "STOPPED"}
          </span>
          {selectedAccount && (
            <span
              className={`hidden shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase xl:inline-flex ${
                isFacebook
                  ? "bg-[#EFF6FF] text-[#1D4ED8]"
                  : "bg-[#FCE7F3] text-[#9D174D]"
              }`}
            >
              {isFacebook ? "FB" : "IG"}
            </span>
          )}
        </div>

        {/* Center: Unified Jelly Mode Switcher (confirms before switching saved automations) */}
        <div className="order-3 flex w-full shrink-0 items-center justify-center md:order-2 md:w-auto">
          {loading || (Boolean(editingRuleId) && !stepsHydrated && !stepsLoadFailed) ? (
            <div
              aria-hidden="true"
              className="h-[38px] w-[248px] animate-pulse rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]"
            />
          ) : (
            <JellyTabs<"quick" | "flow">
              ariaLabel="Builder mode"
              value={builderMode}
              onChange={(next) => {
                if (next === builderMode) return;
                if (modeLocked) {
                  setPendingModeSwitch(next);
                  return;
                }
                if (next === "flow" && builderMode === "quick") {
                  setAdvancedSettings((prev) => ({
                    ...prev,
                    builderMode: "flow",
                    flowGraphJson: "",
                  }));
                  setFlowRebuildKey((k) => k + 1);
                } else {
                  setAdvancedSettings((prev) => ({
                    ...prev,
                    builderMode: next,
                  }));
                }
                setBuilderMode(next);
              }}
              size="sm"
              variant="light"
              fullWidth
              className="md:inline-flex md:w-auto"
              items={[
                { value: "quick", label: "Quick Automation" },
                { value: "flow", label: "Flow Builder" },
              ]}
            />
          )}
        </div>

        {/* Right: Saved status + Preview (Flow mode) + Stop/Start + Set Live CTA */}
        <div className="order-2 flex shrink-0 items-center gap-1 sm:gap-1.5 md:order-3 xl:gap-2">
          {builderMode === "flow" && (
            <>
              <span className="hidden items-center gap-1 whitespace-nowrap text-[11px] font-medium text-[var(--lg-text-muted)] 2xl:inline-flex">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {editingRuleId ? "Saved" : "Draft"}
              </span>
              <button
                type="button"
                disabled={!historyState.canUndo}
                onClick={() => flowHandleRef.current?.undo()}
                aria-label="Undo"
                title="Undo (Ctrl+Z)"
                className="lg-jelly-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] disabled:opacity-35 sm:h-8 sm:w-8 xl:h-9 xl:w-9"
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={!historyState.canRedo}
                onClick={() => flowHandleRef.current?.redo()}
                aria-label="Redo"
                title="Redo (Ctrl+Shift+Z)"
                className="lg-jelly-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] disabled:opacity-35 sm:h-8 sm:w-8 xl:h-9 xl:w-9"
              >
                <Redo2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setShowFlowLeadModal(true)}
                aria-label="Lead & Email"
                title="Lead & Email"
                className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2.5 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:bg-[var(--lg-surface-2)] sm:h-9 sm:min-h-0 xl:px-3.5"
              >
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline">Lead &amp; Email</span>
                {(leadEmailConfig.collectLeadEnabled ||
                  leadEmailConfig.sendEmailEnabled) && (
                  <span
                    aria-label="Lead or Email active"
                    className="h-2 w-2 shrink-0 rounded-full bg-[#15803D]"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowFlowPreview(true)}
                className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2.5 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:bg-[var(--lg-surface-2)] sm:h-9 sm:min-h-0 xl:px-3.5"
              >
                Preview
              </button>
            </>
          )}
          {editingRuleId && (
            <button
              type="button"
              onClick={handleToggleActive}
              className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2.5 text-xs font-semibold transition hover:opacity-85 sm:h-9 sm:min-h-0 xl:px-3.5"
              style={
                isActive
                  ? { color: "var(--lg-negative-text)" }
                  : { color: "var(--lg-positive-text)" }
              }
            >
              {isActive ? "Stop" : "Start"}
            </button>
          )}
          <button
            type="button"
            disabled={savingRule}
            onClick={() => handleSaveRule()}
            className="lg-prominent inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold disabled:opacity-60 sm:h-9 sm:min-h-0 xl:px-4"
          >
            {savingRule && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            {editingRuleId ? "Update" : "Set Live"}
          </button>
        </div>
      </header>

      {errorBanner && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] px-4 py-2.5 text-xs text-[var(--lg-negative-text)]"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {errorBanner}
            {!selectedAccountId && (
              <Link
                href="/dashboard/setup"
                className="font-semibold underline"
              >
                Open Settings
              </Link>
            )}
          </span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Hydrating guard prevents Quick -> Flow flash on edit load */}
      {loading || (Boolean(editingRuleId) && !stepsHydrated && !stepsLoadFailed) ? (
        <div className="flex min-h-[360px] flex-1 flex-col items-center justify-center gap-3 text-[var(--lg-text-muted)]">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          <p className="text-xs font-medium">Loading automation...</p>
        </div>
      ) : builderMode === "flow" ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <FlowCanvasView
          key={`flow-${editingRuleId || "new"}-${flowRebuildKey}`}
          ruleId={editingRuleId || undefined}
          accountUsername={selectedAccount?.username}
          accountPlatform={selectedAccount?.platform}
          triggerType={triggerType}
          setTriggerType={setTriggerType}
          mediaId={mediaId}
          setMediaId={setMediaId}
          media={media}
          mediaThumbnail={selectedMedia?.thumbnail_url}
          matchMode={matchMode}
          setMatchMode={setMatchMode}
          keywords={keywords}
          setKeywords={setKeywords}
          publicReplyEnabled={publicReplyEnabled}
          setPublicReplyEnabled={setPublicReplyEnabled}
          replyLines={replyLines}
          setReplyLines={setReplyLines}
          dmMessage={dmMessage}
          setDmMessage={setDmMessage}
          buttonTitle={buttonTitle}
          setButtonTitle={setButtonTitle}
          buttonUrl={buttonUrl}
          setButtonUrl={setButtonUrl}
          button2Title={button2Title}
          setButton2Title={setButton2Title}
          button2Url={button2Url}
          setButton2Url={setButton2Url}
          messageFormat={messageFormat}
          setMessageFormat={setMessageFormat}
          carouselCards={carouselCards}
          setCarouselCards={setCarouselCards}
          requireFollow={requireFollow}
          setRequireFollow={setRequireFollow}
          followPromptMessage={followPromptMessage}
          setFollowPromptMessage={setFollowPromptMessage}
          followButtonLabel={followButtonLabel}
          setFollowButtonLabel={setFollowButtonLabel}
          notFollowingMessage={notFollowingMessage}
          setNotFollowingMessage={setNotFollowingMessage}
          followUpEnabled={followUpEnabled}
          setFollowUpEnabled={setFollowUpEnabled}
          followUpDelayHours={followUpDelayHours}
          setFollowUpDelayHours={setFollowUpDelayHours}
          followUpMessage={followUpMessage}
          setFollowUpMessage={setFollowUpMessage}
          sends={sends}
          clicks={clicks}
          ctrPercent={ctrPercent}
          handleRef={flowHandleRef}
          onHistoryChange={setHistoryState}
          aiStep={aiStep}
          setAiStep={setAiStep}
          leadEmailConfig={leadEmailConfig}
          setLeadEmailConfig={setLeadEmailConfig}
          onOpenLeadEmailDrawer={() => setShowFlowLeadModal(true)}
          initialGraphJson={advancedSettings.flowGraphJson}
          onGraphJsonChange={handleGraphJsonChange}
          />
        </div>
      ) : (
        /* 2-COLUMN QUICK AUTOMATION (ManyChat easy-builder) */
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
          {/* LEFT SCROLLING CONVERSATIONAL COLUMN */}
          <form
            onSubmit={handleSaveRule}
            className="w-full shrink-0 space-y-5 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-4 sm:p-5 lg:h-full lg:min-h-0 lg:w-[clamp(340px,31vw,436px)] lg:overflow-y-auto lg:overscroll-contain lg:border-b-0 lg:border-r"
          >
            {accounts.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                    Channel Account
                  </span>
                  {selectedAccount && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        isFacebook
                          ? "bg-[#EFF6FF] text-[#1D4ED8]"
                          : "bg-[#FCE7F3] text-[#9D174D]"
                      }`}
                    >
                      {isFacebook ? "FB" : "IG"}
                    </span>
                  )}
                </div>
                <JellySelect
                  ariaLabel="Select channel account"
                  value={selectedAccountId}
                  onChange={(nextId) => {
                    setSelectedAccountId(nextId);
                    setMediaId("ALL");
                    const nextAcc = accounts.find((a) => a.id === nextId);
                    if (nextAcc?.platform === "FACEBOOK") {
                      setRequireFollow(false);
                    }
                  }}
                  triggerClassName="bg-[var(--lg-surface)] text-xs"
                  options={accounts.map((acc) => ({
                    value: acc.id,
                    label: `[${acc.platform === "FACEBOOK" ? "FB" : "IG"}] @${acc.username}`,
                  }))}
                />
              </div>
            )}

            {/* Step 1: When someone... */}
            <section className="space-y-3">
              <h2 className="text-base font-bold tracking-tight">
                {triggerType === "STORY_REPLY"
                  ? "When someone replies to"
                  : triggerType === "DM"
                    ? "When someone sends"
                    : "When someone comments on"}
              </h2>

              <JellyTabs<"POST" | "STORY" | "LIVE" | "DM">
                ariaLabel="Trigger type"
                value={
                  triggerType === "STORY_REPLY"
                    ? "STORY"
                    : triggerType === "DM"
                      ? "DM"
                      : quickChannel === "LIVE" ||
                          (selectedMedia && getMediaKind(selectedMedia) === "LIVE")
                        ? "LIVE"
                        : "POST"
                }
                onChange={(ch) => {
                  setQuickChannel(ch);
                  if (ch === "STORY") {
                    setTriggerType("STORY_REPLY");
                    setMediaId("ALL");
                    setPublicReplyEnabled(false);
                  } else if (ch === "DM") {
                    setTriggerType("DM");
                    setMediaId("ALL");
                    setPublicReplyEnabled(false);
                  } else if (ch === "LIVE") {
                    setTriggerType("COMMENT");
                    const firstLive = media.find(
                      (m) => getMediaKind(m) === "LIVE"
                    );
                    setMediaId(firstLive ? firstLive.id : "ALL");
                  } else {
                    setTriggerType("COMMENT");
                    setMediaId("ALL");
                  }
                }}
                fullWidth
                size="sm"
                variant="light"
                items={[
                  {
                    value: "POST",
                    label: (
                      <>
                        <Film className="h-3.5 w-3.5" aria-hidden="true" />
                        Post
                      </>
                    ),
                  },
                  {
                    value: "STORY",
                    label: (
                      <>
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Story
                      </>
                    ),
                  },
                  {
                    value: "LIVE",
                    label: (
                      <>
                        <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                        Live
                      </>
                    ),
                  },
                  {
                    value: "DM",
                    label: (
                      <>
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        DM
                      </>
                    ),
                  },
                ]}
              />

              {triggerType !== "DM" && (
                <div className="space-y-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                  <JellyTabs<"ALL" | "NEXT_POST" | "SPECIFIC">
                    ariaLabel="Target media scope"
                    value={
                      mediaId === "ALL"
                        ? "ALL"
                        : mediaId === "NEXT_POST"
                          ? "NEXT_POST"
                          : "SPECIFIC"
                    }
                    onChange={(v) => {
                      if (v === "ALL") {
                        setMediaId("ALL");
                      } else if (v === "NEXT_POST") {
                        setMediaId("NEXT_POST");
                      } else if (
                        (mediaId === "ALL" || mediaId === "NEXT_POST") &&
                        pickablePosts[0]
                      ) {
                        setMediaId(pickablePosts[0].id);
                      }
                    }}
                    fullWidth
                    size="sm"
                    variant="light"
                    items={[
                      {
                        value: "ALL",
                        label: (
                          <>
                            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                            {triggerType === "STORY_REPLY"
                              ? "Any story"
                              : quickChannel === "LIVE"
                                ? "Any IG Live"
                                : "Any post"}
                          </>
                        ),
                      },
                      ...(triggerType === "COMMENT"
                        ? [
                            {
                              value: "NEXT_POST" as const,
                              label: (
                                <>
                                  <Zap
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Next post
                                </>
                              ),
                            },
                          ]
                        : []),
                      {
                        value: "SPECIFIC",
                        label: (
                          <>
                            <ImageIcon
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Specific{" "}
                            {triggerType === "STORY_REPLY"
                              ? "story"
                              : quickChannel === "LIVE"
                                ? "Live"
                                : "post"}
                          </>
                        ),
                      },
                    ]}
                  />
                  {mediaId === "NEXT_POST" && (
                    <p className="rounded-lg bg-[#eff6ff] px-2.5 py-1.5 text-[11px] font-medium text-[#1d4ed8]">
                      Auto-arms on the next Reel or Post you publish — binds to
                      its first comment automatically.
                    </p>
                  )}

                  {/* Inline compact thumbnail grid (ManyChat style) */}
                  {pickablePosts.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {pickablePosts.slice(0, 6).map((item) => {
                        const selected = mediaId === item.id;
                        const thumb = item.thumbnail_url || item.media_url;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setMediaId(item.id)}
                            title={item.caption || item.id}
                            aria-pressed={selected}
                            className={`relative aspect-square overflow-hidden rounded-lg border transition ${
                              selected
                                ? "border-[#0084ff] ring-2 ring-[#0084ff]/60"
                                : "border-[var(--lg-glass-border)] opacity-80 hover:opacity-100"
                            }`}
                          >
                            {thumb ? (
                              <img
                                src={thumb}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[var(--lg-surface-2)] p-1.5 text-center">
                                <Film
                                  className="h-3.5 w-3.5 text-[var(--lg-text-muted)]"
                                  aria-hidden="true"
                                />
                                <span className="line-clamp-2 text-[9px] leading-tight text-[var(--lg-text-secondary)]">
                                  {item.caption || item.id}
                                </span>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Step 2: And this comment has */}
            <section className="space-y-3">
              <h2 className="text-base font-bold tracking-tight">
                {triggerType === "COMMENT"
                  ? "And this comment has"
                  : "And the message has"}
              </h2>

              <div className="space-y-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-1">
                    <JellySelect
                      ariaLabel="Keyword match mode"
                      value={matchMode}
                      onChange={(v) => setMatchMode(v as MatchMode)}
                      triggerClassName="bg-[var(--lg-surface)] text-xs"
                      options={[
                        { value: "CONTAINS", label: "Contains" },
                        { value: "FUZZY", label: "Fuzzy" },
                        { value: "EXACT", label: "Exact" },
                        { value: "ANY", label: "Any word" },
                      ]}
                    />
                  </div>
                  <input
                    aria-label="Trigger keywords"
                    disabled={matchMode === "ANY"}
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="Enter a word or multiple"
                    className="col-span-2 h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-base text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] disabled:opacity-50 sm:text-xs"
                  />
                </div>
              </div>

              {/* 3 individual public reply inputs (exact ManyChat Easy Builder UX) */}
              {triggerType === "COMMENT" && (
                <div className="space-y-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                  <JellySwitch
                    size="sm"
                    labelPosition="left"
                    checked={publicReplyEnabled}
                    onChange={setPublicReplyEnabled}
                    label="reply to their comments under the post"
                  />
                  {publicReplyEnabled && (
                    <div className="space-y-2">
                      {[0, 1, 2].map((idx) => (
                        <input
                          key={idx}
                          aria-label={`Public comment reply ${idx + 1}`}
                          value={replyLines[idx]}
                          onChange={(e) =>
                            setReplyLines((prev) => {
                              const next: [string, string, string] = [...prev];
                              next[idx] = e.target.value;
                              return next;
                            })
                          }
                          placeholder={`Reply variation ${idx + 1}`}
                          className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)]"
                        />
                      ))}
                      <button
                        type="button"
                        disabled={generatingReplies}
                        onClick={async () => {
                          setGeneratingReplies(true);
                          try {
                            const smartDefaults: [string, string, string] = [
                              "Just sent it straight to your DMs!",
                              "Check your message requests — link is waiting for you!",
                              "Sent! Let me know once you open it 🙌",
                            ];
                            if (selectedAccount?.id) {
                              const res = await fetch("/api/ai-agent/test", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  accountId: selectedAccount.id,
                                  mode: "DRAFT",
                                  prompt: `Write 3 short distinct Instagram comment replies (under 60 chars each, separated by newlines, no numbering) saying you just DM'd the link for "${name || "the resource"}".`,
                                }),
                              });
                              if (res.ok) {
                                const data = await res.json().catch(() => ({}));
                                const lines = String(data?.reply || "")
                                  .split(/\r?\n/)
                                  .map((l) => l.replace(/^[-*\d.)\s]+/, "").trim())
                                  .filter(Boolean);
                                if (lines.length >= 3) {
                                  setReplyLines([lines[0], lines[1], lines[2]]);
                                  showToast("Generated 3 reply variants.");
                                  return;
                                }
                              }
                            }
                            setReplyLines(smartDefaults);
                            showToast("Filled 3 natural reply variants.");
                          } finally {
                            setGeneratingReplies(false);
                          }
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-[11px] font-semibold text-[#1D4ED8] hover:border-[#1D4ED8] disabled:opacity-50"
                      >
                        {generatingReplies ? (
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                        )}
                        Generate Reply Variants
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Step 3: They will get (Follow Gate / opening DM) */}
            <section className="space-y-3">
              <h2 className="text-base font-bold tracking-tight">
                They will get
              </h2>

              <div className="space-y-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                <JellySwitch
                  size="sm"
                  labelPosition="left"
                  checked={isFacebook ? false : requireFollow}
                  disabled={isFacebook}
                  onChange={setRequireFollow}
                  label={
                    <span className="inline-flex items-center gap-1.5">
                      <UserPlus
                        className="h-3.5 w-3.5 text-[var(--lg-accent-text)]"
                        aria-hidden="true"
                      />
                      an opening DM / Follow Gate
                    </span>
                  }
                />

                {isFacebook ? (
                  <p className="text-[11px] text-[var(--lg-text-muted)]">
                    Follow-Gate is only supported on Instagram
                  </p>
                ) : requireFollow ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      aria-label="Opening Follow Gate DM"
                      rows={3}
                      maxLength={640}
                      value={followPromptMessage}
                      onChange={(e) => setFollowPromptMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs leading-relaxed"
                    />
                    <input
                      aria-label="Follow Gate confirm button"
                      maxLength={20}
                      value={followButtonLabel}
                      onChange={(e) => setFollowButtonLabel(e.target.value)}
                      placeholder="Add a button label e.g Yes, I followed!"
                      className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                    />
                    <textarea
                      aria-label="Reminder if not following"
                      rows={2}
                      maxLength={640}
                      value={notFollowingMessage}
                      onChange={(e) => setNotFollowingMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs"
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-[var(--lg-text-muted)]">
                    Off — the DM with your link sends immediately. Turn on to
                    require following first.
                  </p>
                )}
              </div>
            </section>

            {/* Step 4: And then, they will get */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold tracking-tight">
                  And then, they will get
                </h2>
                <JellyTabs<"TEXT" | "CAROUSEL">
                  ariaLabel="DM message format"
                  value={messageFormat}
                  onChange={setMessageFormat}
                  size="sm"
                  variant="cobalt"
                  items={[
                    { value: "TEXT", label: "Link DM" },
                    {
                      value: "CAROUSEL",
                      label: (
                        <>
                          <Layers className="h-3 w-3" aria-hidden="true" />
                          Carousel
                        </>
                      ),
                    },
                  ]}
                />
              </div>

              <div className="space-y-3 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                {messageFormat === "TEXT" ? (
                  <>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[var(--lg-text-secondary)]">
                          a DM with a link
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono text-[10px] tabular-nums ${
                              dmCharsLeft < 40
                                ? "text-[var(--lg-negative-text)]"
                                : "text-[var(--lg-text-muted)]"
                            }`}
                          >
                            {dmCharsLeft}
                          </span>
                          <button
                            type="button"
                            onClick={insertUsername}
                            className="rounded border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--lg-text-primary)] hover:opacity-80"
                          >
                            +{"{username}"}
                          </button>
                        </div>
                      </div>
                      <textarea
                        ref={dmInputRef}
                        aria-label="Main DM message"
                        required
                        rows={3}
                        maxLength={dmCharLimit}
                        value={dmMessage}
                        onChange={(e) => setDmMessage(e.target.value)}
                        className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-base leading-relaxed sm:text-xs"
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        aria-label="Button 1 label"
                        maxLength={20}
                        value={buttonTitle}
                        onChange={(e) => setButtonTitle(e.target.value)}
                        placeholder="Button label"
                        className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <input
                        aria-label="Button 1 URL"
                        type="url"
                        value={buttonUrl}
                        onChange={(e) => setButtonUrl(e.target.value)}
                        placeholder="https://cylrc.com/link"
                        className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <input
                        aria-label="Button 2 label (optional)"
                        maxLength={20}
                        value={button2Title}
                        onChange={(e) => setButton2Title(e.target.value)}
                        placeholder="Button 2 (optional)"
                        className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <input
                        aria-label="Button 2 URL (optional)"
                        type="url"
                        value={button2Url}
                        onChange={(e) => setButton2Url(e.target.value)}
                        placeholder="https://cylrc.com/bonus"
                        className="h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    {triggerType === "COMMENT" && (
                      <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] leading-snug text-amber-200">
                        Meta only sends Carousels inside the 24h DM window. On a
                        direct comment reply, your fallback text + link sends
                        automatically (or switch trigger to DM / add Follow Gate
                        for live swipeable cards).
                      </p>
                    )}
                    {carouselCards.map((card, idx) => (
                      <div
                        key={idx}
                        className="space-y-2 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-2.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--lg-text-muted)]">
                          <span>CARD {idx + 1}</span>
                          {carouselCards.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setCarouselCards((p) =>
                                  p.filter((_, i) => i !== idx)
                                )
                              }
                              className="text-[var(--lg-negative-text)] hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <input
                          value={card.title}
                          maxLength={80}
                          onChange={(e) =>
                            updateCard(idx, "title", e.target.value)
                          }
                          placeholder="Card title"
                          className="h-8 w-full rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                        />
                        <input
                          value={card.subtitle}
                          maxLength={80}
                          onChange={(e) =>
                            updateCard(idx, "subtitle", e.target.value)
                          }
                          placeholder="Subtitle"
                          className="h-8 w-full rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                        />
                        <input
                          type="url"
                          value={card.imageUrl}
                          onChange={(e) =>
                            updateCard(idx, "imageUrl", e.target.value)
                          }
                          placeholder="Image URL (optional)"
                          className="h-8 w-full rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={card.buttonTitle}
                            maxLength={20}
                            onChange={(e) =>
                              updateCard(idx, "buttonTitle", e.target.value)
                            }
                            placeholder="Button"
                            className="h-8 rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                          />
                          <input
                            type="url"
                            value={card.buttonUrl}
                            onChange={(e) =>
                              updateCard(idx, "buttonUrl", e.target.value)
                            }
                            placeholder="https://..."
                            className="h-8 rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                    {carouselCards.length < 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCarouselCards((p) => [...p, { ...EMPTY_CARD }])
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add card ({carouselCards.length}/3)
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Optional 23h Follow-Up Nudge */}
              <div className="space-y-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                <JellySwitch
                  size="sm"
                  labelPosition="left"
                  checked={followUpEnabled}
                  onChange={setFollowUpEnabled}
                  label={
                    <span className="inline-flex items-center gap-1.5">
                      <Clock
                        className="h-3.5 w-3.5 text-[var(--lg-accent-text)]"
                        aria-hidden="true"
                      />
                      Follow-up nudge (within 24h)
                    </span>
                  }
                />
                {followUpEnabled && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-2 text-xs text-[var(--lg-text-muted)]">
                      <span>Send after</span>
                      <input
                        type="number"
                        min={1}
                        max={23}
                        value={followUpDelayHours}
                        onChange={(e) =>
                          setFollowUpDelayHours(
                            Math.min(23, Math.max(1, Number(e.target.value) || 1))
                          )
                        }
                        className="h-7 w-14 rounded-md border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-center font-mono text-xs text-[var(--lg-text-primary)]"
                      />
                      <span>hour(s)</span>
                    </div>
                    <textarea
                      rows={2}
                      maxLength={640}
                      value={followUpMessage}
                      onChange={(e) => setFollowUpMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Lead Capture & Automated Email */}
              <LeadEmailBuilderCard
                value={leadEmailConfig}
                onChange={setLeadEmailConfig}
                accountId={selectedAccount?.id}
                accountUsername={selectedAccount?.username}
              />

              {/* Power Controls: Exclude Keywords, Auto-Tags, Schedule, Viral Pacing & Media */}
              <details className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-3">
                <summary className="cursor-pointer select-none text-xs font-semibold text-[var(--lg-text-primary)]">
                  Power Controls (Exclude, Tags, Schedule, Pacing &amp; Media)
                </summary>
                <div className="mt-3 space-y-3 border-t border-[var(--lg-glass-border)] pt-3">
                  <div>
                    <label
                      htmlFor="qc-exclude"
                      className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]"
                    >
                      Exclude keywords (negative match)
                    </label>
                    <input
                      id="qc-exclude"
                      value={advancedSettings.excludeKeywords}
                      onChange={(e) =>
                        setAdvancedSettings((p) => ({
                          ...p,
                          excludeKeywords: e.target.value,
                        }))
                      }
                      placeholder="scam, bot, refund, stop"
                      className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="qc-autotag"
                      className="block text-[11px] font-semibold text-[var(--lg-text-muted)]"
                    >
                      Auto-tag matching contacts
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {advancedSettings.autoTags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            setAdvancedSettings((p) => ({
                              ...p,
                              autoTags: p.autoTags.filter((t) => t !== tag),
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-[#1D4ED8]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]"
                        >
                          {tag} <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        id="qc-autotag"
                        value={autoTagDraft}
                        onChange={(e) => setAutoTagDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const t = autoTagDraft.trim();
                            if (!t) return;
                            setAdvancedSettings((p) => ({
                              ...p,
                              autoTags: Array.from(new Set([...p.autoTags, t])).slice(0, 10),
                            }));
                            setAutoTagDraft("");
                          }
                        }}
                        placeholder="e.g. reel-lead (Enter to add)"
                        className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const t = autoTagDraft.trim();
                          if (!t) return;
                          setAdvancedSettings((p) => ({
                            ...p,
                            autoTags: Array.from(new Set([...p.autoTags, t])).slice(0, 10),
                          }));
                          setAutoTagDraft("");
                        }}
                        className="h-9 shrink-0 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold hover:border-[#1D4ED8]"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="qc-start"
                        className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]"
                      >
                        Start date (optional)
                      </label>
                      <input
                        id="qc-start"
                        type="datetime-local"
                        value={advancedSettings.startsAt}
                        onChange={(e) =>
                          setAdvancedSettings((p) => ({
                            ...p,
                            startsAt: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-[11px]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="qc-end"
                        className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]"
                      >
                        End date (optional)
                      </label>
                      <input
                        id="qc-end"
                        type="datetime-local"
                        value={advancedSettings.endsAt}
                        onChange={(e) =>
                          setAdvancedSettings((p) => ({
                            ...p,
                            endsAt: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-[11px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="qc-pacing"
                      className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]"
                    >
                      Viral pacing cap (max DMs / minute, 0 = unlimited)
                    </label>
                    <input
                      id="qc-pacing"
                      type="number"
                      min={0}
                      max={500}
                      value={advancedSettings.maxDmsPerMinute}
                      onChange={(e) =>
                        setAdvancedSettings((p) => ({
                          ...p,
                          maxDmsPerMinute: Math.max(
                            0,
                            Math.min(500, Number(e.target.value) || 0)
                          ),
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 font-mono text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="qc-media-type"
                      className="block text-[11px] font-semibold text-[var(--lg-text-muted)]"
                    >
                      Optional media attachment (sent after DM)
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        id="qc-media-type"
                        value={advancedSettings.mediaAttachmentType}
                        onChange={(e) =>
                          setAdvancedSettings((p) => ({
                            ...p,
                            mediaAttachmentType: e.target
                              .value as MediaAttachmentType,
                          }))
                        }
                        className="col-span-1 h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-xs"
                      >
                        <option value="NONE">None</option>
                        <option value="AUDIO">Voice Note</option>
                        <option value="IMAGE">Image</option>
                        <option value="VIDEO">Video</option>
                      </select>
                      <input
                        type="url"
                        disabled={advancedSettings.mediaAttachmentType === "NONE"}
                        value={advancedSettings.mediaAttachmentUrl}
                        onChange={(e) =>
                          setAdvancedSettings((p) => ({
                            ...p,
                            mediaAttachmentUrl: e.target.value,
                          }))
                        }
                        placeholder="https://... (.mp3 / .jpg / .mp4)"
                        className="col-span-2 h-9 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>
              </details>

              {/* Folder organization tucked neatly */}
              <div className="pt-1">
                <label
                  htmlFor="mc-folder"
                  className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]"
                >
                  Folder (optional)
                </label>
                <input
                  id="mc-folder"
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                  placeholder="Lead Magnets, Offers..."
                  className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-3 text-xs"
                />
              </div>
            </section>
          </form>

          {/* RIGHT FULL CANVAS: Jelly Insights | Preview switcher */}
          <div className="flex min-w-0 flex-1 flex-col bg-transparent lg:h-full lg:min-h-0 lg:overflow-hidden">
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--lg-glass-border)] bg-[var(--lg-canvas)]/90 px-4 py-2.5 backdrop-blur-sm sm:px-6">
              <JellyTabs<"insights" | "preview">
                ariaLabel="Canvas view"
                value={canvasTab}
                onChange={setCanvasTab}
                size="sm"
                variant="light"
                items={[
                  { value: "insights", label: "Insights" },
                  { value: "preview", label: "Preview" },
                ]}
              />
            </div>

            {canvasTab === "insights" ? (
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
                <h2 className="text-base font-bold">Key metrics</h2>

                {sends === 0 && (
                  <div className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-5 py-4 text-center">
                    <p className="text-sm font-semibold">
                      No data to show... yet!
                    </p>
                    <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
                      Test your keyword inside the Preview tab or comment on
                      your live post to start collecting stats.
                    </p>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <InsightCard label="Sends" value={`${sends}`} />
                  <InsightCard label="Clicks" value={`${clicks}`} />
                  <InsightCard
                    label="CTR"
                    value={sends > 0 ? `${ctrPercent}%` : "0%"}
                  />
                  <InsightCard
                    label="Pending"
                    value={`${stats.pendingCount}`}
                  />
                </div>
              </div>
            ) : (
              <div className="bg-blueprint-grid flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#f5f5f5] px-3 py-4 sm:px-5 sm:py-5 lg:px-6 lg:py-4">
                <PhoneSimulator
                  username={selectedAccount?.username || "your_account"}
                  triggerType={triggerType}
                  mediaProductType={selectedMedia?.media_product_type}
                  mediaCaption={
                    selectedMedia?.caption ||
                    (triggerType === "DM"
                      ? "Incoming direct messages"
                      : triggerType === "STORY_REPLY"
                        ? "Replies to active Stories"
                        : "All Posts & Reels")
                  }
                  mediaThumbnail={selectedMedia?.thumbnail_url || undefined}
                  matchMode={matchMode}
                  keywords={keywords}
                  dmMessage={dmMessage}
                  buttonTitle={buttonTitle}
                  buttonUrl={buttonUrl}
                  button2Title={button2Title}
                  button2Url={button2Url}
                  messageFormat={messageFormat}
                  carouselCards={carouselCards}
                  requireFollow={requireFollow}
                  followPromptMessage={followPromptMessage}
                  followButtonLabel={followButtonLabel}
                  followUpEnabled={followUpEnabled}
                  followUpDelayHours={followUpDelayHours}
                  followUpMessage={followUpMessage}
                  publicReplyEnabled={publicReplyEnabled}
                  publicReplyText={publicReplyText}
                  ctrPercent={ctrPercent}
                  canSimulateLive={Boolean(selectedAccountId && rules.length > 0)}
                  onSimulateComment={handleSimulateComment}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {showFlowPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Flow Preview"
          onClick={() => setShowFlowPreview(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="lg-glass-sheet relative flex h-[min(94svh,680px)] max-h-[94svh] w-full max-w-[380px] flex-col items-center gap-3 overflow-hidden rounded-3xl px-4 pb-5 pt-3.5 text-[var(--lg-text-primary)] sm:px-6"
          >
            <div className="flex w-full shrink-0 items-center justify-between gap-4">
              <span className="font-display text-sm font-semibold text-[var(--lg-text-primary)]">
                Flow Preview
              </span>
              <button
                type="button"
                onClick={() => setShowFlowPreview(false)}
                aria-label="Close preview"
                className="lg-jelly-btn flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-accent)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex min-h-0 w-full flex-1 items-center justify-center">
              <PhoneSimulator
                username={selectedAccount?.username || "your_account"}
                triggerType={triggerType}
                mediaProductType={selectedMedia?.media_product_type}
                mediaCaption={
                  selectedMedia?.caption ||
                  (triggerType === "DM"
                    ? "Incoming direct messages"
                    : triggerType === "STORY_REPLY"
                      ? "Replies to active Stories"
                      : "All Posts & Reels")
                }
                mediaThumbnail={selectedMedia?.thumbnail_url || undefined}
                matchMode={matchMode}
                keywords={keywords}
                dmMessage={dmMessage}
                buttonTitle={buttonTitle}
                buttonUrl={buttonUrl}
                button2Title={button2Title}
                button2Url={button2Url}
                messageFormat={messageFormat}
                carouselCards={carouselCards}
                requireFollow={requireFollow}
                followPromptMessage={followPromptMessage}
                followButtonLabel={followButtonLabel}
                followUpEnabled={followUpEnabled}
                followUpDelayHours={followUpDelayHours}
                followUpMessage={followUpMessage}
                publicReplyEnabled={publicReplyEnabled}
                publicReplyText={publicReplyText}
                ctrPercent={ctrPercent}
                canSimulateLive={Boolean(selectedAccountId && rules.length > 0)}
                onSimulateComment={handleSimulateComment}
              />
            </div>
          </div>
        </div>
      )}

      {showFlowLeadModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Lead Capture and Email Builder"
          onClick={() => setShowFlowLeadModal(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full max-h-[100dvh] w-full max-w-xl flex-col border-l border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)] shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2">
                <Mail
                  className="h-4 w-4 shrink-0 text-[var(--lg-accent-text)]"
                  aria-hidden="true"
                />
                <span className="truncate font-display text-sm font-semibold">
                  Lead Capture &amp; Email
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowFlowLeadModal(false)}
                aria-label="Close Lead and Email settings"
                className="lg-jelly-btn flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-accent)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
              <LeadEmailBuilderCard
                value={leadEmailConfig}
                onChange={setLeadEmailConfig}
                accountId={selectedAccount?.id}
                accountUsername={selectedAccount?.username}
              />
            </div>
            <div className="flex shrink-0 items-center justify-end border-t border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => setShowFlowLeadModal(false)}
                className="lg-prominent inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-5 text-xs font-semibold sm:min-h-[40px]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mode Switch Confirmation Modal */}
      {pendingModeSwitch && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm builder mode change"
          onClick={() => setPendingModeSwitch(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5 text-[var(--lg-text-primary)] shadow-2xl"
          >
            {pendingModeSwitch === "flow" ? (
              <>
                <h2 className="font-display text-lg font-bold">
                  Convert to Flow Builder?
                </h2>
                <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                  All of your current trigger, keywords, Follow Gate, DM
                  message, Lead &amp; Email, and Power Controls will carry over
                  into visual nodes. Once saved, this automation will open in
                  Flow Builder.
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPendingModeSwitch(null)}
                    className="min-h-[40px] shrink-0 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] px-4 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmSwitchToFlow}
                    className="lg-prominent min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-5 text-xs font-semibold"
                  >
                    Convert to Flow Builder
                  </button>
                </div>
              </>
            ) : hasFlowOnlyNodes || messageFormat === "CAROUSEL" ? (
              <>
                <h2 className="font-display text-lg font-bold">
                  Flow Builder Required
                </h2>
                <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                  This automation uses Flow Builder-only features (such as A/B
                  Split Testing, Action nodes, AI Agent, Voice Note / Media,
                  Carousel, or multi-message branching). It stays in Flow
                  Builder so none of your custom logic is lost.
                </p>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setPendingModeSwitch(null)}
                    className="lg-prominent min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-5 text-xs font-semibold"
                  >
                    Got it
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="font-display text-lg font-bold">
                  Switch back to Quick Automation?
                </h2>
                <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                  Your trigger, keywords, DM message, CTA buttons, Follow Gate,
                  and Lead &amp; Email settings will stay intact. Custom canvas
                  node positions will be reset.
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPendingModeSwitch(null)}
                    className="min-h-[40px] shrink-0 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] px-4 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmSwitchToQuick}
                    className="lg-prominent min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-5 text-xs font-semibold"
                  >
                    Switch to Quick
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--lg-text-primary)] px-4 py-2 text-xs font-semibold text-[var(--lg-surface)] shadow-lg md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function InsightCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="lg-squircle-inner lg-surface-card p-5">
      <p className="text-xs font-medium text-[var(--lg-text-muted)]">{label}</p>
      <p className="mt-4 font-mono text-2xl font-bold tabular-nums text-[var(--lg-text-primary)]">
        {value}
      </p>
    </div>
  );
}
