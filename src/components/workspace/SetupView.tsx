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
    <div className="space-y-6">
      <div>
        <h1 className="heading-balance font-display text-3xl font-semibold tracking-[-0.025em] text-ink">
          Meta & Hostinger Setup
        </h1>
        <p className="mt-1 text-sm text-muted">
          Connect your Meta Developer App and schedule the Hostinger cron job
          for token refresh and queue retries.
        </p>
      </div>

      <section className="hairline card-shadow space-y-5 rounded-2xl bg-surface p-5 sm:p-6">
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

      <section className="hairline card-shadow rounded-2xl bg-surface p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-ink">
          Deployment checklist
        </h2>
        <ol className="mt-4 list-inside list-decimal space-y-3 text-sm leading-relaxed text-muted">
          <li>
            Open <strong className="text-ink">developers.facebook.com</strong> →
            create a Business app → add{" "}
            <strong className="text-ink">
              Instagram API with Instagram Login
            </strong>
            .
          </li>
          <li>
            Paste the OAuth Redirect URI under{" "}
            <strong className="text-ink">
              Business Login for Instagram → Settings
            </strong>{" "}
            and copy{" "}
            <code className="font-mono-code rounded bg-rail px-1.5 py-0.5 text-xs text-ink">
              INSTAGRAM_APP_ID
            </code>{" "}
            and{" "}
            <code className="font-mono-code rounded bg-rail px-1.5 py-0.5 text-xs text-ink">
              INSTAGRAM_APP_SECRET
            </code>{" "}
            into <code className="font-mono-code text-xs">.env</code>.
          </li>
          <li>
            Under <strong className="text-ink">Webhooks</strong>, paste the
            Callback URL and{" "}
            <code className="font-mono-code rounded bg-rail px-1.5 py-0.5 text-xs text-ink">
              META_WEBHOOK_VERIFY_TOKEN
            </code>
            , then subscribe to{" "}
            <code className="font-mono-code rounded bg-rail px-1.5 py-0.5 text-xs text-ink">
              comments
            </code>
            ,{" "}
            <code className="font-mono-code rounded bg-rail px-1.5 py-0.5 text-xs text-ink">
              live_comments
            </code>
            , and{" "}
            <code className="font-mono-code rounded bg-rail px-1.5 py-0.5 text-xs text-ink">
              messages
            </code>
            .
          </li>
          <li>
            In <strong className="text-ink">Hostinger hPanel</strong>: create a
            MySQL database, deploy via Git on a subdomain, exclude{" "}
            <code className="font-mono-code rounded bg-rail px-1.5 py-0.5 text-xs text-ink">
              /api/*
            </code>{" "}
            from caching, run{" "}
            <code className="font-mono-code rounded bg-rail px-1.5 py-0.5 text-xs text-ink">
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
      <p className="mb-1.5 text-xs font-semibold text-ink">{label}</p>
      <div className="hairline flex items-center gap-2 rounded-[10px] bg-canvas px-3 py-2">
        <code className="font-mono-code min-w-0 flex-1 overflow-x-auto text-xs text-ink">
          {value}
        </code>
        <button
          type="button"
          onClick={onCopy}
          className="hairline inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-surface-hover active:scale-[0.98]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-mint" aria-hidden="true" />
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
