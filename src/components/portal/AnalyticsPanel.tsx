"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  ExternalLink,
  Instagram,
  Plus,
  RefreshCw,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import type { AnalyticsResponse } from "./types";

interface AccountSummary {
  id: string;
  username: string;
  igUserId?: string;
}

function formatShortDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default function AnalyticsPanel({
  selectedAccountId,
  accounts = [],
}: {
  selectedAccountId?: string;
  accounts?: AccountSummary[];
}) {
  const [filterAccountId, setFilterAccountId] = useState<string>(
    selectedAccountId || ""
  );
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [contactStats, setContactStats] = useState({ total: 0, active: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    setFilterAccountId(selectedAccountId || "");
  }, [selectedAccountId]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = filterAccountId
        ? `?accountId=${encodeURIComponent(filterAccountId)}`
        : "";
      const [analyticsRes, contactsRes] = await Promise.all([
        fetch(`/api/analytics${qs}`),
        fetch(`/api/contacts${qs}`),
      ]);

      if (!analyticsRes.ok) {
        const body = await analyticsRes.json().catch(() => ({}));
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Failed to load analytics"
        );
      }

      const json: AnalyticsResponse = await analyticsRes.json();
      setData(json);

      if (contactsRes.ok) {
        const cJson = await contactsRes.json();
        const list: Array<{ within24h?: boolean }> = Array.isArray(
          cJson.contacts
        )
          ? cJson.contacts
          : [];
        setContactStats({
          total: list.length,
          active: list.filter((c) => c.within24h).length,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load analytics."
      );
    } finally {
      setLoading(false);
    }
  }, [filterAccountId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const primaryAccount = useMemo(() => {
    if (filterAccountId) {
      return accounts.find((a) => a.id === filterAccountId) || accounts[0];
    }
    return accounts[0];
  }, [accounts, filterAccountId]);

  const totals = data?.totals ?? {
    triggered: 0,
    followPrompted: 0,
    sent: 0,
    failed: 0,
    clicks: 0,
    ctrPercent: 0,
  };
  const dailyClicks = data?.dailyClicks ?? [];
  const rules = data?.rules ?? [];
  const total7DayClicks = dailyClicks.reduce((sum, p) => sum + p.clicks, 0);

  const dateRangeLabel = useMemo(() => {
    if (dailyClicks.length === 0) return "Last 7 days";
    return `${formatShortDate(dailyClicks[0].date)} – ${formatShortDate(
      dailyClicks[dailyClicks.length - 1].date
    )}`;
  }, [dailyClicks]);

  // SVG area chart geometry
  const W = 620;
  const H = 220;
  const PAD_L = 36;
  const PAD_R = 16;
  const PAD_T = 18;
  const PAD_B = 28;
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;
  const maxVal = Math.max(3, ...dailyClicks.map((p) => p.clicks));
  const yTicks = [0, Math.round(maxVal / 3), Math.round((maxVal * 2) / 3), maxVal];

  const points = dailyClicks.map((p, idx) => {
    const x =
      dailyClicks.length <= 1
        ? PAD_L + innerW / 2
        : PAD_L + (idx / (dailyClicks.length - 1)) * innerW;
    const y = PAD_T + innerH - (p.clicks / maxVal) * innerH;
    return { x, y, ...p };
  });

  const linePath =
    points.length > 0
      ? points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")
      : "";
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${PAD_T + innerH} L ${points[0].x} ${PAD_T + innerH} Z`
      : "";

  return (
    <div className="mx-auto w-full max-w-[960px] space-y-8 text-[var(--lg-text-primary)]">
      {/* Breadcrumb bar matching ManyChat Home > Insights */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
          <Link
            href="/dashboard"
            className="text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
          >
            Home
          </Link>
          <span className="text-[var(--lg-text-muted)]" aria-hidden="true">
            ›
          </span>
          <span className="font-bold text-[var(--lg-text-primary)]">
            Insights
          </span>
        </nav>

        <div className="flex items-center gap-2">
          {accounts.length > 1 && (
            <JellySelect
              ariaLabel="Filter analytics by Instagram account"
              value={filterAccountId || "ALL"}
              onChange={(v) => setFilterAccountId(v === "ALL" ? "" : v)}
              className="min-w-[160px]"
              options={[
                { value: "ALL", label: "All accounts" },
                ...accounts.map((acc) => ({
                  value: acc.id,
                  label: `@${acc.username}`,
                })),
              ]}
            />
          )}
          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="lg-jelly-btn inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold text-[var(--lg-text-primary)] transition hover:bg-[var(--lg-surface-2)] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] px-4 py-3 text-xs text-[var(--lg-negative-text)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Workspace Header */}
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-lg font-bold uppercase text-[var(--lg-text-primary)] sm:h-16 sm:w-16 sm:text-xl"
        >
          {(primaryAccount?.username || "IG").slice(0, 2)}
        </span>
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold tracking-tight text-[var(--lg-text-primary)]">
            {primaryAccount ? primaryAccount.username : "Creator Workspace"}
          </h1>
          <p className="mt-0.5 font-mono text-xs text-[var(--lg-text-muted)]">
            Account ID: {primaryAccount?.igUserId || "Not connected"}
          </p>
        </div>
      </div>

      {/* Channels Section (Dual-mode glossy card pair) */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--lg-text-primary)]">
          Channels
        </h2>
        <div className="grid gap-4 sm:flex sm:flex-wrap">
          {primaryAccount && (
            <div className="lg-squircle-inner lg-surface-card flex h-[212px] w-full flex-col justify-between p-4 sm:h-[220px] sm:w-[208px]">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white"
                >
                  <Instagram className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm font-semibold text-[var(--lg-text-primary)]">
                  Instagram
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[11px] font-bold uppercase text-[var(--lg-text-primary)]"
                >
                  {primaryAccount.username.slice(0, 2)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                    @{primaryAccount.username}
                  </p>
                  <a
                    href={`https://www.instagram.com/${primaryAccount.username.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--lg-accent-text)] hover:underline"
                  >
                    Page link
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div>
                <p className="text-[11px] text-[var(--lg-text-muted)]">
                  Contacts
                </p>
                <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[var(--lg-text-primary)]">
                  {contactStats.total}
                </p>
              </div>
            </div>
          )}

          <Link
            href="/dashboard/setup"
            className="lg-jelly-btn lg-squircle-inner flex h-[120px] w-full flex-col items-center justify-center gap-2 border border-dashed border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/40 text-xs font-semibold text-[var(--lg-text-secondary)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] sm:h-[220px] sm:w-[208px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Channel
          </Link>
        </div>
      </section>

      {/* Split Area Chart + Stacked Right Metrics Tiles */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[var(--lg-text-primary)]">
            Link Clicks &amp; Funnel
          </h2>
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--lg-text-primary)]">
            <span>{dateRangeLabel}</span>
            <Calendar
              className="h-3.5 w-3.5 text-[var(--lg-accent-text)]"
              aria-hidden="true"
            />
          </span>
        </div>

        <div className="lg-squircle-inner lg-surface-card grid overflow-hidden lg:grid-cols-12">
          {/* Left: Smooth Blue Area Chart */}
          <div className="relative p-4 sm:p-5 lg:col-span-9 lg:border-r lg:border-[var(--lg-glass-border)]">
            {loading && !data ? (
              <div className="flex h-[220px] items-center justify-center text-xs text-[var(--lg-text-muted)]">
                Loading chart...
              </div>
            ) : points.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-xs text-[var(--lg-text-muted)]">
                No click data yet. Enable link tracking on an automation.
              </div>
            ) : (
              <div className="space-y-2 overflow-x-auto">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="h-[220px] w-full min-w-[300px] overflow-visible"
                  role="img"
                  aria-label="Daily link clicks area chart for the past 7 days"
                >
                  <defs>
                    <linearGradient
                      id="mcInsightsFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#2d7ff9" stopOpacity="0.45" />
                      <stop
                        offset="100%"
                        stopColor="#2d7ff9"
                        stopOpacity="0.06"
                      />
                    </linearGradient>
                  </defs>

                  {/* Y-axis ticks & faint grid lines */}
                  {yTicks.map((tick) => {
                    const ty = PAD_T + innerH - (tick / maxVal) * innerH;
                    return (
                      <g key={tick}>
                        <line
                          x1={PAD_L}
                          x2={W - PAD_R}
                          y1={ty}
                          y2={ty}
                          stroke="currentColor"
                          strokeOpacity={0.1}
                          strokeWidth={1}
                        />
                        <text
                          x={PAD_L - 8}
                          y={ty + 4}
                          textAnchor="end"
                          fill="var(--lg-text-muted)"
                          fontSize={10}
                          fontFamily="monospace"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  <path d={areaPath} fill="url(#mcInsightsFill)" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#2d7ff9"
                    strokeWidth={2}
                  />

                  {points.map((pt, i) => (
                    <g
                      key={pt.date}
                      onMouseEnter={() => setHoverIdx(i)}
                      onMouseLeave={() => setHoverIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={hoverIdx === i ? 5 : 3.5}
                        fill="#2d7ff9"
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                      <text
                        x={pt.x}
                        y={H - 8}
                        textAnchor="middle"
                        fill="var(--lg-text-muted)"
                        fontSize={10}
                      >
                        {formatShortDate(pt.date)}
                      </text>
                      {hoverIdx === i && (
                        <g>
                          <rect
                            x={pt.x - 28}
                            y={pt.y - 30}
                            width={56}
                            height={20}
                            rx={6}
                            fill="var(--lg-surface-solid)"
                            stroke="var(--lg-glass-border)"
                          />
                          <text
                            x={pt.x}
                            y={pt.y - 16}
                            textAnchor="middle"
                            fill="var(--lg-text-primary)"
                            fontSize={10}
                            fontFamily="monospace"
                            fontWeight={600}
                          >
                            {pt.clicks} click{pt.clicks === 1 ? "" : "s"}
                          </text>
                        </g>
                      )}
                    </g>
                  ))}
                </svg>

                {total7DayClicks === 0 && (
                  <p className="text-center text-xs text-[var(--lg-text-muted)]">
                    0 link clicks recorded in the last 7 days.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right: 3 Stacked Metric Tiles */}
          <div className="divide-y divide-[var(--lg-glass-border)] border-t border-[var(--lg-glass-border)] lg:col-span-3 lg:border-t-0">
            <RightTile label="Active Contacts" value={`${contactStats.active}`} />
            <RightTile
              label="Total Sent"
              value={`${totals.sent}`}
              sub={
                totals.failed > 0
                  ? `${totals.failed} failed`
                  : `${totals.triggered} triggered`
              }
            />
            <RightTile
              label="Clicks · CTR"
              value={`${totals.clicks}`}
              sub={`${totals.ctrPercent}% CTR`}
            />
          </div>
        </div>
      </section>

      {/* Rule Funnel Breakdown */}
      <section className="lg-squircle-inner lg-surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--lg-glass-border)] px-5 py-3.5">
          <h3 className="text-sm font-bold text-[var(--lg-text-primary)]">
            Rule Funnel Breakdown
          </h3>
          <span className="font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
            {rules.length} rule{rules.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--lg-glass-border)] text-[11px] font-semibold text-[var(--lg-text-muted)]">
                <th className="px-5 py-2.5">Rule</th>
                <th className="px-4 py-2.5 text-right">Triggered</th>
                <th className="px-4 py-2.5 text-right">Follow Gate</th>
                <th className="px-4 py-2.5 text-right">Sent</th>
                <th className="px-4 py-2.5 text-right">Failed</th>
                <th className="px-4 py-2.5 text-right">Clicks</th>
                <th className="px-5 py-2.5 text-right">CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lg-glass-border)]">
              {loading && !data ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-[var(--lg-text-muted)]"
                  >
                    Loading rule funnel...
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-[var(--lg-text-muted)]"
                  >
                    No automation rules yet.
                  </td>
                </tr>
              ) : (
                rules.map((rule) => (
                  <tr
                    key={rule.ruleId}
                    className="transition-colors hover:bg-[var(--lg-surface-2)]/50"
                  >
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded-full px-2 py-0.5 font-mono text-[9px] font-bold"
                          style={
                            rule.isActive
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
                          {rule.isActive ? "LIVE" : "STOPPED"}
                        </span>
                        <Link
                          href={`/dashboard/studio?edit=${encodeURIComponent(rule.ruleId)}`}
                          className="font-semibold text-[var(--lg-text-primary)] hover:text-[var(--lg-accent-text)]"
                        >
                          {rule.name}
                        </Link>
                        <span className="rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--lg-text-muted)]">
                          {rule.triggerType}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--lg-text-primary)]">
                      {rule.triggered}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--lg-accent-text)]">
                      {rule.followPrompted}
                    </td>
                    <td
                      className="px-4 py-3 text-right font-mono tabular-nums"
                      style={{ color: "var(--lg-positive-text)" }}
                    >
                      {rule.sent}
                    </td>
                    <td
                      className="px-4 py-3 text-right font-mono tabular-nums"
                      style={
                        rule.failed > 0
                          ? {
                              color: "var(--lg-negative-text)",
                              fontWeight: 600,
                            }
                          : { color: "var(--lg-text-muted)" }
                      }
                    >
                      {rule.failed}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--lg-text-primary)]">
                      {rule.clicks}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold tabular-nums text-[var(--lg-text-primary)]">
                      {rule.ctrPercent}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function RightTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex flex-col justify-center px-5 py-5">
      <p className="text-xs font-medium text-[var(--lg-text-muted)]">{label}</p>
      <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--lg-text-primary)]">
        {value}
      </p>
      {sub && (
        <p className="mt-0.5 text-[11px] text-[var(--lg-text-muted)]">{sub}</p>
      )}
    </div>
  );
}
