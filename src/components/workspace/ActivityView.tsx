"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Play, RefreshCw, Send } from "lucide-react";
import JellyTabs from "@/components/ui/JellyTabs";
import JellySelect from "@/components/ui/JellySelect";
import type { DmJobItem, IgAccount, TriggerType, WebhookLogItem } from "./types";

type StatusFilter = "ALL" | "SENT" | "PENDING" | "FAILED";

export default function ActivityView() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [jobs, setJobs] = useState<DmJobItem[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookLogItem[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [simType, setSimType] = useState<TriggerType>("COMMENT");
  const [simUser, setSimUser] = useState("alex_creator");
  const [simText, setSimText] = useState("Please send me the link!");
  const [running, setRunning] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, logsRes] = await Promise.all([
        fetch("/api/accounts"),
        fetch("/api/logs"),
      ]);
      if (accRes.status === 401 || logsRes.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }
      if (accRes.ok) {
        const d = await accRes.json();
        const list: IgAccount[] = d.accounts || [];
        setAccounts(list);
        setSelectedAccountId((prev) => prev || list[0]?.id || "");
      }
      if (logsRes.ok) {
        const d = await logsRes.json();
        setJobs(d.jobs || []);
        setWebhooks(d.webhooks || []);
      }
    } catch {
      setError("Failed to load activity logs.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!selectedAccountId) {
      setError("Add a Demo Account or connect Instagram in Reel Studio first.");
      return;
    }

    setRunning(true);
    try {
      const res = await fetch("/api/webhook/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          triggerType: simType,
          username: simUser,
          text: simText,
        }),
      });
      const data = await res.json();
      if (data.matched) {
        setNotice(`Matched rule — simulated DM status: ${data.status}.`);
      } else {
        setError("No active rule matched that input.");
      }
      await loadLogs();
    } finally {
      setRunning(false);
    }
  };

  const filteredJobs =
    filter === "ALL" ? jobs : jobs.filter((j) => j.status === filter);

  return (
    <div className="space-y-6 text-[var(--lg-text-primary)]">
      <div className="flex flex-wrap items-end justify-between gap-3 md:flex-nowrap md:items-center">
        <div className="min-w-0 flex-1">
          <h1 className="heading-balance font-display text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
            Activity &amp; Logs
          </h1>
          <p className="mt-1 text-xs text-[var(--lg-text-secondary)] sm:text-sm">
            Inspect every triggered DM job, retry status, and incoming event
            log.
          </p>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-4 font-mono text-xs font-bold uppercase text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100] md:min-h-[40px]"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[var(--lg-negative-bg)] px-4 py-3 text-sm text-[var(--lg-negative-text)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: "var(--lg-positive-bg)",
            color: "var(--lg-positive-text)",
          }}
        >
          {notice}
        </div>
      )}

      {/* Quick simulator */}
      <form
        onSubmit={handleSimulate}
        className="lg-squircle-inner lg-surface-card p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <Play
            className="h-4 w-4 text-[var(--lg-accent-text)]"
            aria-hidden="true"
          />
          <h2 className="font-display text-base font-semibold">
            Quick webhook simulator
          </h2>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-3">
            <label
              htmlFor="act-sim-account"
              className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
            >
              Account
            </label>
            <JellySelect
              id="act-sim-account"
              value={selectedAccountId}
              onChange={setSelectedAccountId}
              placeholder="No account"
              disabled={accounts.length === 0}
              triggerClassName="bg-[var(--lg-surface-2)] font-normal"
              options={accounts.map((acc) => ({
                value: acc.id,
                label: `@${acc.username}`,
              }))}
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="act-sim-type"
              className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
            >
              Event
            </label>
            <JellySelect
              id="act-sim-type"
              value={simType}
              onChange={(v) => setSimType(v as TriggerType)}
              triggerClassName="bg-[var(--lg-surface-2)] font-normal"
              options={[
                { value: "COMMENT", label: "Comment" },
                { value: "DM", label: "DM" },
                { value: "STORY_REPLY", label: "Story" },
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="act-sim-user"
              className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
            >
              Follower
            </label>
            <input
              id="act-sim-user"
              value={simUser}
              onChange={(e) => setSimUser(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="act-sim-text"
              className="mb-1 block text-xs font-semibold text-[var(--lg-text-secondary)]"
            >
              Message text
            </label>
            <input
              id="act-sim-text"
              value={simText}
              onChange={(e) => setSimText(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-text)]"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={running || !selectedAccountId}
              className="lg-prominent inline-flex h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 font-mono text-xs font-bold uppercase tracking-[0.04em] disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Run test
            </button>
          </div>
        </div>
      </form>

      {/* Filterable DM jobs table */}
      <section className="lg-squircle-inner lg-surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] px-5 py-4">
          <h2 className="font-display text-base font-semibold">
            DM delivery jobs
          </h2>
          <JellyTabs<StatusFilter>
            ariaLabel="Filter jobs by status"
            value={filter}
            onChange={setFilter}
            size="sm"
            variant="ink"
            items={[
              { value: "ALL", label: "All" },
              { value: "SENT", label: "SENT" },
              { value: "PENDING", label: "PENDING" },
              { value: "FAILED", label: "FAILED" },
            ]}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] text-left text-sm">
            <thead className="border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-xs font-medium text-[var(--lg-text-muted)]">
              <tr>
                <th className="px-5 py-3">Follower</th>
                <th className="px-4 py-3">Trigger</th>
                <th className="px-4 py-3">Rule</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lg-glass-border)]">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-sm text-[var(--lg-text-muted)]"
                  >
                    No jobs match this filter yet.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((j) => (
                  <tr key={j.id}>
                    <td className="px-5 py-3 font-medium">
                      @{j.recipientUsername || j.recipientId}
                    </td>
                    <td className="px-4 py-3">
                      <span className="mr-2 rounded bg-[var(--lg-surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--lg-text-muted)]">
                        {j.triggerType}
                      </span>
                      <span>{j.triggerText}</span>
                    </td>
                    <td className="px-4 py-3 text-[var(--lg-text-muted)]">
                      {j.rule?.name || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        style={
                          j.status === "SENT"
                            ? {
                                backgroundColor: "var(--lg-positive-bg)",
                                color: "var(--lg-positive-text)",
                              }
                            : j.status === "FAILED"
                              ? {
                                  backgroundColor: "var(--lg-negative-bg)",
                                  color: "var(--lg-negative-text)",
                                }
                              : {
                                  backgroundColor: "var(--lg-surface-2)",
                                  color: "var(--lg-text-secondary)",
                                }
                        }
                      >
                        {j.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
                      {new Date(j.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Webhook log feed */}
      <section className="lg-squircle-inner lg-surface-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">
            Incoming webhook logs
          </h2>
          <span className="font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
            {webhooks.length}
          </span>
        </div>
        {webhooks.length === 0 ? (
          <p className="text-sm text-[var(--lg-text-muted)]">
            No webhook events logged yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--lg-glass-border)]">
            {webhooks.map((w) => (
              <li
                key={w.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <span className="mr-2 font-mono font-semibold text-[var(--lg-accent-text)]">
                    {w.eventType}
                  </span>
                  <span>{w.summary}</span>
                </div>
                <span className="font-mono tabular-nums text-[var(--lg-text-muted)]">
                  {new Date(w.createdAt).toLocaleTimeString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
