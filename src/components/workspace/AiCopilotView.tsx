"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Check,
  Flame,
  Globe,
  Link2,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import {
  DEFAULT_AI_COPILOT_PROFILE,
  type AiCopilotProfile,
  type AiVoiceTone,
} from "@/lib/basicPayload";
import type { IgAccount } from "./types";

const TONE_OPTIONS: Array<{ value: AiVoiceTone; label: string }> = [
  { value: "CASUAL_CREATOR", label: "Casual Creator" },
  { value: "WARM_COACH", label: "Warm Coach" },
  { value: "DIRECT_CLOSER", label: "Direct Sales" },
  { value: "FRIENDLY_SUPPORT", label: "Support" },
  { value: "WITTY", label: "Witty" },
  { value: "CUSTOM", label: "Custom" },
];

type SimChannel =
  | "DM"
  | "STORY_REPLY"
  | "STORY_MENTION"
  | "LIVE_COMMENT"
  | "POST_COMMENT";

interface SimMessage {
  role: "user" | "ai";
  text: string;
  channel: SimChannel;
  intent?: string;
  handoff?: boolean;
  simulatedDelaySec?: number;
  source?: string;
}

export default function AiCopilotView() {
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [accountId, setAccountId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [copilot, setCopilot] = useState<AiCopilotProfile>(
    DEFAULT_AI_COPILOT_PROFILE
  );
  const [hasByokKey, setHasByokKey] = useState(false);
  const [providerLabel, setProviderLabel] = useState("OPENAI");
  const [modelLabel, setModelLabel] = useState("gpt-4o-mini");

  const [newSample, setNewSample] = useState("");
  const [extractingDna, setExtractingDna] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [importingUrl, setImportingUrl] = useState(false);

  const [newFaqQ, setNewFaqQ] = useState("");
  const [newFaqA, setNewFaqA] = useState("");
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  const [simChannel, setSimChannel] = useState<SimChannel>("DM");
  const [simInput, setSimInput] = useState("");
  const [simSending, setSimSending] = useState(false);
  const [simMessages, setSimMessages] = useState<SimMessage[]>([
    {
      role: "ai",
      channel: "DM",
      text: "Send a test DM, Story reply, or Live comment below to preview your Voice DNA and Buying-Intent Radar.",
    },
  ]);

  useEffect(() => {
    fetch("/api/accounts")
      .then((r) => r.json())
      .then((data) => {
        const list: IgAccount[] = Array.isArray(data?.accounts)
          ? data.accounts
          : [];
        setAccounts(list);
        if (list[0]?.id) setAccountId(list[0].id);
      })
      .catch(() => setErrorBanner("Could not load connected accounts."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!accountId) return;
    setErrorBanner(null);
    fetch(`/api/ai-copilot?accountId=${encodeURIComponent(accountId)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load AI Co-Pilot settings");
        return r.json();
      })
      .then((data) => {
        if (data?.copilot) setCopilot(data.copilot);
        setHasByokKey(Boolean(data?.hasByokKey));
        if (data?.provider) setProviderLabel(String(data.provider));
        if (data?.model) setModelLabel(String(data.model));
      })
      .catch((err) =>
        setErrorBanner(err instanceof Error ? err.message : "Load failed.")
      );
  }, [accountId]);

  const handleSave = async () => {
    if (!accountId) return;
    setSaving(true);
    setErrorBanner(null);
    setSavedNotice(null);
    try {
      const res = await fetch("/api/ai-copilot", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, copilot }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save AI Co-Pilot.");
      setSavedNotice("AI Co-Pilot saved.");
      setTimeout(() => setSavedNotice(null), 2600);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleExtractVoiceDna = async (scanHistory: boolean) => {
    if (!accountId) return;
    setExtractingDna(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/ai-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "EXTRACT_VOICE_DNA",
          accountId,
          sampleReplies: copilot.sampleReplies,
          scanHistory,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Voice DNA extraction failed.");
      setCopilot((prev) => ({ ...prev, voiceDna: data.voiceDna || "" }));
      setSavedNotice(
        `Voice DNA extracted from ${data.samplesUsed || 1} sample${data.samplesUsed === 1 ? "" : "s"}.`
      );
      setTimeout(() => setSavedNotice(null), 3000);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Extraction failed.");
    } finally {
      setExtractingDna(false);
    }
  };

  const handleImportUrl = async () => {
    if (!accountId || !importUrl.trim()) return;
    setImportingUrl(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/ai-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "IMPORT_URL",
          accountId,
          url: importUrl.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not import URL.");
      const snippet = String(data.text || "").slice(0, 950);
      if (snippet) {
        setCopilot((prev) => ({
          ...prev,
          faqs: [
            ...prev.faqs,
            { q: `Info from ${importUrl.trim()}`, a: snippet },
          ].slice(0, 20),
        }));
        setImportUrl("");
        setSavedNotice("Imported page content into FAQs.");
        setTimeout(() => setSavedNotice(null), 2600);
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "URL import failed.");
    } finally {
      setImportingUrl(false);
    }
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId || !simInput.trim()) return;
    const msg = simInput.trim();
    setSimInput("");
    setSimMessages((prev) => [
      ...prev,
      { role: "user", text: msg, channel: simChannel },
    ]);
    setSimSending(true);
    try {
      const res = await fetch("/api/ai-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SIMULATE",
          accountId,
          channel: simChannel,
          message: msg,
          copilot,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Simulation failed.");
      setSimMessages((prev) => [
        ...prev,
        {
          role: "ai",
          channel: simChannel,
          text: String(data.reply || ""),
          intent: data.intent,
          handoff: Boolean(data.handoff),
          simulatedDelaySec:
            typeof data.simulatedDelaySec === "number"
              ? data.simulatedDelaySec
              : undefined,
          source: data.source,
        },
      ]);
    } catch (err) {
      setSimMessages((prev) => [
        ...prev,
        {
          role: "ai",
          channel: simChannel,
          text: err instanceof Error ? err.message : "Could not simulate reply.",
        },
      ]);
    } finally {
      setSimSending(false);
    }
  };

  const selectedAccount = accounts.find((a) => a.id === accountId);

  return (
    <div className="mx-auto w-full max-w-[1220px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 lg:flex-nowrap lg:items-center lg:gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
            Automation · BYOK Creator Clone
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--lg-text-primary)]">
            AI Co-Pilot &amp; Voice DNA
          </h1>
          <p className="max-w-xl text-xs leading-relaxed text-[var(--lg-text-muted)]">
            Reply automatically to DMs, Story replies, Story mentions, and Live
            comments in your exact voice — with built-in Buying-Intent Radar.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
          {accounts.length > 0 && (
            <JellySelect
              ariaLabel="Select channel account"
              value={accountId}
              onChange={setAccountId}
              className="min-w-[160px] xl:min-w-[185px]"
              options={accounts.map((a) => ({
                value: a.id,
                label: `${a.platform === "FACEBOOK" ? "FB" : "IG"} · @${a.username}`,
              }))}
            />
          )}
          <Link
            href="/dashboard/setup?tab=ai"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 font-mono text-[11px] font-semibold text-[var(--lg-text-primary)] transition hover:opacity-85 lg:min-h-[38px]"
          >
            <span
              className={`h-2 w-2 rounded-full ${hasByokKey ? "bg-emerald-500" : "bg-amber-500"}`}
            />
            {hasByokKey ? `${providerLabel} · ${modelLabel}` : "Connect BYOK Key"}
          </Link>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading || !accountId}
            className="lg-prominent inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 text-xs font-semibold disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            Save Co-Pilot
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {errorBanner}
        </div>
      )}
      {savedNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          {savedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
        {/* Left Settings Column */}
        <div className="space-y-5">
          {/* 1. Per-Channel Auto-Reply Controls */}
          <section className="lg-squircle-inner lg-surface-card space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[var(--lg-text-primary)]" />
              <h2 className="text-sm font-bold text-[var(--lg-text-primary)]">
                Where AI Co-Pilot Replies Automatically
              </h2>
            </div>

            <div className="space-y-3 divide-y divide-[var(--lg-glass-border)]">
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div>
                  <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                    Direct Messages (DMs)
                  </p>
                  <p className="text-[11px] text-[var(--lg-text-muted)]">
                    Your automations and active flows always run first.
                  </p>
                </div>
                <JellySelect
                  ariaLabel="DM reply mode"
                  value={copilot.channels.dms}
                  onChange={(v) =>
                    setCopilot((prev) => ({
                      ...prev,
                      channels: {
                        ...prev.channels,
                        dms: v as "OFF" | "FALLBACK" | "ALL",
                      },
                    }))
                  }
                  className="min-w-[165px]"
                  options={[
                    { value: "OFF", label: "Off" },
                    { value: "FALLBACK", label: "Fallback Only" },
                    { value: "ALL", label: "All Unmatched DMs" },
                  ]}
                />
              </div>

              {(
                [
                  ["storyReplies", "Story Replies", "Auto-reply in your voice when followers reply to your Stories."],
                  ["storyMentions", "Story Mentions", "Thank followers warmly when they tag you in their Story."],
                  ["liveComments", "Instagram Live Comments", "Send instant AI DMs to viewers asking questions on Live."],
                  ["postComments", "Post & Reel Comments", "Reply privately in DMs to open-ended comments on Reels/posts."],
                ] as const
              ).map(([key, title, desc]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 pt-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                      {title}
                    </p>
                    <p className="text-[11px] text-[var(--lg-text-muted)]">
                      {desc}
                    </p>
                  </div>
                  <JellySwitch
                    checked={copilot.channels[key]}
                    onChange={(checked) =>
                      setCopilot((prev) => ({
                        ...prev,
                        channels: { ...prev.channels, [key]: checked },
                      }))
                    }
                    label={title}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 2. Creator Voice DNA & Tone */}
          <section className="lg-squircle-inner lg-surface-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--lg-accent-text)]" />
                <h2 className="text-sm font-bold text-[var(--lg-text-primary)]">
                  Creator Voice DNA &amp; Tone
                </h2>
              </div>
              <span className="rounded-full bg-[#fff100] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0f0f0f]">
                cylrcDM Exclusive
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {TONE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setCopilot((prev) => ({ ...prev, voiceTone: opt.value }))
                  }
                  className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition ${
                    copilot.voiceTone === opt.value
                      ? "border-[#161412] bg-[#161412] text-white"
                      : "border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                  Reply Length
                </label>
                <JellySelect
                  ariaLabel="Reply length"
                  value={copilot.replyLength}
                  onChange={(v) =>
                    setCopilot((prev) => ({
                      ...prev,
                      replyLength: v as "SHORT" | "MEDIUM" | "DETAILED",
                    }))
                  }
                  options={[
                    { value: "SHORT", label: "Short (1–2 sentences)" },
                    { value: "MEDIUM", label: "Medium (2–4 sentences)" },
                    { value: "DETAILED", label: "Detailed" },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                  Emoji Style
                </label>
                <JellySelect
                  ariaLabel="Emoji style"
                  value={copilot.emojiLevel}
                  onChange={(v) =>
                    setCopilot((prev) => ({
                      ...prev,
                      emojiLevel: v as "NONE" | "LIGHT" | "EXPRESSIVE",
                    }))
                  }
                  options={[
                    { value: "NONE", label: "No Emojis" },
                    { value: "LIGHT", label: "Light (0–1)" },
                    { value: "EXPRESSIVE", label: "Expressive (1–3)" },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                  Language
                </label>
                <input
                  value={copilot.language}
                  onChange={(e) =>
                    setCopilot((prev) => ({ ...prev, language: e.target.value }))
                  }
                  placeholder="Auto-match follower"
                  className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-fill)] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                  Human Reply Delay
                </label>
                <JellySelect
                  ariaLabel="Human reply delay"
                  value={copilot.humanization?.delayMode || "ADAPTIVE"}
                  onChange={(v) =>
                    setCopilot((prev) => ({
                      ...prev,
                      humanization: {
                        ...(prev.humanization || {
                          delayMode: "ADAPTIVE",
                          casualImperfections: "SUBTLE",
                        }),
                        delayMode: v as "ADAPTIVE" | "INSTANT",
                      },
                    }))
                  }
                  options={[
                    {
                      value: "ADAPTIVE",
                      label: "Adaptive (30–45s active / 1–2m opener)",
                    },
                    { value: "INSTANT", label: "Instant (No delay)" },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                  Casual Texting Imperfections
                </label>
                <JellySelect
                  ariaLabel="Casual texting imperfections"
                  value={copilot.humanization?.casualImperfections || "SUBTLE"}
                  onChange={(v) =>
                    setCopilot((prev) => ({
                      ...prev,
                      humanization: {
                        ...(prev.humanization || {
                          delayMode: "ADAPTIVE",
                          casualImperfections: "SUBTLE",
                        }),
                        casualImperfections: v as "OFF" | "SUBTLE",
                      },
                    }))
                  }
                  options={[
                    { value: "SUBTLE", label: "Subtle human feel" },
                    { value: "OFF", label: "Polished grammar" },
                  ]}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                Write Like Me — Paste 3–6 Real Replies
              </label>
              <div className="flex gap-2">
                <input
                  value={newSample}
                  onChange={(e) => setNewSample(e.target.value)}
                  placeholder="e.g. yo appreciate you! just sent the link over 🙌"
                  className="h-11 flex-1 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-fill)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSample.trim()) return;
                    setCopilot((prev) => ({
                      ...prev,
                      sampleReplies: [
                        ...prev.sampleReplies,
                        newSample.trim(),
                      ].slice(0, 6),
                    }));
                    setNewSample("");
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              {copilot.sampleReplies.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {copilot.sampleReplies.map((s, idx) => (
                    <li
                      key={`${idx}-${s.slice(0, 12)}`}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--lg-surface-2)] px-3 py-2 text-xs text-[var(--lg-text-secondary)]"
                    >
                      <span className="truncate">&ldquo;{s}&rdquo;</span>
                      <button
                        type="button"
                        aria-label="Remove sample reply"
                        onClick={() =>
                          setCopilot((prev) => ({
                            ...prev,
                            sampleReplies: prev.sampleReplies.filter(
                              (_, i) => i !== idx
                            ),
                          }))
                        }
                        className="text-[var(--lg-text-muted)] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={extractingDna || copilot.sampleReplies.length === 0}
                  onClick={() => handleExtractVoiceDna(false)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#161412] px-4 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {extractingDna ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Extract Voice DNA
                </button>
                <button
                  type="button"
                  disabled={extractingDna}
                  onClick={() => handleExtractVoiceDna(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] disabled:opacity-50"
                >
                  Scan Sent Replies
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                Voice DNA Fingerprint (editable)
              </label>
              <textarea
                rows={3}
                value={copilot.voiceDna}
                onChange={(e) =>
                  setCopilot((prev) => ({ ...prev, voiceDna: e.target.value }))
                }
                placeholder="Click Extract Voice DNA above or describe your exact speaking style, slang, and rhythm..."
                className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3 text-xs leading-relaxed text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-fill)] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                Guardrails (Never Say / Never Promise)
              </label>
              <textarea
                rows={2}
                value={copilot.guardrails}
                onChange={(e) =>
                  setCopilot((prev) => ({
                    ...prev,
                    guardrails: e.target.value,
                  }))
                }
                placeholder="Never promise unapproved discounts, medical advice, or exact delivery dates."
                className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3 text-xs text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-fill)] focus:outline-none"
              />
            </div>
          </section>

          {/* 3. Buying-Intent Radar */}
          <section className="lg-squircle-inner lg-surface-card space-y-3 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-orange-500" />
                <h2 className="text-sm font-bold text-[var(--lg-text-primary)]">
                  Buying-Intent Radar
                </h2>
              </div>
              <span className="rounded-full bg-orange-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-orange-700">
                Real-Time Scoring
              </span>
            </div>
            <p className="text-[11px] text-[var(--lg-text-muted)]">
              Silently classifies every AI-handled DM, Story reply, and Live
              comment as HOT, WARM, CURIOUS, or SUPPORT (followers never see the
              tag).
            </p>
            <div className="divide-y divide-[var(--lg-glass-border)]">
              {(
                [
                  ["enabled", "Enable Buying-Intent Radar", "Score intent on every AI reply automatically."],
                  ["autoTagHotLeads", "Auto-Tag Contacts", "Adds intent:hot-lead or intent:warm tags in Contacts."],
                  ["autoPauseOnHotLead", "Auto-Pause Bot on Hot Lead", "Hands HOT buyers straight to you in Live Chat."],
                  ["alertWebhookOnHotLead", "Ping Slack / Discord Webhook", "Uses the alert webhook configured in Settings → Alerts & Health."],
                ] as const
              ).map(([key, title, desc]) => (
                <div key={key} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                      {title}
                    </p>
                    <p className="text-[11px] text-[var(--lg-text-muted)]">
                      {desc}
                    </p>
                  </div>
                  <JellySwitch
                    checked={copilot.intentRadar[key]}
                    onChange={(checked) =>
                      setCopilot((prev) => ({
                        ...prev,
                        intentRadar: { ...prev.intentRadar, [key]: checked },
                      }))
                    }
                    label={title}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 4. Knowledge Base & Approved Links */}
          <section className="lg-squircle-inner lg-surface-card space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[var(--lg-text-primary)]" />
              <h2 className="text-sm font-bold text-[var(--lg-text-primary)]">
                Knowledge Base &amp; Approved Links
              </h2>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                placeholder="https://yoursite.com/faq — import page into FAQs"
                className="h-11 flex-1 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-fill)] focus:outline-none"
              />
              <button
                type="button"
                disabled={importingUrl || !importUrl.trim()}
                onClick={handleImportUrl}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] disabled:opacity-50"
              >
                {importingUrl ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Globe className="h-3.5 w-3.5" />
                )}
                Import URL
              </button>
            </div>

            {/* FAQs */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                Q&amp;A Knowledge ({copilot.faqs.length}/20)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  value={newFaqQ}
                  onChange={(e) => setNewFaqQ(e.target.value)}
                  placeholder="Question (e.g. How much is coaching?)"
                  className="h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)] focus:outline-none"
                />
                <input
                  value={newFaqA}
                  onChange={(e) => setNewFaqA(e.target.value)}
                  placeholder="Answer in your words"
                  className="h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newFaqQ.trim() || !newFaqA.trim()) return;
                  setCopilot((prev) => ({
                    ...prev,
                    faqs: [
                      ...prev.faqs,
                      { q: newFaqQ.trim(), a: newFaqA.trim() },
                    ].slice(0, 20),
                  }));
                  setNewFaqQ("");
                  setNewFaqA("");
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)]"
              >
                <Plus className="h-3.5 w-3.5" /> Add FAQ
              </button>
              {copilot.faqs.map((faq, idx) => (
                <div
                  key={`${idx}-${faq.q.slice(0, 12)}`}
                  className="flex items-start justify-between gap-2 rounded-xl bg-[var(--lg-surface-2)] p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--lg-text-primary)]">
                      {faq.q}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[var(--lg-text-muted)]">
                      {faq.a}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove FAQ"
                    onClick={() =>
                      setCopilot((prev) => ({
                        ...prev,
                        faqs: prev.faqs.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-[var(--lg-text-muted)] hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Approved Links */}
            <div className="space-y-2 border-t border-[var(--lg-glass-border)] pt-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                <Link2 className="h-3.5 w-3.5" /> Approved Links (
                {copilot.approvedLinks.length}/15)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  value={newLinkLabel}
                  onChange={(e) => setNewLinkLabel(e.target.value)}
                  placeholder="Label (e.g. Creator Kit)"
                  className="h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs text-[var(--lg-text-primary)] focus:outline-none"
                />
                <input
                  type="url"
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-10 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs text-[var(--lg-text-primary)] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (
                    !newLinkLabel.trim() ||
                    !/^https:\/\//i.test(newLinkUrl.trim())
                  ) {
                    setErrorBanner("Approved links must start with https://");
                    return;
                  }
                  setCopilot((prev) => ({
                    ...prev,
                    approvedLinks: [
                      ...prev.approvedLinks,
                      { label: newLinkLabel.trim(), url: newLinkUrl.trim() },
                    ].slice(0, 15),
                  }));
                  setNewLinkLabel("");
                  setNewLinkUrl("");
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Link
              </button>
              {copilot.approvedLinks.map((lnk, idx) => (
                <div
                  key={`${idx}-${lnk.url}`}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[var(--lg-surface-2)] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--lg-text-primary)]">
                      {lnk.label}
                    </p>
                    <p className="truncate font-mono text-[11px] text-[var(--lg-text-muted)]">
                      {lnk.url}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove approved link"
                    onClick={() =>
                      setCopilot((prev) => ({
                        ...prev,
                        approvedLinks: prev.approvedLinks.filter(
                          (_, i) => i !== idx
                        ),
                      }))
                    }
                    className="text-[var(--lg-text-muted)] hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Live Voice & Intent Simulator */}
        <aside className="xl:sticky xl:top-5 xl:self-start">
          <div className="lg-squircle-inner lg-surface-card flex h-[560px] flex-col overflow-hidden">
            <div className="border-b border-[var(--lg-glass-border)] px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-[var(--lg-text-primary)]" />
                  <h2 className="text-sm font-bold text-[var(--lg-text-primary)]">
                    Live Voice Simulator
                  </h2>
                </div>
                {selectedAccount && (
                  <span className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                    @{selectedAccount.username}
                  </span>
                )}
              </div>
              <div className="mt-2.5">
                <JellySelect
                  ariaLabel="Simulate channel"
                  value={simChannel}
                  onChange={(v) => setSimChannel(v as SimChannel)}
                  options={[
                    { value: "DM", label: "Incoming Direct Message" },
                    { value: "STORY_REPLY", label: "Story Reply" },
                    { value: "STORY_MENTION", label: "Story Mention" },
                    { value: "LIVE_COMMENT", label: "Instagram Live Comment" },
                    { value: "POST_COMMENT", label: "Reel / Post Comment" },
                  ]}
                />
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-[var(--lg-canvas)] p-4">
              {simMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    m.role === "user" ? "items-start" : "items-end"
                  }`}
                >
                  <span className="mb-1 font-mono text-[9px] font-bold uppercase text-[var(--lg-text-muted)]">
                    {m.role === "user" ? "Follower" : "AI Co-Pilot"} ·{" "}
                    {m.channel.replace("_", " ")}
                  </span>
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      m.role === "user"
                        ? "border border-[var(--lg-glass-border)] bg-white text-[var(--lg-text-primary)]"
                        : "bg-[#161412] text-white"
                    }`}
                  >
                    {m.text}
                  </div>
                  {(m.intent && m.intent !== "NONE") ||
                  m.handoff ||
                  (typeof m.simulatedDelaySec === "number" &&
                    m.simulatedDelaySec > 0) ? (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {typeof m.simulatedDelaySec === "number" &&
                        m.simulatedDelaySec > 0 && (
                          <span className="rounded-full bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[9px] font-bold text-[var(--lg-text-muted)]">
                            ~{m.simulatedDelaySec}s delay
                          </span>
                        )}
                      {m.intent && m.intent !== "NONE" && (
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                            m.intent === "HOT"
                              ? "bg-orange-100 text-orange-700"
                              : m.intent === "WARM"
                                ? "bg-amber-100 text-amber-800"
                                : m.intent === "SUPPORT"
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-sky-100 text-sky-700"
                          }`}
                        >
                          Intent: {m.intent}
                        </span>
                      )}
                      {m.handoff && (
                        <span className="rounded-full bg-rose-600 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                          Human Handoff
                        </span>
                      )}
                    </div>
                  ) : null}
                </div>
              ))}
              {simSending && (
                <div className="flex justify-end">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl bg-[#161412] px-3.5 py-2 text-xs text-white">
                    <Loader2 className="h-3 w-3 animate-spin" /> Thinking...
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={handleSimulate}
              className="flex gap-2 border-t border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-3"
            >
              <input
                value={simInput}
                onChange={(e) => setSimInput(e.target.value)}
                placeholder="Type a follower message..."
                className="h-11 flex-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-fill)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={simSending || !simInput.trim() || !accountId}
                aria-label="Send test message"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#161412] text-white disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
