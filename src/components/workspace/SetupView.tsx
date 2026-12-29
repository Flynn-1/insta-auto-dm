"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Instagram,
  Power,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { IgAccount } from "./types";

export default function SetupView({ appUrl }: { appUrl: string }) {
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const cleanUrl = appUrl.replace(/\/$/, "");
  const oauthCallbackUrl = `${cleanUrl}/api/auth/instagram/callback`;
  const webhookUrl = `${cleanUrl}/api/webhook`;
  const cronCommand = `curl -s "${cleanUrl}/api/cron/process?secret=YOUR_CRON_SECRET"`;

  const loadAccounts = useCallback(async () => {
    const res = await fetch("/api/accounts");
    if (res.ok) {
      const data = await res.json();
      setAccounts(data.accounts || []);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleRefreshPermissions = async (acc: IgAccount) => {
    setBusyId(acc.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/accounts/${acc.id}`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMessage({
          type: "ok",
          text: data.message || `Refreshed @${acc.username}.`,
        });
        await loadAccounts();
      } else {
        setMessage({
          type: "err",
          text: data.error || "Permission refresh failed.",
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAccount = async (acc: IgAccount) => {
    setBusyId(acc.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/accounts/${acc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !acc.isActive }),
      });
      if (res.ok) {
        setMessage({
          type: "ok",
          text: `@${acc.username} ${acc.isActive ? "disabled" : "re-enabled"}.`,
        });
        await loadAccounts();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveAccount = async (acc: IgAccount) => {
    if (
      !window.confirm(
        `Remove @${acc.username}? This deletes its attached automations and DM logs.`
      )
    ) {
      return;
    }
    setBusyId(acc.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/accounts/${acc.id}`, { method: "DELETE" });
      if (res.ok) {
        setMessage({ type: "ok", text: `Removed @${acc.username}.` });
        await loadAccounts();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 text-[var(--lg-text-primary)]">
      <div>
        <h1 className="heading-balance font-display text-3xl font-semibold tracking-[-0.025em]">
          Meta &amp; Hostinger Setup
        </h1>
        <p className="mt-1 text-sm text-[var(--lg-text-secondary)]">
          Manage connected Instagram channels, refresh permissions, and copy
          your webhook and cron endpoints.
        </p>
      </div>

      {message && (
        <div
          role={message.type === "err" ? "alert" : "status"}
          className="rounded-xl px-4 py-3 text-sm font-medium"
          style={
            message.type === "ok"
              ? {
                  backgroundColor: "var(--lg-positive-bg)",
                  color: "var(--lg-positive-text)",
                }
              : {
                  backgroundColor: "var(--lg-negative-bg)",
                  color: "var(--lg-negative-text)",
                }
          }
        >
          {message.text}
        </div>
      )}

      {/* Connected Channels Health (Refresh / Disable / Remove) */}
      <section className="lg-squircle-inner lg-surface-card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Connected Channels
            </h2>
            <p className="text-xs text-[var(--lg-text-muted)]">
              Disable pauses webhooks safely without deleting rules. Remove
              disconnects and deletes data.
            </p>
          </div>
          <a
            href="/api/auth/instagram"
            className="lg-prominent inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
          >
            <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
            Connect Instagram
          </a>
        </div>

        {accounts.length === 0 ? (
          <p className="rounded-xl bg-[var(--lg-surface-2)] p-4 text-sm text-[var(--lg-text-muted)]">
            No Instagram accounts connected yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--lg-glass-border)]">
            {accounts.map((acc) => {
              const daysLeft = Math.max(
                0,
                Math.round(
                  (new Date(acc.tokenExpiresAt).getTime() - Date.now()) /
                    86400000
                )
              );
              const isBusy = busyId === acc.id;
              return (
                <li
                  key={acc.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">
                        @{acc.username}
                        {acc.igUserId.startsWith("demo_") ? " (Demo)" : ""}
                      </p>
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                        style={
                          acc.isActive
                            ? {
                                backgroundColor: "var(--lg-positive-bg)",
                                color: "var(--lg-positive-text)",
                              }
                            : {
                                backgroundColor: "var(--lg-surface-2)",
                                color: "var(--lg-text-muted)",
                              }
                        }
                      >
                        {acc.isActive ? "Active" : "Disabled"}
                      </span>
                      <span className="rounded-full bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[var(--lg-text-secondary)]">
                        Token: {daysLeft}d left
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                      {acc._count?.rules ?? 0} automations ·{" "}
                      {acc._count?.dmJobs ?? 0} DM logs
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRefreshPermissions(acc)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold hover:opacity-80 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isBusy ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                      Refresh Permissions
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleAccount(acc)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold hover:bg-[var(--lg-surface-2)] disabled:opacity-50"
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      {acc.isActive ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemoveAccount(acc)}
                      aria-label={`Remove @${acc.username}`}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-negative-text)] hover:bg-[var(--lg-negative-bg)] disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ManyChat Migration Callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-5 text-sm text-[#92400E]">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">
            Migrating from ManyChat or another DM tool?
          </p>
          <p className="mt-1 text-xs leading-relaxed">
            Disconnect the previous tool and give this app conversation control
            in Meta Business Suite. Otherwise Follow Gate button taps can fail
            with &ldquo;not the thread owner&rdquo;.
          </p>
        </div>
      </div>

      <section className="lg-squircle-inner lg-surface-card space-y-5 p-5 sm:p-6">
        <CopyRow
          label="1. Meta OAuth Redirect URI"
          value={oauthCallbackUrl}
          copied={copiedKey === "oauth"}
          onCopy={() => copyText("oauth", oauthCallbackUrl)}
        />
        <CopyRow
          label="2. Meta Webhook Callback URL"
          value={webhookUrl}
          copied={copiedKey === "webhook"}
          onCopy={() => copyText("webhook", webhookUrl)}
        />
        <CopyRow
          label="3. Hostinger Cron Job (run every 1 minute)"
          value={cronCommand}
          copied={copiedKey === "cron"}
          onCopy={() => copyText("cron", cronCommand)}
        />
      </section>

      <section className="lg-squircle-inner lg-surface-card p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">
          Deployment checklist
        </h2>
        <ol className="mt-4 list-inside list-decimal space-y-3 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
          <li>
            Open{" "}
            <strong className="text-[var(--lg-text-primary)]">
              developers.facebook.com
            </strong>{" "}
            → create a Business app → add{" "}
            <strong className="text-[var(--lg-text-primary)]">
              Instagram API with Instagram Login
            </strong>
            .
          </li>
          <li>
            Paste the OAuth Redirect URI under{" "}
            <strong className="text-[var(--lg-text-primary)]">
              Business Login for Instagram → Settings
            </strong>{" "}
            and copy{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              INSTAGRAM_APP_ID
            </code>{" "}
            and{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              INSTAGRAM_APP_SECRET
            </code>{" "}
            into <code className="font-mono-code text-xs">.env</code>.
          </li>
          <li>
            Under{" "}
            <strong className="text-[var(--lg-text-primary)]">Webhooks</strong>,
            subscribe to{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              comments
            </code>
            ,{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              live_comments
            </code>
            ,{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              messages
            </code>
            , and{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              messaging_postbacks
            </code>
            .
          </li>
          <li>
            In{" "}
            <strong className="text-[var(--lg-text-primary)]">
              Hostinger hPanel
            </strong>
            : create a MySQL database, deploy via Git on a subdomain, exclude{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              /api/*
            </code>{" "}
            from caching, run{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              npx prisma db push
            </code>{" "}
            over SSH, and add the Cron Job above.
          </li>
        </ol>
      </section>
    </div>
  );
}

function CopyRow({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-[var(--lg-text-primary)]">
        {label}
      </p>
      <div className="flex items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-2">
        <code className="font-mono-code min-w-0 flex-1 overflow-x-auto text-xs text-[var(--lg-text-primary)]">
          {value}
        </code>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] transition-opacity hover:opacity-80"
        >
          {copied ? (
            <>
              <Check
                className="h-3.5 w-3.5"
                style={{ color: "var(--lg-positive-text)" }}
                aria-hidden="true"
              />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
    </div>
  );
}
