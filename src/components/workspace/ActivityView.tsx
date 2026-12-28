"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Play, RefreshCw, Send } from "lucide-react";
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="heading-balance font-display text-3xl font-semibold tracking-[-0.025em] text-ink">
            Activity & Logs
          </h1>
          <p className="mt-1 text-sm text-muted">
            Inspect every triggered DM job, retry status, and raw Meta webhook
            payload.
          </p>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          className="hairline inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-hover"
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
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl bg-mint-soft px-4 py-3 text-sm font-medium text-mint"
        >
          {notice}
        </div>
      )}

      {/* Quick simulator */}
      <form
        onSubmit={handleSimulate}
        className="hairline card-shadow rounded-2xl bg-surface p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <Play className="h-4 w-4 text-cobalt" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-ink">
            Quick webhook simulator
          </h2>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-3">
            <label
              htmlFor="act-sim-account"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Account
            </label>
            <select
              id="act-sim-account"
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="hairline h-11 w-full rounded-[10px] bg-canvas/60 px-3 text-sm text-ink focus:border-cobalt"
            >
              {accounts.length === 0 && <option value="">No account</option>}
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  @{acc.username}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="act-sim-type"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Event
            </label>
            <select
              id="act-sim-type"
              value={simType}
              onChange={(e) => setSimType(e.target.value as TriggerType)}
              className="hairline h-11 w-full rounded-[10px] bg-canvas/60 px-3 text-sm text-ink focus:border-cobalt"
            >
              <option value="COMMENT">Comment</option>
              <option value="DM">DM</option>
              <option value="STORY_REPLY">Story</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="act-sim-user"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Follower
            </label>
            <input
              id="act-sim-user"
              value={simUser}
              onChange={(e) => setSimUser(e.target.value)}
              className="hairline h-11 w-full rounded-[10px] bg-canvas/60 px-3 text-sm text-ink focus:border-cobalt"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="act-sim-text"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Message text
            </label>
            <input
              id="act-sim-text"
              value={simText}
              onChange={(e) => setSimText(e.target.value)}
              className="hairline h-11 w-full rounded-[10px] bg-canvas/60 px-3 text-sm text-ink focus:border-cobalt"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={running || !selectedAccountId}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] bg-cobalt px-4 text-sm font-semibold text-white transition hover:bg-cobalt-hover disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Run test
            </button>
          </div>
        </div>
      </form>

      {/* Filterable DM jobs table */}
      <section className="hairline card-shadow overflow-hidden rounded-2xl bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] px-5 py-4">
          <h2 className="font-display text-base font-semibold text-ink">
            DM delivery jobs
          </h2>
          <div role="tablist" aria-label="Filter jobs by status" className="flex flex-wrap gap-1.5">
            {(["ALL", "SENT", "PENDING", "FAILED"] as const).map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={filter === status}
                onClick={() => setFilter(status)}
                className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition ${
                  filter === status
                    ? "bg-ink text-canvas"
                    : "bg-rail text-muted hover:text-ink"
                }`}
              >
                {status === "ALL" ? "All" : status}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] text-left text-sm">
            <thead className="border-b border-black/[0.08] bg-canvas text-xs font-medium text-muted">
              <tr>
                <th className="px-5 py-3">Follower</th>
                <th className="px-4 py-3">Trigger</th>
                <th className="px-4 py-3">Rule</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-sm text-muted"
                  >
                    No jobs match this filter yet.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((j) => (
                  <tr key={j.id} className="hover:bg-canvas/50">
                    <td className="px-5 py-3 font-medium text-ink">
                      @{j.recipientUsername || j.recipientId}
                    </td>
                    <td className="px-4 py-3">
                      <span className="mr-2 rounded bg-rail px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink">
                        {j.triggerType}
                      </span>
                      <span className="text-ink">{j.triggerText}</span>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {j.rule?.name || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          j.status === "SENT"
                            ? "bg-mint-soft text-mint"
                            : j.status === "PENDING"
                              ? "bg-[#FEF3C7] text-[#92400E]"
                              : "bg-[#FEE2E2] text-[#991B1B]"
                        }`}
                      >
                        {j.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-muted">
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
      <section className="hairline card-shadow rounded-2xl bg-surface p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-ink">
            Incoming webhook logs
          </h2>
          <span className="font-mono text-xs tabular-nums text-muted">
            {webhooks.length}
          </span>
        </div>
        {webhooks.length === 0 ? (
          <p className="text-sm text-muted">No webhook events logged yet.</p>
        ) : (
          <ul className="divide-y divide-black/[0.06]">
            {webhooks.map((w) => (
              <li
                key={w.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <span className="mr-2 font-mono font-semibold text-cobalt">
                    {w.eventType}
                  </span>
                  <span className="text-ink">{w.summary}</span>
                </div>
                <span className="font-mono tabular-nums text-muted">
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
