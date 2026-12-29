"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function SetupView({ appUrl }: { appUrl: string }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const cleanUrl = appUrl.replace(/\/$/, "");
  const oauthCallbackUrl = `${cleanUrl}/api/auth/instagram/callback`;
  const webhookUrl = `${cleanUrl}/api/webhook`;
  const cronCommand = `curl -s "${cleanUrl}/api/cron/process?secret=YOUR_CRON_SECRET"`;

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6 text-[var(--lg-text-primary)]">
      <div>
        <h1 className="heading-balance font-display text-3xl font-semibold tracking-[-0.025em]">
          Meta &amp; Hostinger Setup
        </h1>
        <p className="mt-1 text-sm text-[var(--lg-text-secondary)]">
          Connect your Meta Developer App and schedule the Hostinger cron job
          for token refresh and queue retries.
        </p>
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
            paste the Callback URL and{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              META_WEBHOOK_VERIFY_TOKEN
            </code>
            , then subscribe to{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              comments
            </code>
            ,{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              live_comments
            </code>
            , and{" "}
            <code className="font-mono-code rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 text-xs text-[var(--lg-text-primary)]">
              messages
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
