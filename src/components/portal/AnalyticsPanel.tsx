"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, BarChart3, MousePointerClick, RefreshCw, Send, Zap } from "lucide-react";
import type { AnalyticsResponse } from "./types";

function formatShortDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatTriggerLabel(triggerType: string): string {
  return triggerType.replace(/_/g, " ");
}

export default function AnalyticsPanel({
  selectedAccountId,
  accounts = [],
}: {
  selectedAccountId?: string;
  accounts?: Array<{ id: string; username: string }>;
}) {
  const [filterAccountId, setFilterAccountId] = useState<string>(
    selectedAccountId || ""
  );
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      const res = await fetch(`/api/analytics${qs}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Failed to load analytics"
        );
      }
      const json: AnalyticsResponse = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, [filterAccountId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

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
  const maxDailyClicks = Math.max(
    1,
    ...dailyClicks.map((point) => point.clicks)
  );
  const total7DayClicks = dailyClicks.reduce((sum, p) => sum + p.clicks, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-ink">
            Funnel &amp; link performance
          </h2>
          <p className="text-sm text-muted">
            Track rule triggers, deliveries, and 7-day click-through activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {accounts.length > 0 && (
            <select
              aria-label="Filter analytics by Instagram account"
              value={filterAccountId}
              onChange={(e) => setFilterAccountId(e.target.value)}
              className="hairline-border h-11 rounded-[10px] bg-surface px-3 text-xs font-medium text-ink"
            >
              <option value="">All accounts</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  @{acc.username}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="hairline-border inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-surface px-3.5 text-xs font-semibold text-ink transition hover:bg-sidebar disabled:opacity-60"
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
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI summary cards */}
      <section
        aria-label="Analytics summary"
        className="hairline-border card-elevation grid grid-cols-2 overflow-hidden rounded-2xl bg-surface lg:grid-cols-4"
      >
        <KpiCell
          label="Triggered"
          value={String(totals.triggered)}
          hint={`${totals.followPrompted} in follow gate`}
          icon={<Zap className="h-4 w-4 text-muted" aria-hidden="true" />}
          className="border-b border-r border-black/[0.08] lg:border-b-0"
        />
        <KpiCell
          label="Sent"
          value={String(totals.sent)}
          hint={totals.failed > 0 ? `${totals.failed} failed` : "0 failed"}
          icon={<Send className="h-4 w-4 text-[#166534]" aria-hidden="true" />}
          valueClassName="text-[#166534]"
          className="border-b border-black/[0.08] lg:border-b-0 lg:border-r"
        />
        <KpiCell
          label="Clicked"
          value={String(totals.clicks)}
          hint={`${total7DayClicks} in last 7 days`}
          icon={
            <MousePointerClick
              className="h-4 w-4 text-[#1D4ED8]"
              aria-hidden="true"
            />
          }
          valueClassName="text-[#1D4ED8]"
          className="border-r border-black/[0.08]"
        />
        <KpiCell
          label="CTR"
          value={`${totals.ctrPercent}%`}
          hint="Clicks per trigger"
          icon={<BarChart3 className="h-4 w-4 text-muted" aria-hidden="true" />}
        />
      </section>

      {/* 7-day click chart */}
      <section
        aria-label="7-day daily link clicks"
        className="hairline-border card-elevation rounded-2xl bg-surface p-5 sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Daily link clicks (last 7 days)
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              UTC daily totals recorded from tracked redirect links.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-ink">
            {total7DayClicks} clicks
          </span>
        </div>

        {loading && !data ? (
          <div className="flex h-[180px] items-center justify-center text-sm text-muted">
            Loading chart...
          </div>
        ) : dailyClicks.length === 0 ? (
          <div className="flex h-[180px] items-center justify-center text-sm text-muted">
            No click data yet.
          </div>
        ) : (
          <div className="relative pt-2">
            <ul
              role="list"
              aria-label="Clicks by day for the past 7 days"
              className="grid h-[180px] grid-cols-7 items-end gap-2 border-b border-black/[0.1] pb-2 sm:gap-4"
            >
              {dailyClicks.map((point) => {
                const pct =
                  point.clicks > 0
                    ? Math.max(8, Math.round((point.clicks / maxDailyClicks) * 100))
                    : 0;
                const label = formatShortDate(point.date);
                return (
                  <li
                    key={point.date}
                    className="flex h-full flex-col items-center justify-end gap-1.5"
                    title={`${label}: ${point.clicks} click${point.clicks === 1 ? "" : "s"}`}
                  >
                    <span className="font-mono text-xs font-semibold tabular-nums text-ink">
                      {point.clicks}
                    </span>
                    <div className="flex h-full w-full max-w-[44px] items-end rounded-t-md bg-sidebar/70">
                      {point.clicks > 0 ? (
                        <div
                          className="w-full rounded-t-md bg-[#1D4ED8] transition-[height] duration-300"
                          style={{ height: `${pct}%` }}
                          aria-hidden="true"
                        />
                      ) : (
                        <div
                          className="h-[2px] w-full bg-black/[0.12]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-2 grid grid-cols-7 gap-2 text-center sm:gap-4">
              {dailyClicks.map((point) => (
                <span
                  key={point.date}
                  className="truncate text-[11px] font-medium tabular-nums text-muted"
                >
                  {formatShortDate(point.date)}
                </span>
              ))}
            </div>
            {total7DayClicks === 0 && (
              <p className="mt-3 text-center text-xs text-muted">
                No link clicks recorded in the past 7 days. Enable link tracking on an automation to populate this chart.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Rule funnel table */}
      <section className="hairline-border card-elevation overflow-hidden rounded-2xl bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.08] px-5 py-4">
          <h3 className="text-sm font-semibold text-ink">Rule funnel breakdown</h3>
          <span className="font-mono text-xs tabular-nums text-muted">
            {rules.length} rule{rules.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-black/[0.08] bg-canvas text-xs font-medium text-muted">
              <tr>
                <th className="px-5 py-3">Rule</th>
                <th className="px-4 py-3 text-right">Triggered</th>
                <th className="px-4 py-3 text-right">Follow gate</th>
                <th className="px-4 py-3 text-right">Sent</th>
                <th className="px-4 py-3 text-right">Failed</th>
                <th className="px-4 py-3 text-right">Clicks</th>
                <th className="px-5 py-3 text-right">CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {loading && !data ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-sm text-muted"
                  >
                    Loading rule funnel...
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-sm text-muted"
                  >
                    No automation rules found for this selection.
                  </td>
                </tr>
              ) : (
                rules.map((rule) => (
                  <tr key={rule.ruleId} className="hover:bg-canvas/50">
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink">{rule.name}</span>
                        <span className="rounded bg-sidebar px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted">
                          {formatTriggerLabel(rule.triggerType)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            rule.isActive
                              ? "bg-[#DCFCE7] text-[#166534]"
                              : "bg-sidebar text-muted"
                          }`}
                        >
                          {rule.isActive ? "Active" : "Paused"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-ink">
                      {rule.triggered}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#1D4ED8]">
                      {rule.followPrompted}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#166534]">
                      {rule.sent}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono tabular-nums ${
                        rule.failed > 0 ? "font-semibold text-[#991B1B]" : "text-muted"
                      }`}
                    >
                      {rule.failed}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-ink">
                      {rule.clicks}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums text-ink">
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

function KpiCell({
  label,
  value,
  hint,
  icon,
  valueClassName = "text-ink",
  className = "",
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  valueClassName?: string;
  className?: string;
}) {
  return (
    <div className={`px-5 py-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        {icon}
      </div>
      <p
        className={`mt-1.5 text-3xl font-semibold leading-none tracking-[-0.025em] tabular-nums ${valueClassName}`}
      >
        {value}
      </p>
      <p className="mt-1.5 text-[11px] text-muted">{hint}</p>
    </div>
  );
}
