"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import { invalidateCachedJson } from "@/lib/clientCache";
import type {
  AiAgentConfigItem,
  AiProvider,
  AiTriggerMode,
  IgAccount,
} from "./types";

const PROVIDER_META: Record<
  AiProvider,
  {
    label: string;
    defaultModel: string;
    models: string[];
    placeholder: string;
    defaultBaseUrl?: string;
  }
> = {
  OPENAI: {
    label: "OpenAI",
    defaultModel: "gpt-4o-mini",
    models: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1-nano", "gpt-4o"],
    placeholder: "sk-proj-...",
  },
  GEMINI: {
    label: "Google Gemini",
    defaultModel: "gemini-2.5-flash",
    models: ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.5-pro"],
    placeholder: "AIzaSy...",
  },
  ANTHROPIC: {
    label: "Anthropic Claude",
    defaultModel: "claude-3-5-haiku-latest",
    models: [
      "claude-3-5-haiku-latest",
      "claude-sonnet-4-20250514",
      "claude-3-7-sonnet-latest",
    ],
    placeholder: "sk-ant-...",
  },
  GROQ: {
    label: "Groq (Ultra-Fast)",
    defaultModel: "llama-3.3-70b-versatile",
    models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
    placeholder: "gsk_...",
  },
  OPENROUTER: {
    label: "OpenRouter / Custom HTTPS",
    defaultModel: "openai/gpt-4o-mini",
    models: [
      "openai/gpt-4o-mini",
      "google/gemini-2.5-flash",
      "anthropic/claude-3.5-haiku",
    ],
    placeholder: "sk-or-v1-...",
    defaultBaseUrl: "https://openrouter.ai/api/v1/chat/completions",
  },
};

const TRIGGER_OPTIONS: Array<{ value: AiTriggerMode; label: string }> = [
  {
    value: "FALLBACK",
    label: "Fallback — reply when no keyword rule matches",
  },
  {
    value: "ALL_DMS",
    label: "All Direct DMs — let AI handle general DM conversations",
  },
  {
    value: "FLOW_ONLY",
    label: "Flow Builder & Inbox Assist only (no automatic fallback)",
  },
];

const SAMPLE_QUESTIONS = [
  "What's included in your Creator Kit?",
  "Do you offer agency pricing or bundles?",
  "Can I speak to a human about a custom order?",
];

export default function AiAgentSettingsPanel({
  accounts,
}: {
  accounts: IgAccount[];
}) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    () => accounts[0]?.id || ""
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [provider, setProvider] = useState<AiProvider>("OPENAI");
  const [model, setModel] = useState("gpt-4o-mini");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [apiKeyHint, setApiKeyHint] = useState<string | null>(null);
  const [customBaseUrl, setCustomBaseUrl] = useState("");

  const [agentName, setAgentName] = useState("Studio Assistant");
  const [systemPrompt, setSystemPrompt] = useState(
    "You are a warm, concise Instagram DM assistant for our studio. Answer questions clearly in 1-3 short sentences, share approved links when relevant, and invite interested leads to leave their email."
  );
  const [knowledgeBase, setKnowledgeBase] = useState("");
  const [temperature, setTemperature] = useState(0.4);
  const [maxReplyChars, setMaxReplyChars] = useState(600);
  const [triggerMode, setTriggerMode] = useState<AiTriggerMode>("FALLBACK");
  const [maxTurnsPerContact, setMaxTurnsPerContact] = useState(8);
  const [dailyRequestCap, setDailyRequestCap] = useState(250);
  const [handoffKeywords, setHandoffKeywords] = useState(
    "human, agent, support, refund, manager"
  );

  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Sandbox state
  const [sandboxPrompt, setSandboxPrompt] = useState(SAMPLE_QUESTIONS[0]);
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [sandboxResult, setSandboxResult] = useState<{
    reply: string;
    handoff: boolean;
    latencyMs: number;
    demoSimulated?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!selectedAccountId && accounts[0]?.id) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedAccountId]);

  const applyConfig = useCallback((cfg: AiAgentConfigItem) => {
    setEnabled(cfg.enabled);
    setProvider(cfg.provider);
    setModel(cfg.model);
    setHasApiKey(cfg.hasApiKey);
    setApiKeyHint(cfg.apiKeyHint);
    setApiKeyInput("");
    setCustomBaseUrl(cfg.customBaseUrl || "");
    setAgentName(cfg.agentName);
    setSystemPrompt(cfg.systemPrompt);
    setKnowledgeBase(cfg.knowledgeBase);
    setTemperature(cfg.temperature);
    setMaxReplyChars(cfg.maxReplyChars);
    setTriggerMode(cfg.triggerMode);
    setMaxTurnsPerContact(cfg.maxTurnsPerContact);
    setDailyRequestCap(cfg.dailyRequestCap);
    setHandoffKeywords(cfg.handoffKeywords);
  }, []);

  const loadConfig = useCallback(
    async (accId: string) => {
      if (!accId) return;
      setLoading(true);
      setBanner(null);
      try {
        const res = await fetch(
          `/api/ai-agent?accountId=${encodeURIComponent(accId)}`,
          { cache: "no-store" }
        );
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.config) {
          applyConfig(data.config as AiAgentConfigItem);
        }
      } catch {
        // ignore transient load failure
      } finally {
        setLoading(false);
      }
    },
    [applyConfig]
  );

  useEffect(() => {
    if (selectedAccountId) {
      loadConfig(selectedAccountId).catch(() => undefined);
    }
  }, [selectedAccountId, loadConfig]);

  const handleProviderChange = (nextRaw: string) => {
    const next = nextRaw as AiProvider;
    setProvider(next);
    const preset = PROVIDER_META[next];
    if (preset) {
      setModel(preset.defaultModel);
      if (next === "OPENROUTER" && !customBaseUrl.trim()) {
        setCustomBaseUrl(preset.defaultBaseUrl || "");
      }
    }
  };

  const handleSave = async () => {
    if (!selectedAccountId) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/ai-agent", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          enabled,
          provider,
          model,
          ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
          customBaseUrl: provider === "OPENROUTER" ? customBaseUrl.trim() : "",
          agentName,
          systemPrompt,
          knowledgeBase,
          temperature,
          maxReplyChars,
          triggerMode,
          maxTurnsPerContact,
          dailyRequestCap,
          handoffKeywords,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errText =
          typeof data?.error === "string"
            ? data.error
            : "Please check your AI Agent settings and try again.";
        setBanner({ type: "err", text: errText });
        return;
      }
      if (data?.config) {
        applyConfig(data.config as AiAgentConfigItem);
      }
      invalidateCachedJson("/api/ai-agent");
      setBanner({
        type: "ok",
        text: "BYOK AI Agent configuration encrypted and saved.",
      });
    } catch {
      setBanner({ type: "err", text: "Network error while saving AI Agent." });
    } finally {
      setSaving(false);
    }
  };

  const handleTestKey = async () => {
    if (!selectedAccountId) return;
    setTestingKey(true);
    setBanner(null);
    try {
      const res = await fetch("/api/ai-agent/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          mode: "PING",
          provider,
          model,
          ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
          customBaseUrl: provider === "OPENROUTER" ? customBaseUrl.trim() : "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({
          type: "err",
          text: data?.error || "Provider rejected the API key or model.",
        });
        return;
      }
      setBanner({
        type: "ok",
        text: `Key verified on ${PROVIDER_META[provider].label} (${model}) in ${data.latencyMs}ms! Click Save AI Agent to persist.`,
      });
    } catch {
      setBanner({ type: "err", text: "Connection check timed out." });
    } finally {
      setTestingKey(false);
    }
  };

  const handleRemoveKey = async () => {
    if (!selectedAccountId) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/ai-agent?accountId=${encodeURIComponent(selectedAccountId)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.config) {
        applyConfig(data.config as AiAgentConfigItem);
        setBanner({
          type: "ok",
          text: "API key removed and live AI replies paused.",
        });
      }
    } catch {
      setBanner({ type: "err", text: "Could not remove stored API key." });
    } finally {
      setSaving(false);
    }
  };

  const handleRunSandbox = async () => {
    if (!selectedAccountId || !sandboxPrompt.trim()) return;
    setSandboxBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/ai-agent/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          mode: "SANDBOX",
          prompt: sandboxPrompt.trim(),
          provider,
          model,
          ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
          customBaseUrl: provider === "OPENROUTER" ? customBaseUrl.trim() : "",
          agentName,
          systemPrompt,
          knowledgeBase,
          temperature,
          maxReplyChars,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({
          type: "err",
          text: data?.error || "Sandbox test failed.",
        });
        return;
      }
      setSandboxResult({
        reply: data.reply || "",
        handoff: Boolean(data.handoff),
        latencyMs: Number(data.latencyMs || 0),
        demoSimulated: Boolean(data.demoSimulated),
      });
    } catch {
      setBanner({ type: "err", text: "Sandbox request failed." });
    } finally {
      setSandboxBusy(false);
    }
  };

  if (accounts.length === 0) {
    return (
      <div className="lg-squircle-inner lg-surface-card p-6 text-center">
        <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
          Connect an Instagram account first
        </p>
        <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
          Open the Instagram tab in Settings to link your Business or Creator account, then attach your AI provider key here.
        </p>
      </div>
    );
  }

  const preset = PROVIDER_META[provider];

  return (
    <div className="space-y-5">
      {/* Header Status Card */}
      <div className="lg-squircle-inner lg-surface-card overflow-hidden p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff100] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0f0f0f]">
                <Sparkles className="h-3 w-3" />
                BYOK AI Agent
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                  enabled
                    ? "bg-[#79ff72] text-[#0f0f0f]"
                    : "bg-[var(--lg-surface-2)] text-[var(--lg-text-muted)]"
                }`}
              >
                {enabled ? "LIVE" : "PAUSED"}
              </span>
              {hasApiKey && apiKeyHint && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--lg-text-secondary)]">
                  <ShieldCheck className="h-3 w-3 text-[#15803d]" />
                  Encrypted: {apiKeyHint}
                </span>
              )}
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--lg-text-primary)]">
              Bring Your Own API Key — Zero Markup
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-[var(--lg-text-muted)]">
              Plug in your own OpenAI, Gemini, Claude, Groq, or OpenRouter key. Your key is encrypted at rest and powers automatic DM answers, Flow Builder AI nodes, and 1-click Live Chat drafts.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
            <span className="text-xs font-bold text-[var(--lg-text-primary)]">
              {enabled ? "Enabled" : "Off"}
            </span>
            <JellySwitch
              checked={enabled}
              label="Enable BYOK AI Agent"
              onChange={setEnabled}
            />
          </div>
        </div>

        {accounts.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--lg-glass-border)] pt-4">
            <span className="text-xs font-bold text-[var(--lg-text-secondary)]">
              Instagram Account:
            </span>
            <div className="w-full sm:w-64">
              <JellySelect
                ariaLabel="Select Instagram account for AI Agent"
                value={selectedAccountId}
                onChange={setSelectedAccountId}
                options={accounts.map((a) => ({
                  value: a.id,
                  label: `@${a.username}`,
                }))}
              />
            </div>
          </div>
        )}
      </div>

      {banner && (
        <div
          role="status"
          className="lg-squircle-inner flex items-center gap-2.5 px-4 py-3 text-xs font-semibold"
          style={
            banner.type === "ok"
              ? {
                  backgroundColor: "var(--lg-positive-bg)",
                  color: "var(--lg-positive-text)",
                }
              : {
                  backgroundColor: "var(--lg-danger-bg)",
                  color: "var(--lg-danger-text)",
                }
          }
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{banner.text}</span>
        </div>
      )}

      {/* Provider, Model & Encrypted Key */}
      <div className="lg-squircle-inner lg-surface-card divide-y divide-[var(--lg-glass-border)] overflow-hidden">
        <div className="px-5 py-4 sm:px-6">
          <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
            1. Provider & Encrypted API Key
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:px-6 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--lg-text-primary)]">
              AI Provider
            </label>
            <JellySelect
              ariaLabel="AI Provider"
              value={provider}
              onChange={handleProviderChange}
              options={(Object.keys(PROVIDER_META) as AiProvider[]).map((p) => ({
                value: p,
                label: PROVIDER_META[p].label,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ai-model-input"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              Model ID
            </label>
            <input
              id="ai-model-input"
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={preset.defaultModel}
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {preset.models.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModel(m)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                    model === m
                      ? "bg-[#0f0f0f] text-white"
                      : "border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-secondary)] hover:border-[#0f0f0f]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {provider === "OPENROUTER" && (
          <div className="px-5 py-4 sm:px-6">
            <label
              htmlFor="ai-base-url"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              HTTPS Endpoint URL (OpenAI-Compatible)
            </label>
            <input
              id="ai-base-url"
              type="url"
              value={customBaseUrl}
              onChange={(e) => setCustomBaseUrl(e.target.value)}
              placeholder="https://openrouter.ai/api/v1/chat/completions"
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[var(--lg-text-muted)]">
              Must use https:// (loopback and private network hosts are automatically blocked).
            </p>
          </div>
        )}

        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="ai-api-key"
              className="flex items-center gap-1.5 text-xs font-bold text-[var(--lg-text-primary)]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              API Key {hasApiKey ? "(leave blank to keep saved key)" : ""}
            </label>
            {hasApiKey && (
              <button
                type="button"
                onClick={handleRemoveKey}
                disabled={saving}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Saved Key
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <input
                id="ai-api-key"
                type={showKey ? "text" : "password"}
                autoComplete="off"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  hasApiKey && apiKeyHint
                    ? `Saved (${apiKeyHint}) — paste a new key to replace`
                    : preset.placeholder
                }
                className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] pl-3.5 pr-11 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleTestKey}
              disabled={testingKey || (!apiKeyInput.trim() && !hasApiKey)}
              className="lg-jelly-btn inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-[#0f0f0f] bg-white px-4 text-xs font-bold text-[#0f0f0f] hover:bg-[#fff100] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {testingKey ? "Testing..." : "Test Connection"}
            </button>
          </div>
        </div>
      </div>

      {/* Persona, Knowledge Base & Guardrails */}
      <div className="lg-squircle-inner lg-surface-card divide-y divide-[var(--lg-glass-border)] overflow-hidden">
        <div className="px-5 py-4 sm:px-6">
          <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
            2. Brand Voice, Knowledge Base & Cost Guardrails
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:px-6 md:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="ai-agent-name"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              Assistant Name
            </label>
            <input
              id="ai-agent-name"
              type="text"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              maxLength={80}
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--lg-text-primary)]">
              When Should AI Reply Automatically?
            </label>
            <JellySelect
              ariaLabel="AI Trigger Mode"
              value={triggerMode}
              onChange={(v) => setTriggerMode(v as AiTriggerMode)}
              options={TRIGGER_OPTIONS}
            />
          </div>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="space-y-1.5">
            <label
              htmlFor="ai-system-prompt"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              System Instructions & Tone
            </label>
            <textarea
              id="ai-system-prompt"
              rows={3}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              maxLength={4000}
              className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3.5 text-xs leading-relaxed text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="ai-knowledge-base"
                className="block text-xs font-bold text-[var(--lg-text-primary)]"
              >
                Approved Knowledge Base (FAQs, Offers, Booking Links, Pricing)
              </label>
              <span className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                {knowledgeBase.length}/15000
              </span>
            </div>
            <textarea
              id="ai-knowledge-base"
              rows={4}
              value={knowledgeBase}
              onChange={(e) => setKnowledgeBase(e.target.value)}
              maxLength={15000}
              placeholder="- Free Creator Kit: https://yourdomain.com/kit&#10;- 1:1 Strategy Call ($149): https://yourdomain.com/book&#10;- Refund questions: escalate to human support"
              className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3.5 text-xs leading-relaxed text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
            />
            <p className="text-[11px] text-[var(--lg-text-muted)]">
              Guardrail: the AI is strictly instructed never to invent URLs, discount codes, or prices outside this box.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label
              htmlFor="ai-daily-cap"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              Daily API Call Cap
            </label>
            <input
              id="ai-daily-cap"
              type="number"
              min={5}
              max={10000}
              value={dailyRequestCap}
              onChange={(e) =>
                setDailyRequestCap(
                  Math.max(5, Math.min(10000, Number(e.target.value) || 250))
                )
              }
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ai-turns-cap"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              Max Replies / Follower (24h)
            </label>
            <input
              id="ai-turns-cap"
              type="number"
              min={1}
              max={50}
              value={maxTurnsPerContact}
              onChange={(e) =>
                setMaxTurnsPerContact(
                  Math.max(1, Math.min(50, Number(e.target.value) || 8))
                )
              }
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ai-max-chars"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              Max DM Length (chars)
            </label>
            <input
              id="ai-max-chars"
              type="number"
              min={120}
              max={950}
              value={maxReplyChars}
              onChange={(e) =>
                setMaxReplyChars(
                  Math.max(120, Math.min(950, Number(e.target.value) || 600))
                )
              }
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ai-temp"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              Creativity ({temperature.toFixed(1)})
            </label>
            <input
              id="ai-temp"
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="mt-3 h-2 w-full accent-[#0f0f0f]"
            />
          </div>
        </div>

        <div className="space-y-2 px-5 py-5 sm:px-6">
          <label
            htmlFor="ai-handoff-keywords"
            className="block text-xs font-bold text-[var(--lg-text-primary)]"
          >
            Human Handoff Keywords (auto-pauses bot & flags Live Chat Unread)
          </label>
          <input
            id="ai-handoff-keywords"
            type="text"
            value={handoffKeywords}
            onChange={(e) => setHandoffKeywords(e.target.value)}
            placeholder="human, agent, support, refund, manager"
            className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--lg-surface-2)] px-5 py-4 sm:px-6">
          <p className="text-xs text-[var(--lg-text-muted)]">
            {loading
              ? "Loading saved AI settings..."
              : "STOP / UNSUBSCRIBE opt-outs and Live Chat human takeovers are enforced automatically."}
          </p>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="lg-jelly-btn inline-flex h-11 items-center justify-center rounded-full bg-[#0f0f0f] px-6 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#fa0cf7] hover:text-[#0f0f0f] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save AI Agent"}
          </button>
        </div>
      </div>

      {/* Live AI Sandbox Tester */}
      <div className="lg-squircle-inner lg-surface-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
              3. Live DM Sandbox Preview
            </h3>
            <p className="text-xs text-[var(--lg-text-muted)]">
              Test how {agentName || "your AI Agent"} answers follower questions before turning it live.
            </p>
          </div>
          {sandboxResult && (
            <span className="rounded-full bg-[var(--lg-surface-2)] px-2.5 py-1 font-mono text-[10px] font-bold text-[var(--lg-text-secondary)]">
              {sandboxResult.latencyMs}ms
              {sandboxResult.demoSimulated ? " · Demo Preview" : ""}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setSandboxPrompt(q)}
              className="rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-1.5 text-[11px] font-medium text-[var(--lg-text-secondary)] hover:border-[#0f0f0f] hover:text-[var(--lg-text-primary)]"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={sandboxPrompt}
            onChange={(e) => setSandboxPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleRunSandbox();
              }
            }}
            placeholder="Ask a follower question..."
            className="h-11 flex-1 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleRunSandbox}
            disabled={sandboxBusy || !sandboxPrompt.trim()}
            className="lg-jelly-btn inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#0f0f0f] px-5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#fa0cf7] hover:text-[#0f0f0f] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {sandboxBusy ? "Generating..." : "Test Reply"}
          </button>
        </div>

        {sandboxResult && (
          <div className="rounded-2xl bg-[#0f0f0f] p-4 text-white">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fa0cf7] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]">
                <Sparkles className="h-2.5 w-2.5" />
                {agentName || "AI Agent"}
              </span>
              {sandboxResult.handoff && (
                <span className="rounded-full bg-[#fff100] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]">
                  Escalated to Live Chat
                </span>
              )}
            </div>
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-white/95">
              {sandboxResult.reply || "[Paused bot and flagged Live Chat Inbox for human reply]"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
