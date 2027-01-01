"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Loader2,
  Mail,
  Monitor,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import JellyTabs from "@/components/ui/JellyTabs";
import {
  EMAIL_TEMPLATE_PRESETS,
  type EmailTemplateStyle,
} from "@/lib/emailTemplates";
import {
  DEFAULT_SYSTEM_EMAIL_TEMPLATES,
  renderSystemEmail,
  SYSTEM_EMAIL_SAMPLE_VARS,
  SYSTEM_EMAIL_SLUGS,
  type SystemEmailSlug,
  type SystemEmailTemplateDto,
} from "@/lib/systemEmails";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  accountCount: number;
  createdAt: string;
}

interface AdminStats {
  userCount: number;
  accountCount: number;
  ruleCount: number;
  sentDmCount: number;
  pendingDmCount: number;
}

export default function AdminPortalView({
  adminEmail,
  adminName,
}: {
  adminEmail: string;
  adminName: string;
}) {
  const [tab, setTab] = useState<"overview" | "emails">("emails");
  const [stats, setStats] = useState<AdminStats>({
    userCount: 0,
    accountCount: 0,
    ruleCount: 0,
    sentDmCount: 0,
    pendingDmCount: 0,
  });
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [loadingOverview, setLoadingOverview] = useState(true);

  const [templates, setTemplates] = useState<
    Record<SystemEmailSlug, SystemEmailTemplateDto>
  >({ ...DEFAULT_SYSTEM_EMAIL_TEMPLATES });
  const [activeSlug, setActiveSlug] =
    useState<SystemEmailSlug>("verify-email");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState(adminEmail);
  const [notice, setNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadData = async () => {
    setLoadingOverview(true);
    try {
      const [ovRes, tplRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/email-templates"),
      ]);
      if (ovRes.ok) {
        const ov = await ovRes.json();
        if (ov.stats) setStats(ov.stats);
        if (Array.isArray(ov.users)) setUsers(ov.users);
      }
      if (tplRes.ok) {
        const td = await tplRes.json();
        if (Array.isArray(td.templates)) {
          const next = { ...DEFAULT_SYSTEM_EMAIL_TEMPLATES };
          for (const t of td.templates as SystemEmailTemplateDto[]) {
            next[t.slug] = t;
          }
          setTemplates(next);
        }
      }
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const current = templates[activeSlug];

  const updateCurrent = (patch: Partial<SystemEmailTemplateDto>) => {
    setTemplates((prev) => ({
      ...prev,
      [activeSlug]: { ...prev[activeSlug], ...patch },
    }));
  };

  const renderedPreview = useMemo(
    () =>
      renderSystemEmail(current, SYSTEM_EMAIL_SAMPLE_VARS, { preview: true }),
    [current]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const handleSaveTemplate = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/email-templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(current),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({
          type: "err",
          text:
            typeof data.error === "string"
              ? data.error
              : "Could not save template. Run prisma db push if the table is new.",
        });
        return;
      }
      if (data.template) {
        setTemplates((prev) => ({
          ...prev,
          [activeSlug]: data.template,
        }));
      }
      setNotice({
        type: "ok",
        text: `Saved "${current.name}" template.`,
      });
    } catch {
      setNotice({ type: "err", text: "Network error while saving template." });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/email-templates/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...current, toEmail: testEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({
          type: "err",
          text: data.error || "Could not send test email.",
        });
        return;
      }
      setNotice({
        type: "ok",
        text: data.message || `Test email sent to ${testEmail}.`,
      });
    } catch {
      setNotice({ type: "err", text: "Network error sending test email." });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      data-theme="light"
      className="lg-page lg-ambient min-h-[100dvh] text-[var(--lg-text-primary)]"
    >
      {/* Compact single-row Admin Top Bar */}
      <header className="lg-clear-glass sticky top-0 z-30 flex min-h-[58px] items-center justify-between gap-3 border-x-0 border-t-0 px-4 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandLogo size={30} priority className="rounded-full" />
          <span className="truncate font-display text-sm font-bold tracking-tight">
            cylrcDM
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0f0f0f] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#fff100]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Admin
          </span>
        </div>

        <JellyTabs<"emails" | "overview">
          ariaLabel="Admin sections"
          value={tab}
          onChange={setTab}
          size="sm"
          variant="light"
          items={[
            { value: "emails", label: "Email Studio" },
            { value: "overview", label: "Users & Stats" },
          ]}
        />

        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          <span className="truncate font-mono text-[11px] text-[var(--lg-text-muted)]">
            {adminName} · {adminEmail}
          </span>
          <Link
            href="/dashboard"
            className="lg-jelly-btn inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold"
          >
            Open App
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] space-y-5 px-4 py-6 sm:px-6">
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

        {tab === "overview" ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  Platform Overview
                </h1>
                <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                  Live account counts and registered creators.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadData()}
                className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-4 text-xs font-semibold"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingOverview ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                Refresh
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: "Users", value: stats.userCount },
                { label: "Linked Channels", value: stats.accountCount },
                { label: "Automations", value: stats.ruleCount },
                { label: "DMs Sent", value: stats.sentDmCount },
                { label: "Queued Jobs", value: stats.pendingDmCount },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="lg-squircle-inner lg-surface-card p-4"
                >
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <section className="lg-squircle-inner lg-surface-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[var(--lg-text-muted)]" />
                  <h2 className="text-sm font-bold">
                    Registered Users ({filteredUsers.length})
                  </h2>
                </div>
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  aria-label="Search users"
                  className="h-9 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs sm:w-64 focus:outline-none"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--lg-glass-border)] font-mono text-[10px] uppercase text-[var(--lg-text-muted)]">
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Email</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3 text-right">Channels</th>
                      <th className="px-5 py-3 text-right">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--lg-glass-border)]">
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="px-5 py-3 font-semibold">{u.name}</td>
                        <td className="px-5 py-3 font-mono text-[var(--lg-text-muted)]">
                          {u.email}
                        </td>
                        <td className="px-5 py-3">
                          <span className="rounded-full bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-mono tabular-nums">
                          {u.accountCount}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-[var(--lg-text-muted)]">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  System Email Studio
                </h1>
                <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                  Customize OTP, password reset, welcome, and marketing emails
                  with live preview. Variables:{" "}
                  <code className="font-mono">{"{{name}}"}</code>,{" "}
                  <code className="font-mono">{"{{code}}"}</code>,{" "}
                  <code className="font-mono">{"{{url}}"}</code>,{" "}
                  <code className="font-mono">{"{{email}}"}</code>
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveTemplate()}
                className="lg-prominent inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-xs font-semibold disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                {saving ? "Saving..." : "Save Template"}
              </button>
            </div>

            {/* Template Selector Pills */}
            <div className="flex flex-wrap gap-2">
              {SYSTEM_EMAIL_SLUGS.map((slug) => {
                const tpl = templates[slug];
                const active = slug === activeSlug;
                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => {
                      setActiveSlug(slug);
                      setNotice(null);
                    }}
                    className={`lg-jelly-btn inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-xs font-semibold transition ${
                      active
                        ? "border-[#0f0f0f] bg-[#0f0f0f] text-[#fff100]"
                        : "border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-[var(--lg-text-primary)] hover:bg-[var(--lg-surface-2)]"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    {tpl.name}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              {/* Editor Column */}
              <section className="lg-squircle-inner lg-surface-card space-y-4 p-5 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold">{current.name}</h2>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={current.useRawHtml}
                      onChange={(e) =>
                        updateCurrent({ useRawHtml: e.target.checked })
                      }
                      className="h-3.5 w-3.5 accent-[#0f0f0f]"
                    />
                    Raw HTML
                  </label>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="admin-email-subject"
                    className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                  >
                    Subject Line
                  </label>
                  <input
                    id="admin-email-subject"
                    value={current.subject}
                    onChange={(e) => updateCurrent({ subject: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs focus:outline-none"
                  />
                </div>

                {current.useRawHtml ? (
                  <div className="space-y-1">
                    <label
                      htmlFor="admin-email-html"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Custom HTML Body
                    </label>
                    <textarea
                      id="admin-email-html"
                      rows={12}
                      value={current.htmlBody}
                      onChange={(e) =>
                        updateCurrent({ htmlBody: e.target.value })
                      }
                      placeholder="<!doctype html><html>...</html>"
                      className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3 font-mono text-[11px] focus:outline-none"
                    />
                  </div>
                ) : (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label
                          htmlFor="admin-email-style"
                          className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                        >
                          Layout Preset
                        </label>
                        <select
                          id="admin-email-style"
                          value={current.templateStyle}
                          onChange={(e) =>
                            updateCurrent({
                              templateStyle: e.target
                                .value as EmailTemplateStyle,
                            })
                          }
                          className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs focus:outline-none"
                        >
                          {EMAIL_TEMPLATE_PRESETS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="admin-email-color"
                          className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                        >
                          Brand Color
                        </label>
                        <div className="flex h-10 items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2.5">
                          <input
                            id="admin-email-color"
                            type="color"
                            value={current.brandColor}
                            onChange={(e) =>
                              updateCurrent({ brandColor: e.target.value })
                            }
                            className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                          />
                          <span className="font-mono text-xs">
                            {current.brandColor}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="admin-email-header"
                        className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                      >
                        Header Title
                      </label>
                      <input
                        id="admin-email-header"
                        value={current.headerTitle}
                        onChange={(e) =>
                          updateCurrent({ headerTitle: e.target.value })
                        }
                        className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="admin-email-body"
                        className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                      >
                        Message Body
                      </label>
                      <textarea
                        id="admin-email-body"
                        rows={6}
                        value={current.body}
                        onChange={(e) =>
                          updateCurrent({ body: e.target.value })
                        }
                        className="w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3 text-xs leading-relaxed focus:outline-none"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label
                          htmlFor="admin-email-cta-label"
                          className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                        >
                          Button Label
                        </label>
                        <input
                          id="admin-email-cta-label"
                          value={current.ctaLabel}
                          onChange={(e) =>
                            updateCurrent({ ctaLabel: e.target.value })
                          }
                          className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="admin-email-cta-url"
                          className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                        >
                          Button URL
                        </label>
                        <input
                          id="admin-email-cta-url"
                          value={current.ctaUrl}
                          onChange={(e) =>
                            updateCurrent({ ctaUrl: e.target.value })
                          }
                          className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-[11px] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="admin-email-footer"
                        className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                      >
                        Footer Text
                      </label>
                      <input
                        id="admin-email-footer"
                        value={current.footerText}
                        onChange={(e) =>
                          updateCurrent({ footerText: e.target.value })
                        }
                        className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {/* Send Test Email */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--lg-glass-border)] pt-4">
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="you@cylrc.in"
                    aria-label="Test recipient email"
                    className="h-10 min-w-0 flex-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={testing || !testEmail.trim()}
                    onClick={() => void handleSendTest()}
                    className="lg-jelly-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-4 text-xs font-semibold hover:bg-[#fff100] disabled:opacity-50"
                  >
                    {testing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    {testing ? "Sending..." : "Send Test"}
                  </button>
                </div>
              </section>

              {/* Live Sandboxed Preview Column */}
              <section className="lg-squircle-inner lg-surface-card flex flex-col overflow-hidden lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lg-glass-border)] px-5 py-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                      Live Preview
                    </p>
                    <p className="truncate text-xs font-semibold">
                      Subject: {renderedPreview.subject}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-1">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      aria-label="Desktop email preview"
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition ${
                        previewDevice === "desktop"
                          ? "bg-[#0f0f0f] text-[#fff100]"
                          : "text-[var(--lg-text-muted)]"
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      aria-label="Mobile email preview"
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition ${
                        previewDevice === "mobile"
                          ? "bg-[#0f0f0f] text-[#fff100]"
                          : "text-[var(--lg-text-muted)]"
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 items-start justify-center bg-[#f2efea] p-4 sm:p-6">
                  <iframe
                    title="Email template preview"
                    sandbox=""
                    srcDoc={renderedPreview.html}
                    className={`min-h-[540px] rounded-2xl border border-[#0f0f0f]/12 bg-white shadow-sm transition-all ${
                      previewDevice === "mobile" ? "w-[360px]" : "w-full"
                    }`}
                  />
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
