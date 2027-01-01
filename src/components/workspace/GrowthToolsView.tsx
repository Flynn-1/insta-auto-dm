"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  QrCode,
  Sparkles,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import { fetchCachedJson, peekCachedJson } from "@/lib/clientCache";
import {
  buildQrSvgPath,
  downloadQrPng,
  downloadQrSvg,
  encodeQrMatrix,
  sanitizeHexColor,
} from "@/lib/qrSvg";
import type { AutomationRuleItem, IgAccount } from "./types";

const BRAND_SWATCHES = [
  { label: "Obsidian", hex: "#0f0f0f" },
  { label: "Cobalt", hex: "#1d4ed8" },
  { label: "Emerald", hex: "#047857" },
  { label: "Berry", hex: "#be185d" },
  { label: "Violet", hex: "#6d28d9" },
];

const BG_SWATCHES = [
  { label: "Pure White", hex: "#ffffff" },
  { label: "Soft Paper", hex: "#f5f5f5" },
  { label: "Sunbeam", hex: "#fef9c3" },
  { label: "Mint Tint", hex: "#dcfce7" },
];

function sanitizeSlug(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
}

function slugFromRuleName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return slug || "promo";
}

export default function GrowthToolsView() {
  const [accounts, setAccounts] = useState<IgAccount[]>(
    () => peekCachedJson<{ accounts?: IgAccount[] }>("/api/accounts")?.accounts || []
  );
  const [rules, setRules] = useState<AutomationRuleItem[]>(
    () => peekCachedJson<{ rules?: AutomationRuleItem[] }>("/api/rules")?.rules || []
  );
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [selectedRuleId, setSelectedRuleId] = useState<string>("");
  const [refSlug, setRefSlug] = useState<string>("creator-kit");
  const [qrColor, setQrColor] = useState<string>("#0f0f0f");
  const [qrBg, setQrBg] = useState<string>("#ffffff");
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState<"svg" | "png" | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [accData, ruleData] = await Promise.all([
      fetchCachedJson<{ accounts?: IgAccount[] }>("/api/accounts"),
      fetchCachedJson<{ rules?: AutomationRuleItem[] }>("/api/rules"),
    ]);
    if (accData?.accounts) {
      setAccounts(accData.accounts);
      setSelectedAccountId((curr) =>
        curr && accData.accounts?.some((a) => a.id === curr)
          ? curr
          : accData.accounts?.[0]?.id || ""
      );
    }
    if (ruleData?.rules) {
      setRules(ruleData.rules);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2500);
  };

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === selectedAccountId) || accounts[0] || null,
    [accounts, selectedAccountId]
  );

  const accountRules = useMemo(() => {
    if (!selectedAccount) return [];
    return rules.filter((r) => r.accountId === selectedAccount.id);
  }, [rules, selectedAccount]);

  const handleRuleChange = (ruleId: string) => {
    setSelectedRuleId(ruleId);
    const rule = accountRules.find((r) => r.id === ruleId);
    if (rule) {
      const firstKw = rule.keywords
        .split(",")
        .map((k) => sanitizeSlug(k.trim()))
        .find(Boolean);
      setRefSlug(firstKw || slugFromRuleName(rule.name));
    }
  };

  const cleanSlug = sanitizeSlug(refSlug);
  const isFacebook = selectedAccount?.platform === "FACEBOOK";
  const handle = (selectedAccount?.username || "yourhandle").replace(/^@/, "");
  const encodedHandle = encodeURIComponent(handle);
  const baseUrl = isFacebook
    ? `https://m.me/${encodedHandle}`
    : `https://ig.me/m/${encodedHandle}`;
  const refUrl = cleanSlug ? `${baseUrl}?ref=${encodeURIComponent(cleanSlug)}` : baseUrl;

  const safeColor = sanitizeHexColor(qrColor, "#0f0f0f");
  const safeBg = sanitizeHexColor(qrBg, "#ffffff");

  const qrRender = useMemo(() => {
    try {
      const matrix = encodeQrMatrix(refUrl);
      const margin = 4;
      const viewSize = matrix.length + margin * 2;
      const pathData = buildQrSvgPath(matrix);
      return { ok: true as const, viewSize, margin, pathData };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Could not generate QR code.",
      };
    }
  }, [refUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(refUrl);
      setCopied(true);
      showToast("Referral link copied to clipboard.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Copy failed — select and copy the link manually.");
    }
  };

  const handleDownloadSvg = () => {
    setDownloading("svg");
    try {
      downloadQrSvg(refUrl, `autodm-${cleanSlug || handle}`, {
        color: safeColor,
        bg: safeBg,
        size: 1024,
      });
      showToast("Downloaded crisp vector SVG.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "SVG download failed.");
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadPng = async () => {
    setDownloading("png");
    try {
      await downloadQrPng(refUrl, `autodm-${cleanSlug || handle}`, {
        color: safeColor,
        bg: safeBg,
        size: 1024,
      });
      showToast("Downloaded high-res PNG (1024×1024).");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "PNG download failed.");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6 text-[var(--lg-text-primary)]">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--lg-text-muted)]">
            Growth Tools
          </p>
          <h1 className="heading-balance mt-1 font-display text-2xl font-semibold tracking-[-0.025em]">
            DM Referral Links &amp; QR Codes
          </h1>
          <p className="mt-1 max-w-xl text-sm text-[var(--lg-text-muted)]">
            Print QR codes for flyers, packaging, or live slides. Every scan opens a
            direct chat, tags the contact with your ref slug, and can fire a matching
            DM rule automatically.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Configuration Panel */}
        <section className="lg-squircle-inner lg-surface-card space-y-5 p-5 sm:p-6 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="growth-account"
                className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Connected Account
              </label>
              <JellySelect
                id="growth-account"
                ariaLabel="Select connected account"
                value={selectedAccount?.id || ""}
                onChange={(val) => {
                  setSelectedAccountId(val);
                  setSelectedRuleId("");
                }}
                placeholder="No accounts connected"
                options={accounts.map((acc) => ({
                  value: acc.id,
                  label: `${acc.platform === "FACEBOOK" ? "FB" : "IG"} · @${acc.username}`,
                }))}
              />
            </div>

            <div>
              <label
                htmlFor="growth-rule"
                className="mb-1.5 block text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Target Automation (Optional)
              </label>
              <JellySelect
                id="growth-rule"
                ariaLabel="Select automation rule"
                value={selectedRuleId}
                onChange={handleRuleChange}
                placeholder="Custom ref slug"
                options={[
                  { value: "", label: "Custom ref slug (manual)" },
                  ...accountRules.map((rule) => ({
                    value: rule.id,
                    label: `${rule.name} (${rule.triggerType})`,
                  })),
                ]}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="growth-ref-slug"
                className="text-xs font-semibold text-[var(--lg-text-secondary)]"
              >
                Custom Ref Slug
              </label>
              <span className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                {cleanSlug.length}/40 chars · letters, numbers, _ and -
              </span>
            </div>
            <div className="relative">
              <Link2
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lg-text-muted)]"
                aria-hidden="true"
              />
              <input
                id="growth-ref-slug"
                type="text"
                value={refSlug}
                onChange={(e) => setRefSlug(sanitizeSlug(e.target.value))}
                placeholder="e.g. flyer-spring-2026"
                className="h-11 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] pl-10 pr-4 font-mono text-sm text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)]"
              />
            </div>
            {cleanSlug && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--lg-surface-2)] px-3 py-1 font-mono text-[11px] text-[var(--lg-text-secondary)]">
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                Auto-tags contact as{" "}
                <strong className="font-bold text-[var(--lg-text-primary)]">
                  ref:{cleanSlug}
                </strong>
              </p>
            )}
          </div>

          {/* Generated Link Output */}
          <div className="rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--lg-text-muted)]">
                {isFacebook ? "Facebook Messenger Link" : "Instagram Direct Link"}
              </span>
              <a
                href={refUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
              >
                Open link
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="block flex-1 overflow-x-auto rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 py-2.5 font-mono text-xs text-[var(--lg-text-primary)]">
                {refUrl}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="lg-prominent inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full px-5 font-mono text-xs font-bold uppercase tracking-[0.04em]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy Link
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Brand Color Swatches */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-semibold text-[var(--lg-text-secondary)]">
                QR Foreground Color
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {BRAND_SWATCHES.map((swatch) => {
                  const active = safeColor === swatch.hex;
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setQrColor(swatch.hex)}
                      aria-label={`Set QR foreground to ${swatch.label}`}
                      aria-pressed={active}
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${
                        active
                          ? "border-[#fff100] ring-2 ring-[var(--lg-text-primary)]"
                          : "border-[var(--lg-glass-border)]"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {active && (
                        <Check className="h-4 w-4 text-white" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
                <input
                  type="color"
                  aria-label="Custom QR foreground color"
                  value={safeColor}
                  onChange={(e) => setQrColor(sanitizeHexColor(e.target.value, "#0f0f0f"))}
                  className="h-10 w-10 cursor-pointer overflow-hidden rounded-full border border-[var(--lg-glass-border)] bg-transparent p-0"
                />
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-[var(--lg-text-secondary)]">
                QR Background Color
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {BG_SWATCHES.map((swatch) => {
                  const active = safeBg === swatch.hex;
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setQrBg(swatch.hex)}
                      aria-label={`Set QR background to ${swatch.label}`}
                      aria-pressed={active}
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${
                        active
                          ? "border-[#0f0f0f] ring-2 ring-[#fff100]"
                          : "border-[var(--lg-glass-border)]"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {active && (
                        <Check className="h-4 w-4 text-[#0f0f0f]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
                <input
                  type="color"
                  aria-label="Custom QR background color"
                  value={safeBg}
                  onChange={(e) => setQrBg(sanitizeHexColor(e.target.value, "#ffffff"))}
                  className="h-10 w-10 cursor-pointer overflow-hidden rounded-full border border-[var(--lg-glass-border)] bg-transparent p-0"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Live QR Preview Panel */}
        <section className="lg-squircle-inner lg-surface-card flex flex-col items-center justify-between gap-5 p-5 sm:p-6 lg:col-span-5">
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[var(--lg-text-muted)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Live QR Preview</h2>
            </div>
            <span className="rounded-full bg-[var(--lg-surface-2)] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--lg-text-muted)]">
              ECC Level M
            </span>
          </div>

          <div
            className="flex aspect-square w-full max-w-[290px] items-center justify-center rounded-3xl border border-[var(--lg-glass-border)] p-4 shadow-sm"
            style={{ backgroundColor: safeBg }}
          >
            {qrRender.ok ? (
              <svg
                role="img"
                aria-label={`QR code for ${refUrl}`}
                viewBox={`0 0 ${qrRender.viewSize} ${qrRender.viewSize}`}
                shapeRendering="crispEdges"
                className="h-full w-full"
              >
                <rect
                  width={qrRender.viewSize}
                  height={qrRender.viewSize}
                  fill={safeBg}
                />
                <g transform={`translate(${qrRender.margin},${qrRender.margin})`}>
                  <path d={qrRender.pathData} fill={safeColor} />
                </g>
              </svg>
            ) : (
              <p className="px-4 text-center text-xs text-[var(--lg-negative-text)]">
                {qrRender.error}
              </p>
            )}
          </div>

          <div className="w-full space-y-3">
            <p className="truncate text-center font-mono text-[11px] text-[var(--lg-text-muted)]">
              @{handle} {cleanSlug ? `· ?ref=${cleanSlug}` : ""}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!qrRender.ok || downloading !== null}
                onClick={handleDownloadSvg}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[var(--lg-text-primary)] transition hover:bg-[var(--lg-surface-2)] disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {downloading === "svg" ? "Saving..." : "SVG"}
              </button>
              <button
                type="button"
                disabled={!qrRender.ok || downloading !== null}
                onClick={handleDownloadPng}
                className="lg-prominent inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 font-mono text-xs font-bold uppercase tracking-[0.04em] disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {downloading === "png" ? "Saving..." : "PNG"}
              </button>
            </div>
          </div>
        </section>
      </div>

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
