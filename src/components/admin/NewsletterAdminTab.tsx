"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";

interface SubscriberRow {
  id: string;
  email: string;
  name: string;
  source: string;
  status: string;
  createdAt: string;
}

interface NewsletterStats {
  total: number;
  subscribed: number;
  unsubscribed: number;
  footer: number;
  onboarding: number;
}

export default function NewsletterAdminTab({
  adminEmail,
  availableTemplates,
  onOpenEmailStudio,
}: {
  adminEmail: string;
  availableTemplates: Array<{ slug: string; name: string }>;
  onOpenEmailStudio: (slug: string) => void;
}) {
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [stats, setStats] = useState<NewsletterStats>({
    total: 0,
    subscribed: 0,
    unsubscribed: 0,
    footer: 0,
    onboarding: 0,
  });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "footer" | "onboarding">("all");
  const [addEmail, setAddEmail] = useState("");
  const [addName, setAddName] = useState("");
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Broadcast composer state
  const [audience, setAudience] = useState<"all" | "footer" | "onboarding" | "test">("test");
  const [templateSlug, setTemplateSlug] = useState<string>("marketing");
  const [subject, setSubject] = useState("");
  const [headerTitle, setHeaderTitle] = useState("");
  const [body, setBody] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [sending, setSending] = useState(false);

  const loadSubscribers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/newsletter", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ type: "err", text: data?.error || "Failed to load subscribers." });
        return;
      }
      setSubscribers(data.subscribers || []);
      if (data.stats) setStats(data.stats);
    } catch {
      setNotice({ type: "err", text: "Network error loading subscribers." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubscribers();
  }, [loadSubscribers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscribers.filter((s) => {
      if (sourceFilter !== "all" && s.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        s.email.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.source.toLowerCase().includes(q)
      );
    });
  }, [subscribers, search, sourceFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addEmail.trim() || adding) return;
    setAdding(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: addEmail.trim(),
          name: addName.trim(),
          source: "admin",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ type: "err", text: data?.error || "Could not add subscriber." });
        return;
      }
      setAddEmail("");
      setAddName("");
      setNotice({ type: "ok", text: data?.message || "Subscriber added." });
      await loadSubscribers();
    } catch {
      setNotice({ type: "err", text: "Network error adding subscriber." });
    } finally {
      setAdding(false);
    }
  };

  const handleToggleStatus = async (row: SubscriberRow) => {
    setBusyId(row.id);
    setNotice(null);
    const nextStatus = row.status === "subscribed" ? "unsubscribed" : "subscribed";
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ type: "err", text: data?.error || "Update failed." });
        return;
      }
      setNotice({ type: "ok", text: data?.message || "Status updated." });
      await loadSubscribers();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (row: SubscriberRow) => {
    setBusyId(row.id);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ type: "err", text: data?.error || "Delete failed." });
        return;
      }
      setNotice({ type: "ok", text: `Deleted ${row.email}.` });
      await loadSubscribers();
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const header = "email,name,source,status,createdAt";
    const lines = filtered.map((s) =>
      [s.email, s.name, s.source, s.status, s.createdAt]
        .map((v) => `"${String(v || "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cylrcdm-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/newsletter/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience,
          testEmail: adminEmail,
          templateSlug,
          ...(subject.trim() ? { subject: subject.trim() } : {}),
          ...(headerTitle.trim() ? { headerTitle: headerTitle.trim() } : {}),
          ...(body.trim() ? { body: body.trim() } : {}),
          ...(ctaLabel.trim() ? { ctaLabel: ctaLabel.trim() } : {}),
          ...(ctaUrl.trim() ? { ctaUrl: ctaUrl.trim() } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ type: "err", text: data?.error || "Broadcast failed." });
        return;
      }
      setNotice({ type: "ok", text: data?.message || "Broadcast sent." });
    } catch {
      setNotice({ type: "err", text: "Network error sending broadcast." });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Newsletter
          </h1>
          <p className="text-xs text-[var(--lg-text-muted)]">
            Manage footer subscribers, onboarded users, custom welcome templates, and broadcasts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenEmailStudio("newsletter-welcome")}
            className="lg-jelly-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Subscriber Email
          </button>
          <button
            type="button"
            onClick={() => onOpenEmailStudio("welcome")}
            className="lg-jelly-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Onboarding Email
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="lg-jelly-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {notice && (
        <div
          role={notice.type === "err" ? "alert" : "status"}
          className="rounded-2xl border border-[var(--lg-glass-border)] px-4 py-2.5 text-xs font-medium"
          style={
            notice.type === "ok"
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
          {notice.text}
        </div>
      )}

      {/* Stats Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total", value: stats.total },
          { label: "Subscribed", value: stats.subscribed },
          { label: "Footer Signups", value: stats.footer },
          { label: "Onboarding Users", value: stats.onboarding },
        ].map((item) => (
          <div
            key={item.label}
            className="lg-squircle-inner lg-surface-card p-4"
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
              {item.label}
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Broadcast Composer */}
      <form
        onSubmit={handleSendBroadcast}
        className="lg-squircle-inner lg-surface-card space-y-4 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">Send Newsletter Broadcast</h2>
            <p className="text-xs text-[var(--lg-text-muted)]">
              Leave subject/body blank to send your saved Email Studio template as-is.
            </p>
          </div>
          <span className="rounded-full bg-[var(--lg-surface-2)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--lg-text-muted)]">
            Test sends to {adminEmail}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs font-semibold">Audience</label>
            <JellySelect
              value={audience}
              onChange={(v) =>
                setAudience(v as "all" | "footer" | "onboarding" | "test")
              }
              options={[
                { value: "test", label: `Test Only (${adminEmail})` },
                { value: "all", label: `All Subscribed (${stats.subscribed})` },
                { value: "footer", label: `Footer Subscribers (${stats.footer})` },
                { value: "onboarding", label: `Onboarding Users (${stats.onboarding})` },
              ]}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">Base Email Template</label>
            <JellySelect
              value={templateSlug}
              onChange={(v) => setTemplateSlug(v)}
              options={
                availableTemplates.length > 0
                  ? availableTemplates.map((t) => ({
                      value: t.slug,
                      label: t.name,
                    }))
                  : [
                      { value: "marketing", label: "Marketing / Announcement" },
                      { value: "newsletter-welcome", label: "Newsletter Welcome" },
                      { value: "welcome", label: "Onboarding Welcome" },
                    ]
              }
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Custom subject (optional — overrides template)"
            className="h-11 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
          />
          <input
            type="text"
            value={headerTitle}
            onChange={(e) => setHeaderTitle(e.target.value)}
            placeholder="Custom header title (optional)"
            className="h-11 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
          />
        </div>

        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Custom message body (optional — supports {{name}} and blank-line paragraphs)"
          className="w-full rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 py-3 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="CTA label (optional)"
            className="h-11 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
          />
          <input
            type="url"
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            placeholder="https://... CTA URL (optional)"
            className="h-11 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lg-text-primary)]"
          />
          <button
            type="submit"
            disabled={sending}
            className="lg-prominent inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-xs font-semibold disabled:opacity-60"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            {sending
              ? "Sending..."
              : audience === "test"
                ? "Send Test Email"
                : "Send Broadcast"}
          </button>
        </div>
      </form>

      {/* Subscriber List */}
      <div className="lg-squircle-inner lg-surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] p-4">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subscribers..."
              className="h-10 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] pl-9 pr-4 text-xs focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <JellySelect
              value={sourceFilter}
              onChange={(v) =>
                setSourceFilter(v as "all" | "footer" | "onboarding")
              }
              options={[
                { value: "all", label: "All Sources" },
                { value: "footer", label: "Footer" },
                { value: "onboarding", label: "Onboarding" },
              ]}
            />
            <button
              type="button"
              onClick={() => void loadSubscribers()}
              aria-label="Refresh subscribers"
              className="lg-jelly-btn flex h-10 w-10 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Quick add row */}
        <form
          onSubmit={handleAdd}
          className="flex flex-wrap items-center gap-2 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/50 p-3.5"
        >
          <input
            type="email"
            required
            value={addEmail}
            onChange={(e) => setAddEmail(e.target.value)}
            placeholder="Add email manually..."
            className="h-10 min-w-[200px] flex-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-xs focus:outline-none"
          />
          <input
            type="text"
            value={addName}
            onChange={(e) => setAddName(e.target.value)}
            placeholder="Name (optional)"
            className="h-10 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-xs focus:outline-none sm:w-44"
          />
          <button
            type="submit"
            disabled={adding}
            className="lg-jelly-btn inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0f0f0f] px-4 text-xs font-semibold text-white disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </form>

        {loading && subscribers.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
            Loading subscribers...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
            No subscribers found yet.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--lg-glass-border)]">
            {filtered.map((row) => (
              <li
                key={row.id}
                className="flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold">{row.email}</p>
                    <span className="rounded-full bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--lg-text-muted)]">
                      {row.source}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                      style={
                        row.status === "subscribed"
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
                      {row.status}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--lg-text-muted)]">
                    {row.name || "No name"} ·{" "}
                    {new Date(row.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === row.id}
                    onClick={() => void handleToggleStatus(row)}
                    className="lg-jelly-btn inline-flex min-h-[36px] items-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold disabled:opacity-50"
                  >
                    {row.status === "subscribed" ? "Unsubscribe" : "Resubscribe"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === row.id}
                    onClick={() => void handleDelete(row)}
                    aria-label={`Delete ${row.email}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] text-[var(--lg-negative-text)] disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
