"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AtSign,
  Check,
  Loader2,
  MessageSquareDashed,
  MessageSquareText,
  Plus,
  ShieldAlert,
  ShieldBan,
  Trash2,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import { invalidateCachedJson } from "@/lib/clientCache";
import type {
  AutomationRuleItem,
  BasicSettingsItem,
  ConversationStarter,
  IgAccount,
} from "./types";

export default function BasicAutomationsView() {
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [defaultReplyRule, setDefaultReplyRule] =
    useState<AutomationRuleItem | null>(null);
  const [storyMentionRule, setStoryMentionRule] =
    useState<AutomationRuleItem | null>(null);

  const [defaultEnabled, setDefaultEnabled] = useState(false);
  const [defaultText, setDefaultText] = useState(
    "Thanks for reaching out, {username}! We'll reply shortly — or tap a quick topic in our menu."
  );

  const [mentionEnabled, setMentionEnabled] = useState(false);
  const [mentionText, setMentionText] = useState(
    "Thanks so much for the Story shoutout, {username}! Appreciate you sharing."
  );

  const [starters, setStarters] = useState<ConversationStarter[]>([]);
  const [persistentMenu, setPersistentMenu] = useState<
    Array<{
      title: string;
      type: "web_url" | "postback";
      url?: string;
      payload?: string;
    }>
  >([]);
  const [syncingMeta, setSyncingMeta] = useState(false);
  const [optOutEnabled, setOptOutEnabled] = useState(true);
  const [optOutKeywords, setOptOutKeywords] = useState("stop, unsubscribe");
  const [optOutMessage, setOptOutMessage] = useState(
    "You've been unsubscribed from automated DMs. Send START anytime to opt back in."
  );
  const [moderationEnabled, setModerationEnabled] = useState(false);
  const [moderationBlockLinks, setModerationBlockLinks] = useState(true);
  const [moderationKeywords, setModerationKeywords] = useState(
    "crypto, whatsapp me, telegram, free money, dm for promo"
  );

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 3000);
  };

  const loadData = useCallback(async (acctId?: string) => {
    try {
      const accRes = await fetch("/api/accounts");
      if (!accRes.ok) return;
      const accData = await accRes.json();
      const list: IgAccount[] = accData.accounts || [];
      setAccounts(list);
      const targetId = acctId || list[0]?.id || "";
      setSelectedAccountId(targetId);
      if (!targetId) return;

      const [rulesRes, basicRes] = await Promise.all([
        fetch(`/api/rules?accountId=${encodeURIComponent(targetId)}`),
        fetch(`/api/basic?accountId=${encodeURIComponent(targetId)}`),
      ]);

      if (rulesRes.ok) {
        const rData = await rulesRes.json();
        const rules: AutomationRuleItem[] = rData.rules || [];
        const def = rules.find((r) => r.triggerType === "DEFAULT_FALLBACK");
        const ment = rules.find((r) => r.triggerType === "STORY_MENTION");
        setDefaultReplyRule(def || null);
        setDefaultEnabled(Boolean(def?.isActive));
        if (def?.dmMessage) setDefaultText(def.dmMessage);

        setStoryMentionRule(ment || null);
        setMentionEnabled(Boolean(ment?.isActive));
        if (ment?.dmMessage) setMentionText(ment.dmMessage);
      }

      if (basicRes.ok) {
        const bData = await basicRes.json();
        const s: BasicSettingsItem | undefined = bData.settings;
        if (s) {
          setStarters(s.conversationStarters || []);
          setPersistentMenu(s.persistentMenu || []);
          setOptOutEnabled(s.optOutEnabled);
          setOptOutKeywords(s.optOutKeywords);
          setOptOutMessage(s.optOutMessage);
          setModerationEnabled(Boolean(s.moderationEnabled));
          setModerationBlockLinks(s.moderationBlockLinks ?? true);
          if (s.moderationKeywords) setModerationKeywords(s.moderationKeywords);
        }
      }
    } catch {
      setError("Failed to load basic automations.");
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const upsertTriggerRule = async (
    existing: AutomationRuleItem | null,
    triggerType: "DEFAULT_FALLBACK" | "STORY_MENTION",
    name: string,
    isActive: boolean,
    dmMessage: string
  ) => {
    if (existing) {
      await fetch(`/api/rules/${existing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive, dmMessage }),
      });
    } else if (isActive || dmMessage.trim()) {
      await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          name,
          folder: "Basic",
          triggerType,
          mediaId: "ALL",
          keywords: "",
          matchMode: "ANY",
          dmMessage,
          publicReplyEnabled: false,
          isActive,
        }),
      });
    }
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId) {
      setError("Connect Instagram or add a Demo Account first.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await Promise.all([
        upsertTriggerRule(
          defaultReplyRule,
          "DEFAULT_FALLBACK",
          "Default Reply",
          defaultEnabled,
          defaultText
        ),
        upsertTriggerRule(
          storyMentionRule,
          "STORY_MENTION",
          "Story Mention Reply",
          mentionEnabled,
          mentionText
        ),
        fetch("/api/basic", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accountId: selectedAccountId,
            conversationStarters: starters.filter(
              (s) => s.title.trim() && s.reply.trim()
            ),
            persistentMenu: persistentMenu.filter((m) => m.title.trim()),
            syncToMeta: syncingMeta,
            optOutEnabled,
            optOutKeywords,
            optOutMessage,
            moderationEnabled,
            moderationBlockLinks,
            moderationKeywords,
          }),
        }),
      ]);
      invalidateCachedJson("/api/");
      showToast("Basic automations saved.");
      await loadData(selectedAccountId);
    } catch {
      setError("Could not save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSaveAll}
      className="space-y-6 text-[var(--lg-text-primary)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 md:flex-nowrap">
        <div className="min-w-0 flex-1">
          <h1 className="heading-balance font-display text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
            Basic Automations
          </h1>
          <p className="mt-1 text-xs text-[var(--lg-text-secondary)] sm:text-sm">
            Global always-on Instagram replies for new chats, Story mentions,
            fallbacks, and opt-out safety.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 md:flex-nowrap">
          {accounts.length > 0 && (
            <JellySelect
              ariaLabel="Select Instagram account"
              value={selectedAccountId}
              onChange={(id) => loadData(id)}
              className="min-w-[160px] xl:min-w-[180px]"
              options={accounts.map((acc) => ({
                value: acc.id,
                label: `@${acc.username}`,
              }))}
            />
          )}
          <button
            type="submit"
            disabled={saving || !selectedAccountId}
            className="lg-prominent inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 font-mono text-xs font-bold uppercase tracking-[0.04em] disabled:opacity-60 md:min-h-[40px] xl:px-5"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Save changes
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[var(--lg-negative-bg)] px-4 py-3 text-sm text-[var(--lg-negative-text)]"
        >
          {error}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* 1. Default Reply */}
        <section className="lg-squircle-inner lg-surface-card space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff100] text-[#0f0f0f]">
                <MessageSquareDashed className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Default Reply</h2>
                <p className="text-xs text-[var(--lg-text-muted)]">
                  Sent when no keyword rule matches a DM.
                </p>
              </div>
            </div>
            <JellySwitch
              size="sm"
              checked={defaultEnabled}
              onChange={setDefaultEnabled}
              label={defaultEnabled ? "On" : "Off"}
            />
          </div>
          <textarea
            aria-label="Default reply message"
            rows={3}
            value={defaultText}
            onChange={(e) => setDefaultText(e.target.value)}
            className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 py-2.5 text-sm leading-relaxed"
          />
        </section>

        {/* 2. Story Mention Reply */}
        <section className="lg-squircle-inner lg-surface-card space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#98e891] text-[#0f0f0f]">
                <AtSign className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Story Mention Reply</h2>
                <p className="text-xs text-[var(--lg-text-muted)]">
                  Auto-DM whenever someone tags you in a Story.
                </p>
              </div>
            </div>
            <JellySwitch
              size="sm"
              checked={mentionEnabled}
              onChange={setMentionEnabled}
              label={mentionEnabled ? "On" : "Off"}
            />
          </div>
          <textarea
            aria-label="Story mention reply message"
            rows={3}
            value={mentionText}
            onChange={(e) => setMentionText(e.target.value)}
            className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 py-2.5 text-sm leading-relaxed"
          />
        </section>

        {/* 3. Conversation Starters */}
        <section className="lg-squircle-inner lg-surface-card space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#96dae2] text-[#0f0f0f]">
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">
                  Conversation Starters (Ice Breakers)
                </h2>
                <p className="text-xs text-[var(--lg-text-muted)]">
                  Up to 4 tap-to-ask buttons shown before a user types.
                </p>
              </div>
            </div>
            {starters.length < 4 && (
              <button
                type="button"
                onClick={() =>
                  setStarters((prev) => [...prev, { title: "", reply: "" }])
                }
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2.5 text-xs font-semibold hover:opacity-80"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </button>
            )}
          </div>

          {starters.length === 0 ? (
            <p className="rounded-xl bg-[var(--lg-surface-2)] p-3.5 text-xs text-[var(--lg-text-muted)]">
              No starters added yet. Add common questions like pricing or free
              guides.
            </p>
          ) : (
            <div className="space-y-3">
              {starters.map((item, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase text-[var(--lg-text-muted)]">
                      Starter {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setStarters((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove starter ${idx + 1}`}
                      className="text-[var(--lg-text-muted)] hover:text-[var(--lg-negative-text)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <input
                    maxLength={80}
                    value={item.title}
                    onChange={(e) =>
                      setStarters((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, title: e.target.value } : s
                        )
                      )
                    }
                    placeholder="Button question (e.g. What's your pricing?)"
                    className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                  />
                  <input
                    maxLength={1000}
                    value={item.reply}
                    onChange={(e) =>
                      setStarters((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, reply: e.target.value } : s
                        )
                      )
                    }
                    placeholder="Automated reply text..."
                    className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. Opt-out Keywords */}
        <section className="lg-squircle-inner lg-surface-card space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--lg-surface-2)] text-[var(--lg-accent-text)]">
                <ShieldBan className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Opt-out Keywords</h2>
                <p className="text-xs text-[var(--lg-text-muted)]">
                  Stop automated DMs when a user sends unsubscribe keywords.
                </p>
              </div>
            </div>
            <JellySwitch
              size="sm"
              checked={optOutEnabled}
              onChange={setOptOutEnabled}
              label={optOutEnabled ? "On" : "Off"}
            />
          </div>
          <div>
            <label
              htmlFor="optout-keywords"
              className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
            >
              Keywords (comma-separated)
            </label>
            <input
              id="optout-keywords"
              value={optOutKeywords}
              onChange={(e) => setOptOutKeywords(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="optout-msg"
              className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
            >
              Confirmation message
            </label>
            <textarea
              id="optout-msg"
              rows={2}
              value={optOutMessage}
              onChange={(e) => setOptOutMessage(e.target.value)}
              className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-2 text-sm"
            />
          </div>
        </section>

        {/* 5. Comment Moderation (Auto-hide spam & links) */}
        <section className="lg-squircle-inner lg-surface-card space-y-3 p-5 lg:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--lg-surface-2)] text-[var(--lg-accent-text)]">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">
                  Comment Moderation (Auto-Hide Spam)
                </h2>
                <p className="text-xs text-[var(--lg-text-muted)]">
                  Automatically hides spam links and blocked phrases on your
                  Posts and Reels via Meta API.
                </p>
              </div>
            </div>
            <JellySwitch
              size="sm"
              checked={moderationEnabled}
              onChange={setModerationEnabled}
              label={moderationEnabled ? "On" : "Off"}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex min-h-[44px] items-center rounded-xl bg-[var(--lg-surface-2)] px-3.5">
              <JellySwitch
                size="sm"
                checked={moderationBlockLinks}
                onChange={setModerationBlockLinks}
                label="Auto-hide comments containing external links"
              />
            </div>
            <div>
              <label
                htmlFor="mod-keywords"
                className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Blocked phrases (comma-separated)
              </label>
              <input
                id="mod-keywords"
                value={moderationKeywords}
                onChange={(e) => setModerationKeywords(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs"
              />
            </div>
          </div>
        </section>

        {/* 6. Persistent Menu & Meta Sync */}
        <section className="lg-squircle-inner lg-surface-card space-y-3 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">
                Persistent Menu &amp; Meta Ice Breakers Sync
              </h2>
              <p className="text-xs text-[var(--lg-text-muted)]">
                Pin up to 5 permanent shortcuts inside your Instagram DM drawer
                and sync Ice Breakers directly to Meta.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={persistentMenu.length >= 5}
                onClick={() =>
                  setPersistentMenu((prev) => [
                    ...prev,
                    { title: "", type: "web_url", url: "https://" },
                  ])
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold hover:bg-[var(--lg-surface)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Menu Item
              </button>
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={syncingMeta}
                  onChange={(e) => setSyncingMeta(e.target.checked)}
                />
                Sync to Meta on Save
              </label>
            </div>
          </div>

          {persistentMenu.length === 0 ? (
            <p className="rounded-xl bg-[var(--lg-surface-2)] px-4 py-3 text-xs text-[var(--lg-text-muted)]">
              No persistent menu items yet. Add shortcuts like &ldquo;Free
              Guide&rdquo;, &ldquo;Book a Call&rdquo;, or &ldquo;Support&rdquo;.
            </p>
          ) : (
            <div className="space-y-2">
              {persistentMenu.map((item, idx) => (
                <div
                  key={idx}
                  className="grid gap-2 rounded-xl bg-[var(--lg-surface-2)] p-3 sm:grid-cols-12"
                >
                  <input
                    value={item.title}
                    maxLength={30}
                    onChange={(e) =>
                      setPersistentMenu((prev) =>
                        prev.map((m, i) =>
                          i === idx ? { ...m, title: e.target.value } : m
                        )
                      )
                    }
                    placeholder="Menu label (max 30 chars)"
                    className="h-10 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs sm:col-span-4"
                  />
                  <select
                    aria-label="Menu item type"
                    value={item.type}
                    onChange={(e) =>
                      setPersistentMenu((prev) =>
                        prev.map((m, i) =>
                          i === idx
                            ? {
                                ...m,
                                type: e.target.value as "web_url" | "postback",
                              }
                            : m
                        )
                      )
                    }
                    className="h-10 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2.5 text-xs sm:col-span-3"
                  >
                    <option value="web_url">Open URL</option>
                    <option value="postback">Trigger Payload</option>
                  </select>
                  <input
                    value={
                      item.type === "web_url"
                        ? item.url || ""
                        : item.payload || ""
                    }
                    onChange={(e) =>
                      setPersistentMenu((prev) =>
                        prev.map((m, i) =>
                          i === idx
                            ? item.type === "web_url"
                              ? { ...m, url: e.target.value }
                              : { ...m, payload: e.target.value }
                            : m
                        )
                      )
                    }
                    placeholder={
                      item.type === "web_url"
                        ? "https://yourdomain.com"
                        : "FOLLOW_CHECK:rule_id or keyword"
                    }
                    className="h-10 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs sm:col-span-4"
                  />
                  <button
                    type="button"
                    aria-label="Remove menu item"
                    onClick={() =>
                      setPersistentMenu((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[#b91c1c] hover:bg-[#fef2f2] sm:col-span-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--lg-text-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--lg-surface)] shadow-lg md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          {toast}
        </div>
      )}
    </form>
  );
}
