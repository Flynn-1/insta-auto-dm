"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Instagram,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Tag,
  Users,
  X,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import type { IgAccount } from "./types";

interface BroadcastSummary {
  batchId: string;
  accountId: string;
  accountUsername: string;
  accountPlatform: "INSTAGRAM" | "FACEBOOK";
  messagePreview: string;
  buttonTitle: string | null;
  buttonUrl: string | null;
  total: number;
  sent: number;
  pending: number;
  failed: number;
  scheduledAt: string | null;
  createdAt: string;
}

const DEFAULT_CAP = 250;
const PACING_SECONDS = 6;

function FacebookMark({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.5-.1-2.4 0-4.1 1.5-4.1 4.2V11H7.5v3h2.6v8h3.4Z" />
    </svg>
  );
}

function PlatformBadge({ platform }: { platform?: "INSTAGRAM" | "FACEBOOK" }) {
  const isFb = platform === "FACEBOOK";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
        isFb
          ? "bg-[#EFF6FF] text-[#1877F2]"
          : "bg-[#FCE7F3] text-[#9D174D]"
      }`}
    >
      {isFb ? (
        <FacebookMark className="h-3 w-3" />
      ) : (
        <Instagram className="h-3 w-3" aria-hidden="true" />
      )}
      {isFb ? "FB" : "IG"}
    </span>
  );
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDuration(count: number): string {
  const totalSec = Math.max(0, count - 1) * PACING_SECONDS;
  if (totalSec < 60) return `~${totalSec || PACING_SECONDS}s`;
  const mins = Math.ceil(totalSec / 60);
  return `~${mins}m`;
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function safeLocalToIso(localValue: string): string | null {
  if (!localValue) return null;
  const d = new Date(localValue);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export default function BroadcastsView() {
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [accountId, setAccountId] = useState<string>("");
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  // Audience filters
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [requireEmail, setRequireEmail] = useState(false);
  const [requirePhone, setRequirePhone] = useState(false);
  const [within24hOnly, setWithin24hOnly] = useState(true);

  // Audience preview + history
  const [recipientCount, setRecipientCount] = useState<number>(0);
  const [cap, setCap] = useState<number>(DEFAULT_CAP);
  const [recentBroadcasts, setRecentBroadcasts] = useState<BroadcastSummary[]>(
    []
  );
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Composer
  const [message, setMessage] = useState("");
  const [buttonTitle, setButtonTitle] = useState("");
  const [buttonUrl, setButtonUrl] = useState("");
  const [scheduledLocal, setScheduledLocal] = useState("");

  // Modal & status
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingAccounts(true);
    fetch("/api/accounts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        const list: IgAccount[] = Array.isArray(data?.accounts)
          ? data.accounts
          : [];
        setAccounts(list);
        if (list.length > 0) {
          setAccountId((curr) => curr || list[0].id);
        }
      })
      .catch(() => {
        if (active) setError("Could not load connected accounts.");
      })
      .finally(() => {
        if (active) setLoadingAccounts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadPreview = useCallback(async () => {
    if (!accountId) return;
    setLoadingPreview(true);
    try {
      const qs = new URLSearchParams({
        accountId,
        requireEmail: String(requireEmail),
        requirePhone: String(requirePhone),
        within24hOnly: String(within24hOnly),
      });
      if (selectedTags.length > 0) {
        qs.set("tags", selectedTags.join(","));
      }
      const res = await fetch(`/api/broadcasts?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Failed to load audience preview"
        );
      }
      const json = await res.json();
      setRecipientCount(Number(json.recipientCount) || 0);
      setCap(Number(json.cap) || DEFAULT_CAP);
      setAvailableTags(
        Array.isArray(json.availableTags) ? json.availableTags : []
      );
      setRecentBroadcasts(
        Array.isArray(json.recentBroadcasts) ? json.recentBroadcasts : []
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load audience preview."
      );
    } finally {
      setLoadingPreview(false);
    }
  }, [accountId, selectedTags, requireEmail, requirePhone, within24hOnly]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sending) setConfirmOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [confirmOpen, sending]);

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === accountId),
    [accounts, accountId]
  );

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const trimmedTitle = buttonTitle.trim();
  const trimmedUrl = buttonUrl.trim();
  const ctaMismatch = Boolean(trimmedTitle) !== Boolean(trimmedUrl);
  const invalidUrl = Boolean(trimmedUrl) && !isValidHttpUrl(trimmedUrl);
  const overCap = recipientCount > cap;
  const emptyAudience = recipientCount === 0;
  const canOpenConfirm =
    Boolean(accountId) &&
    message.trim().length > 0 &&
    !ctaMismatch &&
    !invalidUrl &&
    !overCap &&
    !emptyAudience &&
    !loadingPreview;

  const handleConfirmSend = async () => {
    if (!accountId) return;
    setSending(true);
    setError(null);
    try {
      const scheduledIso = safeLocalToIso(scheduledLocal);
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          tags: selectedTags,
          requireEmail,
          requirePhone,
          within24hOnly,
          message: message.trim(),
          buttonTitle: trimmedTitle || null,
          buttonUrl: trimmedUrl || null,
          scheduledAt: scheduledIso || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof json.error === "string"
            ? json.error
            : "Failed to queue broadcast"
        );
      }
      setConfirmOpen(false);
      setMessage("");
      setButtonTitle("");
      setButtonUrl("");
      setScheduledLocal("");
      showToast(
        `Queued ${json.queued} paced DM${json.queued === 1 ? "" : "s"} (${formatDuration(
          Number(json.queued) || 0
        )} delivery window).`
      );
      await loadPreview();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to queue broadcast."
      );
    } finally {
      setSending(false);
    }
  };

  const capPct = Math.min(100, Math.round((recipientCount / Math.max(1, cap)) * 100));

  return (
    <div className="w-full space-y-6 text-[var(--lg-text-primary)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 md:flex-nowrap">
        <div className="min-w-0 flex-1">
          <nav
            aria-label="Breadcrumb"
            className="mb-1 flex items-center gap-2 text-xs text-[var(--lg-text-muted)]"
          >
            <Link
              href="/dashboard"
              className="hover:text-[var(--lg-text-primary)]"
            >
              Home
            </Link>
            <span aria-hidden="true">›</span>
            <span className="font-semibold text-[var(--lg-text-primary)]">
              Broadcasts
            </span>
          </nav>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-[28px]">
            DM Broadcasts
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-[var(--lg-text-muted)] sm:text-sm">
            Send paced announcements to opted-in contacts. Messages are staggered
            every {PACING_SECONDS} seconds via the automated delivery queue (max{" "}
            {cap} recipients per batch).
          </p>
        </div>

        <button
          type="button"
          onClick={loadPreview}
          disabled={loadingPreview || !accountId}
          className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-4 font-mono text-xs font-bold uppercase text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100] disabled:opacity-50 md:min-h-[40px]"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loadingPreview ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          Refresh
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#15803D]/25 bg-[#DCFCE7] px-4 py-3 text-sm font-medium text-[#15803D]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] px-4 py-3 text-sm text-[var(--lg-negative-text)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-black/5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {!loadingAccounts && accounts.length === 0 ? (
        <div className="lg-squircle-inner lg-surface-card flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fff100] text-[#0f0f0f]">
            <Users className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-bold">
            No account connected yet
          </h2>
          <p className="max-w-md text-sm text-[var(--lg-text-muted)]">
            Connect an Instagram account or Facebook Page in Settings before
            sending broadcasts.
          </p>
          <Link
            href="/dashboard/setup"
            className="lg-prominent mt-1 inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-semibold"
          >
            Open Settings
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          {/* Audience Card */}
          <section
            aria-labelledby="audience-heading"
            className="lg-squircle-inner lg-surface-card space-y-5 p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="audience-heading"
                className="font-display text-lg font-bold"
              >
                1. Target Audience
              </h2>
              {selectedAccount && (
                <PlatformBadge platform={selectedAccount.platform} />
              )}
            </div>

            {/* Account Selector */}
            <div className="space-y-2">
              <label
                htmlFor="broadcast-account"
                className="block text-xs font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]"
              >
                Sending account
              </label>
              <JellySelect
                id="broadcast-account"
                ariaLabel="Select sending account"
                value={accountId}
                onChange={(next) => {
                  setAccountId(next);
                  setSelectedTags([]);
                }}
                disabled={loadingAccounts || accounts.length === 0}
                options={accounts.map((acc) => ({
                  value: acc.id,
                  label: `@${acc.username} (${acc.platform === "FACEBOOK" ? "FB" : "IG"})`,
                }))}
              />
            </div>

            {/* Live Recipient Count Preview */}
            <div className="rounded-2xl border border-[#0f0f0f]/12 bg-[#FAF8F5] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#524E48]">
                  <Users className="h-4 w-4 text-[#0f0f0f]" aria-hidden="true" />
                  <span>Matching recipients</span>
                </div>
                {loadingPreview ? (
                  <Loader2
                    className="h-4 w-4 animate-spin text-[#524E48]"
                    aria-hidden="true"
                  />
                ) : (
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#524E48]">
                    Cap {cap}
                  </span>
                )}
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={`font-display text-4xl font-bold tabular-nums tracking-tight ${
                    overCap ? "text-[#B91C1C]" : "text-[#0f0f0f]"
                  }`}
                >
                  {recipientCount}
                </span>
                <span className="text-xs text-[#524E48]">
                  contact{recipientCount === 1 ? "" : "s"} ·{" "}
                  {recipientCount > 0 ? formatDuration(recipientCount) : "0s"}{" "}
                  paced send
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#e5e2dc]">
                <div
                  className={`h-full w-full origin-left rounded-full transition-transform duration-300 ${
                    overCap ? "bg-[#B91C1C]" : "bg-[#0f0f0f]"
                  }`}
                  style={{ transform: `scaleX(${capPct / 100})` }}
                />
              </div>
              {overCap && (
                <p className="mt-2 text-xs font-medium text-[#B91C1C]">
                  Exceeds the {cap}-recipient batch cap. Narrow your filters to
                  send safely.
                </p>
              )}
            </div>

            {/* Tag Filter Pills */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  Tag filter (match any)
                </span>
                {selectedTags.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedTags([])}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Clear tags
                  </button>
                )}
              </div>
              {availableTags.length === 0 ? (
                <p className="text-xs text-[var(--lg-text-muted)]">
                  No contact tags found for this account yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {availableTags.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#0f0f0f] bg-[#fff100] text-[#0f0f0f]"
                            : "border-[var(--lg-glass-border)] bg-white text-[var(--lg-text-primary)] hover:border-[#0f0f0f]/40"
                        }`}
                      >
                        <span>#{tag}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Filter Toggles */}
            <div className="divide-y divide-[var(--lg-glass-border)] rounded-2xl border border-[var(--lg-glass-border)] bg-white px-4">
              <div className="py-1.5">
                <JellySwitch
                  checked={requireEmail}
                  onChange={setRequireEmail}
                  size="sm"
                  labelPosition="left"
                  label={
                    <span className="flex items-center gap-2 text-sm font-medium text-[#0f0f0f]">
                      <Mail
                        className="h-4 w-4 text-[#524E48]"
                        aria-hidden="true"
                      />
                      Require email address
                    </span>
                  }
                />
              </div>
              <div className="py-1.5">
                <JellySwitch
                  checked={requirePhone}
                  onChange={setRequirePhone}
                  size="sm"
                  labelPosition="left"
                  label={
                    <span className="flex items-center gap-2 text-sm font-medium text-[#0f0f0f]">
                      <Phone
                        className="h-4 w-4 text-[#524E48]"
                        aria-hidden="true"
                      />
                      Require phone number
                    </span>
                  }
                />
              </div>
              <div className="py-2">
                <JellySwitch
                  checked={within24hOnly}
                  onChange={setWithin24hOnly}
                  size="sm"
                  labelPosition="left"
                  label={
                    <span className="flex items-center gap-2 text-sm font-medium text-[#0f0f0f]">
                      <ShieldCheck
                        className="h-4 w-4 text-[#15803D]"
                        aria-hidden="true"
                      />
                      Meta 24h compliance window
                    </span>
                  }
                />
                <p className="mt-1 text-xs leading-relaxed text-[#524E48]">
                  Only message contacts who interacted within the last 24 hours
                  to comply with Meta&apos;s standard messaging policy.
                </p>
                {!within24hOnly && (
                  <p className="mt-2 rounded-xl border border-[#B45309]/25 bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]">
                    Warning: Sending outside the 24h window may be rejected by
                    Meta unless covered by an eligible messaging tag.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Message Composer Card */}
          <section
            aria-labelledby="composer-heading"
            className="lg-squircle-inner lg-surface-card flex flex-col justify-between gap-5 p-5 sm:p-6"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="composer-heading"
                  className="font-display text-lg font-bold"
                >
                  2. Compose Broadcast
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setMessage((prev) =>
                      prev.length + 11 <= 1000
                        ? `${prev}${prev && !prev.endsWith(" ") ? " " : ""}{username}`
                        : prev
                    )
                  }
                  className="inline-flex min-h-[36px] items-center rounded-full border border-[#0f0f0f]/15 bg-[#FAF8F5] px-3 font-mono text-[11px] font-bold text-[#0f0f0f] hover:border-[#0f0f0f]"
                >
                  + {"{username}"}
                </button>
              </div>

              {/* Message */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="broadcast-message"
                    className="text-xs font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]"
                  >
                    DM Message
                  </label>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--lg-text-muted)]">
                    {message.length} / 1000
                  </span>
                </div>
                <textarea
                  id="broadcast-message"
                  rows={5}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Hey {username}! Our new template pack just dropped — tap below to grab it before tonight."
                  className="w-full resize-y rounded-2xl border border-[var(--lg-glass-border)] bg-white p-3.5 text-sm leading-relaxed text-[#0f0f0f] placeholder:text-[#78716C] focus:border-[#0f0f0f] focus:outline-none"
                />
              </div>

              {/* Optional CTA Button */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="broadcast-btn-title"
                    className="text-xs font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]"
                  >
                    CTA Button Label (optional)
                  </label>
                  <input
                    id="broadcast-btn-title"
                    type="text"
                    maxLength={20}
                    value={buttonTitle}
                    onChange={(e) => setButtonTitle(e.target.value)}
                    placeholder="Grab the Link"
                    className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-white px-3.5 text-sm text-[#0f0f0f] placeholder:text-[#78716C] focus:border-[#0f0f0f] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="broadcast-btn-url"
                    className="text-xs font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]"
                  >
                    CTA URL (https://)
                  </label>
                  <input
                    id="broadcast-btn-url"
                    type="url"
                    value={buttonUrl}
                    onChange={(e) => setButtonUrl(e.target.value)}
                    placeholder="https://example.com/offer"
                    className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-white px-3.5 text-sm text-[#0f0f0f] placeholder:text-[#78716C] focus:border-[#0f0f0f] focus:outline-none"
                  />
                </div>
              </div>
              {(ctaMismatch || invalidUrl) && (
                <p className="text-xs font-medium text-[#B91C1C]">
                  {invalidUrl
                    ? "Enter a valid http:// or https:// URL."
                    : "Provide both a CTA button label and URL, or leave both empty."}
                </p>
              )}

              {/* Optional Schedule */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="broadcast-schedule"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]"
                  >
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Schedule Send (optional)
                  </label>
                  {scheduledLocal && (
                    <button
                      type="button"
                      onClick={() => setScheduledLocal("")}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Send immediately
                    </button>
                  )}
                </div>
                <input
                  id="broadcast-schedule"
                  type="datetime-local"
                  value={scheduledLocal}
                  onChange={(e) => setScheduledLocal(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-white px-3.5 text-sm text-[#0f0f0f] focus:border-[#0f0f0f] focus:outline-none"
                />
                <p className="text-xs text-[var(--lg-text-muted)]">
                  Leave blank to start queueing immediately.
                </p>
              </div>

              {/* Mini Preview */}
              <div className="rounded-2xl border border-[#0f0f0f]/10 bg-[#FAF8F5] p-4">
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#524E48]">
                  Live DM Preview
                </p>
                <div className="max-w-sm rounded-2xl rounded-tl-sm border border-[#0f0f0f]/10 bg-white px-3.5 py-2.5 text-sm text-[#0f0f0f] shadow-sm">
                  <p className="whitespace-pre-wrap break-words leading-relaxed">
                    {message.trim()
                      ? message.replace(/\{username\}/gi, "@maya.studio")
                      : "Your DM message preview will appear here..."}
                  </p>
                  {trimmedTitle && (
                    <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-[#0f0f0f]/12 bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#1D4ED8]">
                      <span>{trimmedTitle}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lg-glass-border)] pt-4">
              <div className="flex items-center gap-2 text-xs text-[var(--lg-text-muted)]">
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {safeLocalToIso(scheduledLocal)
                    ? `Starts ${formatDateTime(safeLocalToIso(scheduledLocal))}`
                    : "Starts immediately"}
                </span>
              </div>
              <button
                type="button"
                disabled={!canOpenConfirm}
                onClick={() => setConfirmOpen(true)}
                className="lg-prominent inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-transform active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Review &amp; Send ({recipientCount})
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Recent Broadcasts Table */}
      <section
        aria-labelledby="recent-broadcasts-heading"
        className="lg-squircle-inner lg-surface-card overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lg-glass-border)] px-5 py-4 sm:px-6">
          <h2
            id="recent-broadcasts-heading"
            className="font-display text-lg font-bold"
          >
            Recent Broadcasts
          </h2>
          <span className="font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
            {recentBroadcasts.length} batch
            {recentBroadcasts.length === 1 ? "" : "es"}
          </span>
        </div>

        {recentBroadcasts.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[var(--lg-text-muted)]">
            No broadcasts queued for this account yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--lg-glass-border)] bg-[#FAF8F5] font-mono text-[11px] uppercase tracking-wide text-[#524E48]">
                  <th className="px-5 py-3 font-semibold">Message</th>
                  <th className="px-4 py-3 font-semibold">Account</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Progress
                  </th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Scheduled
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--lg-glass-border)]">
                {recentBroadcasts.map((row) => {
                  const statusLabel =
                    row.pending > 0 && row.sent === 0
                      ? "Queued"
                      : row.pending > 0
                        ? "Sending"
                        : row.failed > 0 && row.sent === 0
                          ? "Failed"
                          : row.failed > 0
                            ? "Completed w/ errors"
                            : "Sent";
                  const statusTone =
                    row.pending > 0
                      ? "bg-[#EFF6FF] text-[#1D4ED8]"
                      : row.failed > 0 && row.sent === 0
                        ? "bg-[#FEE2E2] text-[#B91C1C]"
                        : "bg-[#DCFCE7] text-[#15803D]";

                  return (
                    <tr
                      key={row.batchId}
                      className="transition-colors hover:bg-[#FAF8F5]/70"
                    >
                      <td className="max-w-sm px-5 py-3.5">
                        <p className="truncate font-medium text-[#0f0f0f]">
                          {row.messagePreview}
                        </p>
                        {row.buttonTitle && (
                          <p className="mt-0.5 truncate text-xs text-[#524E48]">
                            Button: {row.buttonTitle}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="inline-flex items-center gap-2">
                          <PlatformBadge platform={row.accountPlatform} />
                          <span className="text-xs font-medium text-[#0f0f0f]">
                            @{row.accountUsername}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusTone}`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0f0f0f]">
                        {row.sent}/{row.total}
                        {row.failed > 0 && (
                          <span className="ml-1.5 text-[#B91C1C]">
                            ({row.failed} err)
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-xs text-[#524E48]">
                        {formatDateTime(row.scheduledAt || row.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Send Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => {
            if (!sending) setConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-broadcast-title"
            className="w-full max-w-md space-y-5 rounded-3xl border border-[#0f0f0f]/15 bg-white p-6 text-[#0f0f0f] shadow-[0_24px_60px_rgba(0,0,0,0.22)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="confirm-broadcast-title"
                  className="font-display text-xl font-bold"
                >
                  Confirm broadcast
                </h2>
                <p className="mt-1 text-xs text-[#524E48]">
                  Double-check your audience and message before queueing.
                </p>
              </div>
              <button
                type="button"
                disabled={sending}
                onClick={() => setConfirmOpen(false)}
                aria-label="Close confirmation dialog"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#0f0f0f]/12 hover:bg-[#FAF8F5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="space-y-2.5 rounded-2xl border border-[#0f0f0f]/10 bg-[#FAF8F5] p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#524E48]">Account</dt>
                <dd className="flex items-center gap-1.5 font-semibold">
                  {selectedAccount && (
                    <PlatformBadge platform={selectedAccount.platform} />
                  )}
                  @{selectedAccount?.username}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#524E48]">Recipients</dt>
                <dd className="font-mono font-bold tabular-nums">
                  {recipientCount}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#524E48]">Pacing</dt>
                <dd className="font-mono text-xs font-semibold">
                  {PACING_SECONDS}s / DM ({formatDuration(recipientCount)})
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#524E48]">24h Compliance</dt>
                <dd
                  className={`font-semibold ${
                    within24hOnly ? "text-[#15803D]" : "text-[#92400E]"
                  }`}
                >
                  {within24hOnly ? "Enabled" : "Off (override)"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#524E48]">Schedule</dt>
                <dd className="font-mono text-xs font-semibold">
                  {safeLocalToIso(scheduledLocal)
                    ? formatDateTime(safeLocalToIso(scheduledLocal))
                    : "Immediately"}
                </dd>
              </div>
            </dl>

            <div className="rounded-2xl border border-[#0f0f0f]/10 p-3.5 text-sm">
              <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#524E48]">
                Message
              </p>
              <p className="whitespace-pre-wrap break-words leading-relaxed">
                {message.trim()}
              </p>
              {trimmedTitle && trimmedUrl && (
                <p className="mt-2 truncate font-mono text-xs text-[#1D4ED8]">
                  CTA: {trimmedTitle} → {trimmedUrl}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={sending}
                onClick={() => setConfirmOpen(false)}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-5 text-sm font-semibold text-[#0f0f0f] hover:bg-[#FAF8F5] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleConfirmSend}
                className="lg-prominent inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-semibold disabled:opacity-60"
              >
                {sending ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Queueing…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Confirm &amp; Queue
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
