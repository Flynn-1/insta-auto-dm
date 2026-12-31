"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  Mail,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import { invalidateCachedJson } from "@/lib/clientCache";
import type { IgAccount } from "./types";

type SmtpProviderPreset =
  | "GMAIL"
  | "HOSTINGER"
  | "BREVO"
  | "RESEND"
  | "MAILGUN"
  | "CUSTOM";

interface SmtpConfigData {
  accountId: string;
  enabled: boolean;
  provider: SmtpProviderPreset;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  hasPassword: boolean;
  passwordHint: string | null;
  fromName: string;
  fromEmail: string;
  replyTo: string | null;
  dailySendCap: number;
}

const PROVIDER_PRESETS: Record<
  SmtpProviderPreset,
  {
    label: string;
    host: string;
    port: number;
    secure: boolean;
    note: string;
  }
> = {
  GMAIL: {
    label: "Gmail",
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    note: "Use a 16-character Google App Password (requires 2-Step Verification enabled on your Google Account).",
  },
  HOSTINGER: {
    label: "Hostinger",
    host: "smtp.hostinger.com",
    port: 465,
    secure: true,
    note: "Use your full Hostinger mailbox address as the username and your mailbox password.",
  },
  BREVO: {
    label: "Brevo",
    host: "smtp-relay.brevo.com",
    port: 587,
    secure: false,
    note: "Use your Brevo login email as username and your SMTP Key from SMTP & API settings.",
  },
  RESEND: {
    label: "Resend",
    host: "smtp.resend.com",
    port: 465,
    secure: true,
    note: "Set username to resend and password to your Resend API key (re_...). Verify your domain first.",
  },
  MAILGUN: {
    label: "Mailgun",
    host: "smtp.mailgun.org",
    port: 587,
    secure: false,
    note: "Use your Mailgun SMTP credentials (postmaster@mg.yourdomain.com) from Domain Settings.",
  },
  CUSTOM: {
    label: "Custom",
    host: "",
    port: 465,
    secure: true,
    note: "Connect any TLS-enabled SMTP server on port 465, 587, or 2525. Private/loopback hosts are blocked.",
  },
};

const PORT_OPTIONS = [
  { value: "465", label: "465 (SMTPS / Implicit TLS)" },
  { value: "587", label: "587 (STARTTLS)" },
  { value: "2525", label: "2525 (Alt TLS)" },
];

const PROVIDER_KEYS: SmtpProviderPreset[] = [
  "GMAIL",
  "HOSTINGER",
  "BREVO",
  "RESEND",
  "MAILGUN",
  "CUSTOM",
];

export default function SmtpSettingsPanel({
  accounts,
}: {
  accounts: IgAccount[];
}) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    () => accounts[0]?.id || ""
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clearingPassword, setClearingPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [provider, setProvider] = useState<SmtpProviderPreset>("GMAIL");
  const [host, setHost] = useState("smtp.gmail.com");
  const [port, setPort] = useState<number>(465);
  const [secure, setSecure] = useState(true);
  const [username, setUsername] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [hasPassword, setHasPassword] = useState(false);
  const [passwordHint, setPasswordHint] = useState<string | null>(null);
  const [fromName, setFromName] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [dailySendCap, setDailySendCap] = useState(200);

  const [testEmail, setTestEmail] = useState("");
  const [testingEmail, setTestingEmail] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!selectedAccountId && accounts[0]?.id) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedAccountId]);

  const applyConfig = useCallback((cfg: SmtpConfigData) => {
    const presetKey: SmtpProviderPreset = PROVIDER_KEYS.includes(cfg.provider)
      ? cfg.provider
      : "CUSTOM";
    setEnabled(Boolean(cfg.enabled));
    setProvider(presetKey);
    setHost(cfg.host || PROVIDER_PRESETS[presetKey].host);
    const validPort = [465, 587, 2525].includes(cfg.port) ? cfg.port : 465;
    setPort(validPort);
    setSecure(Boolean(cfg.secure));
    setUsername(cfg.username || "");
    setHasPassword(Boolean(cfg.hasPassword));
    setPasswordHint(cfg.passwordHint || null);
    setPasswordInput("");
    setFromName(cfg.fromName || "");
    setFromEmail(cfg.fromEmail || "");
    setReplyTo(cfg.replyTo || "");
    setDailySendCap(Number(cfg.dailySendCap) || 200);
  }, []);

  const loadConfig = useCallback(
    async (accId: string) => {
      if (!accId) return;
      setLoading(true);
      setBanner(null);
      setTestFeedback(null);
      try {
        const res = await fetch(
          `/api/smtp?accountId=${encodeURIComponent(accId)}`,
          { cache: "no-store" }
        );
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.config) {
          applyConfig(data.config as SmtpConfigData);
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

  const handleSelectPreset = (next: SmtpProviderPreset) => {
    setProvider(next);
    const preset = PROVIDER_PRESETS[next];
    if (next !== "CUSTOM") {
      setHost(preset.host);
    }
    setPort(preset.port);
    setSecure(preset.secure);
  };

  const handlePortChange = (raw: string) => {
    const nextPort = Number(raw);
    if ([465, 587, 2525].includes(nextPort)) {
      setPort(nextPort);
      setSecure(nextPort === 465);
    }
  };

  const handleSave = async () => {
    if (!selectedAccountId) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/smtp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          enabled,
          provider,
          host: host.trim(),
          port,
          secure,
          username: username.trim(),
          ...(passwordInput.trim() ? { password: passwordInput.trim() } : {}),
          fromName: fromName.trim(),
          fromEmail: fromEmail.trim(),
          replyTo: replyTo.trim() || null,
          dailySendCap,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errText =
          typeof data?.error === "string"
            ? data.error
            : "Please check your SMTP settings and try again.";
        setBanner({ type: "err", text: errText });
        return;
      }
      if (data?.config) {
        applyConfig(data.config as SmtpConfigData);
      }
      invalidateCachedJson("/api/smtp");
      setBanner({
        type: "ok",
        text: "BYOK SMTP settings encrypted and saved.",
      });
    } catch {
      setBanner({ type: "err", text: "Network error while saving SMTP settings." });
    } finally {
      setSaving(false);
    }
  };

  const handleClearPassword = async () => {
    if (!selectedAccountId) return;
    setClearingPassword(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/smtp?accountId=${encodeURIComponent(selectedAccountId)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBanner({
          type: "err",
          text:
            typeof data?.error === "string"
              ? data.error
              : "Could not clear saved SMTP password.",
        });
        return;
      }
      if (data?.config) {
        applyConfig(data.config as SmtpConfigData);
      } else {
        setHasPassword(false);
        setPasswordHint(null);
        setEnabled(false);
      }
      invalidateCachedJson("/api/smtp");
      setBanner({
        type: "ok",
        text: "Saved SMTP password cleared and automated email sending paused.",
      });
    } catch {
      setBanner({ type: "err", text: "Network error while clearing password." });
    } finally {
      setClearingPassword(false);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId || !testEmail.trim()) return;
    setTestingEmail(true);
    setTestFeedback(null);
    try {
      const res = await fetch("/api/smtp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          toEmail: testEmail.trim(),
          provider,
          host: host.trim(),
          port,
          secure,
          username: username.trim(),
          ...(passwordInput.trim() ? { password: passwordInput.trim() } : {}),
          fromName: fromName.trim(),
          fromEmail: fromEmail.trim(),
          replyTo: replyTo.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTestFeedback({
          type: "err",
          text:
            typeof data?.error === "string"
              ? data.error
              : "SMTP verification or test delivery failed.",
        });
        return;
      }
      setTestFeedback({
        type: "ok",
        text:
          typeof data?.message === "string"
            ? data.message
            : `Test email sent to ${testEmail.trim()}.`,
      });
    } catch {
      setTestFeedback({
        type: "err",
        text: "Connection timed out while sending test email.",
      });
    } finally {
      setTestingEmail(false);
    }
  };

  if (accounts.length === 0) {
    return (
      <div className="lg-squircle-inner lg-surface-card p-6 text-center">
        <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
          Connect an Instagram account first
        </p>
        <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
          Open IG &amp; Facebook in Settings to link your channel, then configure
          your BYOK SMTP server here.
        </p>
      </div>
    );
  }

  const activePreset = PROVIDER_PRESETS[provider];

  return (
    <div className="space-y-5">
      {/* Header Status Card */}
      <div className="lg-squircle-inner lg-surface-card overflow-hidden p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff100] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0f0f0f]">
                <Mail className="h-3 w-3" aria-hidden="true" />
                BYOK SMTP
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
              {hasPassword && passwordHint && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--lg-text-secondary)]">
                  <ShieldCheck className="h-3 w-3 text-[#15803d]" aria-hidden="true" />
                  Encrypted: {passwordHint}
                </span>
              )}
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--lg-text-primary)]">
              Bring Your Own Email Server — Zero Per-Email Fees
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-[var(--lg-text-muted)]">
              Connect Gmail, Hostinger, Brevo, Resend, Mailgun, or any TLS SMTP
              provider. Credentials are encrypted at rest and power automated
              lead-magnet and follow-up emails in Sequences.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
            <span className="text-xs font-bold text-[var(--lg-text-primary)]">
              {enabled ? "Enabled" : "Off"}
            </span>
            <JellySwitch
              checked={enabled}
              label="Enable BYOK SMTP"
              onChange={setEnabled}
            />
          </div>
        </div>

        {accounts.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--lg-glass-border)] pt-4">
            <span className="text-xs font-bold text-[var(--lg-text-secondary)]">
              Channel Account:
            </span>
            <div className="w-full sm:w-64">
              <JellySelect
                ariaLabel="Select account for SMTP settings"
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
          role={banner.type === "err" ? "alert" : "status"}
          className="lg-squircle-inner flex items-center gap-2.5 px-4 py-3 text-xs font-semibold"
          style={
            banner.type === "ok"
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
          {banner.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* 1. Provider Presets & Server Credentials */}
      <div className="lg-squircle-inner lg-surface-card divide-y divide-[var(--lg-glass-border)] overflow-hidden">
        <div className="space-y-3 px-5 py-4 sm:px-6">
          <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
            1. Provider Preset &amp; SMTP Server
          </h3>
          <div className="flex flex-wrap gap-2" role="group" aria-label="SMTP provider presets">
            {PROVIDER_KEYS.map((key) => {
              const active = provider === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectPreset(key)}
                  aria-pressed={active}
                  className={`lg-jelly-btn inline-flex min-h-[44px] items-center rounded-full px-4 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] focus-visible:ring-offset-1 ${
                    active
                      ? "bg-[#0f0f0f] text-white"
                      : "border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-secondary)] hover:border-[#0f0f0f] hover:text-[var(--lg-text-primary)]"
                  }`}
                >
                  {PROVIDER_PRESETS[key].label}
                </button>
              );
            })}
          </div>
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-[var(--lg-text-muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--lg-text-secondary)]" aria-hidden="true" />
            <span>{activePreset.note}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:px-6 md:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="smtp-host"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              SMTP Host
            </label>
            <input
              id="smtp-host"
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="smtp.yourdomain.com"
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="smtp-port"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              Port &amp; Encryption
            </label>
            <JellySelect
              id="smtp-port"
              ariaLabel="SMTP Port and TLS mode"
              value={String(port)}
              onChange={handlePortChange}
              options={PORT_OPTIONS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:px-6 md:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="smtp-username"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              SMTP Username
            </label>
            <input
              id="smtp-username"
              type="text"
              autoComplete="off"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={
                provider === "RESEND" ? "resend" : "you@yourdomain.com"
              }
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="smtp-password"
                className="flex items-center gap-1.5 text-xs font-bold text-[var(--lg-text-primary)]"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                SMTP Password / App Key
              </label>
              {hasPassword && (
                <button
                  type="button"
                  onClick={handleClearPassword}
                  disabled={clearingPassword || saving}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#b91c1c] hover:bg-[#fee2e2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b91c1c]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {clearingPassword ? "Clearing..." : "Clear Password"}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="smtp-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={
                  hasPassword && passwordHint
                    ? `Saved (${passwordHint}) — leave blank to keep`
                    : "Enter SMTP password or app key"
                }
                className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] pl-3.5 pr-12 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide SMTP password" : "Show SMTP password"}
                className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Sender Identity & Safety Cap */}
      <div className="lg-squircle-inner lg-surface-card divide-y divide-[var(--lg-glass-border)] overflow-hidden">
        <div className="px-5 py-4 sm:px-6">
          <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
            2. Sender Identity &amp; Daily Cap
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:px-6 md:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="smtp-from-name"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              From Name
            </label>
            <input
              id="smtp-from-name"
              type="text"
              maxLength={100}
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              placeholder="Your Studio Name"
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="smtp-from-email"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              From Email
            </label>
            <input
              id="smtp-from-email"
              type="email"
              value={fromEmail}
              onChange={(e) => setFromEmail(e.target.value)}
              placeholder="hello@yourdomain.com"
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="smtp-reply-to"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              Reply-To Email (optional)
            </label>
            <input
              id="smtp-reply-to"
              type="email"
              value={replyTo}
              onChange={(e) => setReplyTo(e.target.value)}
              placeholder="support@yourdomain.com"
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="smtp-daily-cap"
              className="block text-xs font-bold text-[var(--lg-text-primary)]"
            >
              Daily Send Cap (24h rolling)
            </label>
            <input
              id="smtp-daily-cap"
              type="number"
              min={1}
              max={5000}
              value={dailySendCap}
              onChange={(e) =>
                setDailySendCap(
                  Math.max(1, Math.min(5000, Number(e.target.value) || 200))
                )
              }
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--lg-surface-2)] px-5 py-4 sm:px-6">
          <p className="text-xs text-[var(--lg-text-muted)]">
            {loading
              ? "Loading saved SMTP configuration..."
              : `Mode: ${secure ? "Implicit TLS (SMTPS)" : "STARTTLS"} on port ${port}`}
          </p>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="lg-jelly-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0f0f0f] px-6 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#fff100] hover:text-[#0f0f0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] focus-visible:ring-offset-2 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {saving ? "Saving..." : "Save SMTP Settings"}
          </button>
        </div>
      </div>

      {/* 3. Send Test Email & Deliverability */}
      <div className="lg-squircle-inner lg-surface-card space-y-4 p-5 sm:p-6">
        <div>
          <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
            3. Send Test Email
          </h3>
          <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
            Verify your SMTP host, port, and credentials by sending a real test
            email right now.
          </p>
        </div>

        <form onSubmit={handleSendTest} className="flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="smtp-test-email" className="sr-only">
            Recipient email address for test
          </label>
          <input
            id="smtp-test-email"
            type="email"
            required
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-11 flex-1 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-xs text-[var(--lg-text-primary)] focus:border-[#0f0f0f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
          />
          <button
            type="submit"
            disabled={testingEmail || !testEmail.trim()}
            className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#0f0f0f] bg-white px-5 text-xs font-bold uppercase tracking-wider text-[#0f0f0f] transition-colors hover:bg-[#fff100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {testingEmail ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {testingEmail ? "Sending..." : "Send Test Email"}
          </button>
        </form>

        {testFeedback && (
          <div
            role={testFeedback.type === "err" ? "alert" : "status"}
            className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold"
            style={
              testFeedback.type === "ok"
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
            {testFeedback.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{testFeedback.text}</span>
          </div>
        )}

        <div className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3.5 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
          <p className="font-bold text-[var(--lg-text-primary)]">
            Deliverability Best Practices
          </p>
          <p className="mt-1">
            To keep automated lead-magnet emails out of spam folders, publish
            valid <span className="font-mono font-semibold">SPF</span>,{" "}
            <span className="font-mono font-semibold">DKIM</span>, and{" "}
            <span className="font-mono font-semibold">DMARC</span> DNS records on
            your custom sending domain and match your{" "}
            <span className="font-mono font-semibold">From Email</span> to the
            authenticated domain.
          </p>
        </div>
      </div>
    </div>
  );
}
