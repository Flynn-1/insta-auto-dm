"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Database,
  ExternalLink,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Newspaper,
  Plus,
  RefreshCw,
  Send,
  Settings2,
  Shield,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
  X,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import LiquidGlassFilter from "@/components/landing/LiquidGlassFilter";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import JellyTabs from "@/components/ui/JellyTabs";
import AnnouncementBanner from "@/components/marketing/AnnouncementBanner";
import NewsletterAdminTab from "./NewsletterAdminTab";
import EmailFlowCanvas from "./EmailFlowCanvas";
import EmailAutomationsList from "./EmailAutomationsList";
import {
  EMAIL_TEMPLATE_PRESETS,
  type EmailTemplateStyle,
} from "@/lib/emailTemplates";
import {
  DEFAULT_SYSTEM_EMAIL_TEMPLATES,
  isBuiltInEmailSlug,
  renderSystemEmail,
  SYSTEM_EMAIL_SAMPLE_VARS,
  type SystemEmailTemplateDto,
} from "@/lib/systemEmails";
import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettingsDto,
} from "@/lib/siteSettingsDefaults";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  accountCount: number;
  createdAt: string;
}

interface AdminStats {
  userCount: number;
  accountCount: number;
  ruleCount: number;
  sentDmCount: number;
  pendingDmCount: number;
  failedDmCount: number;
  webhookLogCount: number;
}

interface AdminHealth {
  dbConnected: boolean;
  smtpConfigured: boolean;
}

type AdminTab = "emails" | "newsletter" | "site" | "overview";

export default function AdminPortalView({
  adminEmail,
  adminName,
}: {
  adminEmail: string;
  adminName: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("emails");
  const didSyncAdminTab = React.useRef(false);

  useEffect(() => {
    try {
      const param = new URLSearchParams(window.location.search).get("tab");
      if (
        param === "emails" ||
        param === "newsletter" ||
        param === "site" ||
        param === "overview"
      ) {
        setTab(param);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

  useEffect(() => {
    if (!didSyncAdminTab.current) {
      didSyncAdminTab.current = true;
      return;
    }
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    } catch {
      // Ignore history API errors
    }
  }, [tab]);
  const [stats, setStats] = useState<AdminStats>({
    userCount: 0,
    accountCount: 0,
    ruleCount: 0,
    sentDmCount: 0,
    pendingDmCount: 0,
    failedDmCount: 0,
    webhookLogCount: 0,
  });
  const [health, setHealth] = useState<AdminHealth>({
    dbConnected: true,
    smtpConfigured: false,
  });
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [actingUserId, setActingUserId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [siteSettings, setSiteSettings] = useState<SiteSettingsDto>({
    ...DEFAULT_SITE_SETTINGS,
  });
  const [savingSite, setSavingSite] = useState(false);

  const [templates, setTemplates] = useState<
    Record<string, SystemEmailTemplateDto>
  >({ ...DEFAULT_SYSTEM_EMAIL_TEMPLATES });
  const [activeSlug, setActiveSlug] = useState<string>("verify-email");
  const [newTemplateOpen, setNewTemplateOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [deletingTemplate, setDeletingTemplate] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [editorDrawerOpen, setEditorDrawerOpen] = useState(false);
  const [flowModeOpen, setFlowModeOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const collapsed = true;
  const [testEmail, setTestEmail] = useState(adminEmail);
  const [notice, setNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadData = async () => {
    setLoadingOverview(true);
    try {
      const [ovRes, tplRes, siteRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/email-templates"),
        fetch("/api/admin/site-settings"),
      ]);
      if (ovRes.ok) {
        const ov = await ovRes.json();
        if (ov.stats) setStats(ov.stats);
        if (ov.health) setHealth(ov.health);
        if (Array.isArray(ov.users)) setUsers(ov.users);
      }
      if (tplRes.ok) {
        const td = await tplRes.json();
        if (Array.isArray(td.templates)) {
          const next: Record<string, SystemEmailTemplateDto> = {
            ...DEFAULT_SYSTEM_EMAIL_TEMPLATES,
          };
          for (const t of td.templates as SystemEmailTemplateDto[]) {
            next[t.slug] = t;
          }
          setTemplates(next);
        }
      }
      if (siteRes.ok) {
        const sd = await siteRes.json();
        if (sd.settings) setSiteSettings(sd.settings);
      }
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const current =
    templates[activeSlug] ?? DEFAULT_SYSTEM_EMAIL_TEMPLATES["verify-email"];

  const handleCreateCustomTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newTemplateName.trim();
    if (!label) return;
    const baseSlug = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50);
    const slug = baseSlug.length >= 2 ? baseSlug : `custom-${Date.now()}`;
    if (templates[slug]) {
      setActiveSlug(slug);
      setNewTemplateOpen(false);
      setNewTemplateName("");
      setNotice({ type: "ok", text: `Opened existing template "${label}".` });
      return;
    }
    setTemplates((prev) => ({
      ...prev,
      [slug]: {
        slug,
        name: label,
        subject: `${label} — cylrcDM Studio`,
        templateStyle: "editorial-newsletter",
        brandColor: "#0f0f0f",
        headerTitle: label,
        body: "Hi {{name}},\n\nWrite your custom message here.\n\nYou can edit the style, color, CTA button, or switch to Raw HTML.",
        ctaLabel: "Open cylrcDM",
        ctaUrl: "https://cylrc.in",
        footerText: "Sent by cylrcDM Studio",
        htmlBody: "",
        useRawHtml: false,
        isCustom: true,
      },
    }));
    setActiveSlug(slug);
    setNewTemplateOpen(false);
    setNewTemplateName("");
    setFlowModeOpen(true);
    setEditorDrawerOpen(true);
    setNotice({
      type: "ok",
      text: `Created draft "${label}". Click Save Template to persist it.`,
    });
  };

  const handleDeleteCustomTemplate = async (slug: string) => {
    if (isBuiltInEmailSlug(slug) || deletingTemplate) return;
    const target = templates[slug];
    if (!target?.updatedAt) {
      setTemplates((prev) => {
        const copy = { ...prev };
        delete copy[slug];
        return copy;
      });
      setActiveSlug("verify-email");
      setNotice({ type: "ok", text: "Discarded unsaved template." });
      return;
    }
    setDeletingTemplate(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/email-templates", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ type: "err", text: data?.error || "Delete failed." });
        return;
      }
      setTemplates((prev) => {
        const copy = { ...prev };
        delete copy[slug];
        return copy;
      });
      setActiveSlug("verify-email");
      setNotice({ type: "ok", text: data?.message || "Custom template deleted." });
    } catch {
      setNotice({ type: "err", text: "Network error deleting template." });
    } finally {
      setDeletingTemplate(false);
    }
  };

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

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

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
              : "Could not save template.",
        });
        return;
      }
      if (data.template) {
        setTemplates((prev) => ({
          ...prev,
          [activeSlug]: data.template,
        }));
      }
      setNotice({ type: "ok", text: `Saved "${current.name}" template.` });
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

  const handleSaveSiteSettings = async () => {
    setSavingSite(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(siteSettings),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({
          type: "err",
          text: data.error || "Could not save site settings.",
        });
        return;
      }
      if (data.settings) setSiteSettings(data.settings);
      setNotice({
        type: "ok",
        text: "Site settings saved. Live marketing pages will reflect changes right away.",
      });
    } catch {
      setNotice({ type: "err", text: "Network error saving site settings." });
    } finally {
      setSavingSite(false);
    }
  };

  const handleUserAction = async (
    userId: string,
    payload: { action: "verify-email" | "set-role"; role?: "OWNER" | "SUPER_ADMIN" }
  ) => {
    setActingUserId(userId);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "Could not update user." });
        return;
      }
      setNotice({ type: "ok", text: data.message || "User updated." });
      await loadData();
    } catch {
      setNotice({ type: "err", text: "Network error updating user." });
    } finally {
      setActingUserId(null);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    setActingUserId(userId);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "Could not delete user." });
        return;
      }
      setConfirmDeleteId(null);
      setNotice({ type: "ok", text: data.message || "User deleted." });
      await loadData();
    } catch {
      setNotice({ type: "err", text: "Network error deleting user." });
    } finally {
      setActingUserId(null);
    }
  };

  const presetOptions = useMemo(
    () => EMAIL_TEMPLATE_PRESETS.map((p) => ({ value: p.id, label: p.name })),
    []
  );

  const adminNavItems: {
    id: AdminTab;
    label: string;
    shortLabel: string;
    icon: typeof Mail;
  }[] = [
    { id: "emails", label: "Email Studio", shortLabel: "Emails", icon: Mail },
    {
      id: "newsletter",
      label: "Newsletter",
      shortLabel: "News",
      icon: Newspaper,
    },
    { id: "site", label: "Site Studio", shortLabel: "Site", icon: Settings2 },
    {
      id: "overview",
      label: "Users & Health",
      shortLabel: "Users",
      icon: Users,
    },
  ];

  return (
    <div
      data-theme="light"
      className="lg-page lg-ambient min-h-[100dvh] md:flex text-[var(--lg-text-primary)]"
    >
      <LiquidGlassFilter />

      {/* Floating Liquid Glass capsule sidebar — matches Dashboard WorkspaceShell */}
      <aside
        className={`lg-clear-glass lg-squircle hidden transition-[width] duration-200 md:sticky md:top-3 md:z-10 md:m-3 md:flex md:h-[calc(100dvh-24px)] md:shrink-0 md:flex-col md:justify-between ${
          collapsed ? "md:w-[76px] md:p-2.5" : "md:w-[244px] md:p-3.5"
        }`}
      >
        <div className="space-y-4">
          <div
            className={`flex items-center ${
              collapsed ? "justify-center" : "px-1"
            }`}
          >
            <button
              type="button"
              onClick={() => setTab("emails")}
              title="cylrcDM Admin"
              className="flex min-h-[42px] min-w-0 items-center gap-2.5 rounded-xl text-left text-[var(--lg-text-primary)]"
            >
              <BrandLogo size={32} priority />
              {!collapsed && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-display text-sm font-bold tracking-tight">
                      cylrcDM
                    </p>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#0f0f0f] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#fff100]">
                      <ShieldCheck className="h-2.5 w-2.5" aria-hidden="true" />
                      Admin
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[var(--lg-text-muted)]">
                    Admin Workspace
                  </p>
                </div>
              )}
            </button>
          </div>

          <nav aria-label="Admin navigation" className="space-y-1">
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    setTab(item.id);
                    setNotice(null);
                  }}
                  className={`lg-jelly-btn flex min-h-[42px] w-full items-center rounded-full text-xs font-semibold transition ${
                    collapsed ? "justify-center px-0" : "gap-2.5 px-3.5"
                  } ${
                    active
                      ? "bg-[#0f0f0f] text-[#fff100] shadow-sm"
                      : "text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{item.label}</span>}
                </button>
              );
            })}

            <div className="my-2 border-t border-[var(--lg-glass-border)]" />

            <Link
              href="/dashboard"
              title={collapsed ? "Open App" : undefined}
              className={`lg-jelly-btn flex min-h-[42px] w-full items-center rounded-full text-xs font-semibold text-[var(--lg-text-secondary)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)] ${
                collapsed ? "justify-center px-0" : "gap-2.5 px-3.5"
              }`}
            >
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span>Open App</span>}
            </Link>
          </nav>
        </div>

        <div className="space-y-2.5">
          {!collapsed && (
            <div className="rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3">
              <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                {adminName}
              </p>
              <p className="truncate font-mono text-[10px] text-[var(--lg-text-muted)]">
                {adminEmail}
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            title={collapsed ? "Sign Out" : undefined}
            className={`lg-jelly-btn flex min-h-[40px] w-full items-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-xs font-semibold text-[var(--lg-text-secondary)] transition hover:bg-[#fef2f2] hover:text-[#991b1b] disabled:opacity-60 ${
              collapsed ? "justify-center px-0" : "justify-center gap-2 px-3.5"
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {!collapsed && <span>{signingOut ? "Signing out..." : "Sign Out"}</span>}
          </button>
        </div>
      </aside>

      <main
        className={
          tab === "emails" && flowModeOpen
            ? "flex h-[100dvh] w-full min-w-0 flex-1 flex-col overflow-hidden p-0"
            : "mx-auto w-full min-w-0 max-w-[1440px] flex-1 space-y-5 px-4 pb-24 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 md:pb-8 md:pt-6"
        }
      >
        {notice && !(tab === "emails" && flowModeOpen) && (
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

        {tab === "site" ? (
          <div className="space-y-5">
            <div className="lg-clear-glass flex items-center justify-between gap-3 rounded-full py-2 pl-2.5 pr-2 md:hidden">
              <div className="flex min-w-0 items-center gap-2">
                <BrandLogo size={30} priority className="rounded-full" />
                <span className="truncate font-display text-sm font-bold">
                  cylrcDM
                </span>
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#0f0f0f] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#fff100]">
                  Admin
                </span>
              </div>
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                aria-label="Sign out"
                className="lg-jelly-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{signingOut ? "Signing out..." : "Sign out"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  Site Studio
                </h1>
                <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                  Customize the live announcement bar, maintenance notice, and
                  global signup controls on cylrc.in — no redeploy needed.
                </p>
              </div>
              <button
                type="button"
                disabled={savingSite}
                onClick={() => void handleSaveSiteSettings()}
                className="lg-prominent inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-xs font-semibold disabled:opacity-60"
              >
                {savingSite ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                {savingSite ? "Saving..." : "Save Settings"}
              </button>
            </div>

            {/* Live Announcement Bar Preview */}
            <section className="lg-squircle-inner lg-surface-card overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--lg-glass-border)] px-5 py-2.5">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Live Announcement Bar Preview
                </span>
                <span className="font-mono text-[10px] uppercase text-[var(--lg-text-muted)]">
                  Mode: {siteSettings.announcementMode}
                </span>
              </div>
              <div className="p-4">
                <AnnouncementBanner site={siteSettings} preview />
              </div>
            </section>

            <div className="grid gap-5 lg:grid-cols-2">
              <section className="lg-squircle-inner lg-surface-card space-y-4 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold">Top Announcement Bar</h2>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={siteSettings.announcementEnabled}
                      onChange={(e) =>
                        setSiteSettings((s) => ({
                          ...s,
                          announcementEnabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#0f0f0f]"
                    />
                    Visible
                  </label>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]">
                    Banner Style
                  </span>
                  <JellyTabs<"static" | "marquee">
                    ariaLabel="Announcement banner style"
                    value={siteSettings.announcementMode}
                    onChange={(mode) =>
                      setSiteSettings((s) => ({
                        ...s,
                        announcementMode: mode,
                      }))
                    }
                    fullWidth
                    size="sm"
                    variant="light"
                    items={[
                      { value: "static", label: "Static Bar" },
                      { value: "marquee", label: "Marquee Ticker" },
                    ]}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="site-announcement-text"
                    className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                  >
                    Headline / Message
                  </label>
                  <input
                    id="site-announcement-text"
                    value={siteSettings.announcementText}
                    onChange={(e) =>
                      setSiteSettings((s) => ({
                        ...s,
                        announcementText: e.target.value,
                      }))
                    }
                    placeholder="CREATORWORLD 27"
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="site-secondary-text"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Date / Secondary Tag
                    </label>
                    <input
                      id="site-secondary-text"
                      value={siteSettings.announcementSecondaryText}
                      onChange={(e) =>
                        setSiteSettings((s) => ({
                          ...s,
                          announcementSecondaryText: e.target.value,
                        }))
                      }
                      placeholder="FEB 17, 2027"
                      className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="site-cta-label"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      CTA Pill Button
                    </label>
                    <input
                      id="site-cta-label"
                      value={siteSettings.announcementCtaLabel}
                      onChange={(e) =>
                        setSiteSettings((s) => ({
                          ...s,
                          announcementCtaLabel: e.target.value,
                        }))
                      }
                      placeholder="REGISTER FOR FREE"
                      className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="site-badge"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Badge Text
                    </label>
                    <input
                      id="site-badge"
                      value={siteSettings.announcementBadge}
                      onChange={(e) =>
                        setSiteSettings((s) => ({
                          ...s,
                          announcementBadge: e.target.value,
                        }))
                      }
                      placeholder="New"
                      className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="site-marquee-speed"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Scroll Speed
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <JellySelect
                          id="site-marquee-speed"
                          ariaLabel="Marquee scroll speed"
                          value={siteSettings.announcementSpeed}
                          onChange={(val) =>
                            setSiteSettings((s) => ({
                              ...s,
                              announcementSpeed:
                                val as SiteSettingsDto["announcementSpeed"],
                            }))
                          }
                          options={[
                            { value: "slow", label: "Slow (36s)" },
                            { value: "normal", label: "Normal (22s)" },
                            { value: "fast", label: "Fast (13s)" },
                            { value: "custom", label: "Custom (seconds)" },
                          ]}
                          triggerClassName="h-10 rounded-xl bg-[var(--lg-surface-2)] text-xs"
                        />
                      </div>
                      {siteSettings.announcementSpeed === "custom" && (
                        <input
                          type="number"
                          min={5}
                          max={120}
                          aria-label="Custom scroll speed in seconds"
                          value={siteSettings.announcementSpeedSec}
                          onChange={(e) =>
                            setSiteSettings((s) => ({
                              ...s,
                              announcementSpeedSec: Math.min(
                                120,
                                Math.max(5, Number(e.target.value) || 22)
                              ),
                            }))
                          }
                          className="h-10 w-20 shrink-0 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2.5 text-center font-mono text-xs tabular-nums focus:outline-none"
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="site-marquee-hover"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      On Mouse Hover
                    </label>
                    <JellySelect
                      id="site-marquee-hover"
                      ariaLabel="Marquee hover behavior"
                      value={siteSettings.announcementHoverBehavior}
                      onChange={(val) =>
                        setSiteSettings((s) => ({
                          ...s,
                          announcementHoverBehavior:
                            val as SiteSettingsDto["announcementHoverBehavior"],
                        }))
                      }
                      options={[
                        { value: "continue", label: "Keep Scrolling" },
                        { value: "pause", label: "Pause on Hover" },
                      ]}
                      triggerClassName="h-10 rounded-xl bg-[var(--lg-surface-2)] text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="site-font-size"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Font Size ({siteSettings.announcementFontSize}px)
                    </label>
                    <div className="flex h-10 items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3">
                      <input
                        id="site-font-size"
                        type="range"
                        min={12}
                        max={32}
                        value={siteSettings.announcementFontSize}
                        onChange={(e) =>
                          setSiteSettings((s) => ({
                            ...s,
                            announcementFontSize: Math.min(
                              32,
                              Math.max(12, Number(e.target.value) || 16)
                            ),
                          }))
                        }
                        className="w-full accent-[#0f0f0f]"
                      />
                      <span className="w-8 shrink-0 text-right font-mono text-[11px] tabular-nums">
                        {siteSettings.announcementFontSize}px
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="site-bg-color"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Background
                    </label>
                    <div className="flex h-10 items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2">
                      <input
                        id="site-bg-color"
                        type="color"
                        value={siteSettings.announcementBgColor}
                        onChange={(e) =>
                          setSiteSettings((s) => ({
                            ...s,
                            announcementBgColor: e.target.value,
                          }))
                        }
                        className="h-6 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <input
                        type="text"
                        aria-label="Banner background hex"
                        value={siteSettings.announcementBgColor}
                        onChange={(e) =>
                          setSiteSettings((s) => ({
                            ...s,
                            announcementBgColor: e.target.value,
                          }))
                        }
                        className="w-full min-w-0 bg-transparent font-mono text-[11px] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="site-text-color"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Text Color
                    </label>
                    <div className="flex h-10 items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2">
                      <input
                        id="site-text-color"
                        type="color"
                        value={siteSettings.announcementTextColor}
                        onChange={(e) =>
                          setSiteSettings((s) => ({
                            ...s,
                            announcementTextColor: e.target.value,
                          }))
                        }
                        className="h-6 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <input
                        type="text"
                        aria-label="Banner text color hex"
                        value={siteSettings.announcementTextColor}
                        onChange={(e) =>
                          setSiteSettings((s) => ({
                            ...s,
                            announcementTextColor: e.target.value,
                          }))
                        }
                        className="w-full min-w-0 bg-transparent font-mono text-[11px] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="site-badge-color"
                      className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                    >
                      Accent / CTA
                    </label>
                    <div className="flex h-10 items-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2">
                      <input
                        id="site-badge-color"
                        type="color"
                        value={siteSettings.announcementBadgeColor}
                        onChange={(e) =>
                          setSiteSettings((s) => ({
                            ...s,
                            announcementBadgeColor: e.target.value,
                          }))
                        }
                        className="h-6 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <input
                        type="text"
                        aria-label="Accent color hex"
                        value={siteSettings.announcementBadgeColor}
                        onChange={(e) =>
                          setSiteSettings((s) => ({
                            ...s,
                            announcementBadgeColor: e.target.value,
                          }))
                        }
                        className="w-full min-w-0 bg-transparent font-mono text-[11px] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="site-bg-image"
                    className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                  >
                    Background Image URL (optional)
                  </label>
                  <input
                    id="site-bg-image"
                    value={siteSettings.announcementBgImageUrl}
                    onChange={(e) =>
                      setSiteSettings((s) => ({
                        ...s,
                        announcementBgImageUrl: e.target.value,
                      }))
                    }
                    placeholder="https://... (subtle overlay applied automatically)"
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="site-announcement-href"
                    className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                  >
                    Link URL
                  </label>
                  <input
                    id="site-announcement-href"
                    value={siteSettings.announcementHref}
                    onChange={(e) =>
                      setSiteSettings((s) => ({
                        ...s,
                        announcementHref: e.target.value,
                      }))
                    }
                    placeholder="/templates or https://..."
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs focus:outline-none"
                  />
                </div>
              </section>

              <section className="lg-squircle-inner lg-surface-card space-y-4 p-5">
                <h2 className="text-sm font-bold">Platform Controls</h2>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold">Allow New Signups</p>
                    <p className="text-[11px] text-[var(--lg-text-muted)]">
                      Let new creators register accounts publicly.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={siteSettings.allowSignups}
                    onChange={(e) =>
                      setSiteSettings((s) => ({
                        ...s,
                        allowSignups: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#0f0f0f]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold">Maintenance Banner</p>
                    <p className="text-[11px] text-[var(--lg-text-muted)]">
                      Show a bright yellow notice bar above the site header.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={siteSettings.maintenanceEnabled}
                    onChange={(e) =>
                      setSiteSettings((s) => ({
                        ...s,
                        maintenanceEnabled: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#0f0f0f]"
                  />
                </label>

                <div className="space-y-1">
                  <label
                    htmlFor="site-maint-msg"
                    className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                  >
                    Maintenance Message
                  </label>
                  <input
                    id="site-maint-msg"
                    value={siteSettings.maintenanceMessage}
                    onChange={(e) =>
                      setSiteSettings((s) => ({
                        ...s,
                        maintenanceMessage: e.target.value,
                      }))
                    }
                    placeholder="Scheduled maintenance tonight at 2 AM UTC."
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="site-support-email"
                    className="block text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                  >
                    Support Email
                  </label>
                  <input
                    id="site-support-email"
                    type="email"
                    value={siteSettings.supportEmail}
                    onChange={(e) =>
                      setSiteSettings((s) => ({
                        ...s,
                        supportEmail: e.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 font-mono text-xs focus:outline-none"
                  />
                </div>
              </section>
            </div>
          </div>
        ) : tab === "overview" ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">
                  Users & System Health
                </h1>
                <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                  Manage accounts, roles, verification status, and live service
                  health.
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

            {/* System Health Row */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg-squircle-inner lg-surface-card flex items-center gap-3 p-4">
                <Database className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase text-[var(--lg-text-muted)]">
                    Database
                  </p>
                  <p className="text-xs font-bold text-[#15803D]">
                    {health.dbConnected ? "Connected" : "Offline"}
                  </p>
                </div>
              </div>
              <div className="lg-squircle-inner lg-surface-card flex items-center gap-3 p-4">
                <Mail
                  className={`h-4 w-4 ${health.smtpConfigured ? "text-[#15803D]" : "text-[#991b1b]"}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase text-[var(--lg-text-muted)]">
                    System SMTP
                  </p>
                  <p className="text-xs font-bold">
                    {health.smtpConfigured ? "Configured" : "Missing Env"}
                  </p>
                </div>
              </div>
              <div className="lg-squircle-inner lg-surface-card p-4">
                <p className="font-mono text-[10px] font-bold uppercase text-[var(--lg-text-muted)]">
                  Failed DM Jobs
                </p>
                <p className="mt-0.5 font-display text-xl font-bold tabular-nums">
                  {stats.failedDmCount}
                </p>
              </div>
              <div className="lg-squircle-inner lg-surface-card p-4">
                <p className="font-mono text-[10px] font-bold uppercase text-[var(--lg-text-muted)]">
                  Webhook Events
                </p>
                <p className="mt-0.5 font-display text-xl font-bold tabular-nums">
                  {stats.webhookLogCount}
                </p>
              </div>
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
                  className="h-9 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs focus:outline-none sm:w-64"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--lg-glass-border)] font-mono text-[10px] uppercase text-[var(--lg-text-muted)]">
                      <th className="px-5 py-3">User</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3 text-right">Channels</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--lg-glass-border)]">
                    {filteredUsers.map((u) => {
                      const isSelf = u.email.toLowerCase() === adminEmail.toLowerCase();
                      const busy = actingUserId === u.id;
                      return (
                        <tr key={u.id}>
                          <td className="px-5 py-3">
                            <p className="font-semibold">{u.name}</p>
                            <p className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                              {u.email}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                  u.emailVerified
                                    ? "bg-[#DCFCE7] text-[#15803D]"
                                    : "bg-[#fef3c7] text-[#92400e]"
                                }`}
                              >
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                {u.emailVerified ? "Verified" : "Unverified"}
                              </span>
                              {u.twoFactorEnabled && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#e0e7ff] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#1D4ED8]">
                                  <Shield className="h-3 w-3" aria-hidden="true" />
                                  2FA
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {u.accountCount}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {!u.emailVerified && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleUserAction(u.id, {
                                      action: "verify-email",
                                    })
                                  }
                                  className="rounded-full border border-[var(--lg-glass-border)] bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#DCFCE7] disabled:opacity-50"
                                >
                                  Verify
                                </button>
                              )}
                              {!isSelf && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleUserAction(u.id, {
                                      action: "set-role",
                                      role:
                                        u.role === "SUPER_ADMIN"
                                          ? "OWNER"
                                          : "SUPER_ADMIN",
                                    })
                                  }
                                  className="rounded-full border border-[var(--lg-glass-border)] bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#fff100] disabled:opacity-50"
                                >
                                  {u.role === "SUPER_ADMIN"
                                    ? "Remove Admin"
                                    : "Make Admin"}
                                </button>
                              )}
                              {!isSelf &&
                                (confirmDeleteId === u.id ? (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleDeleteUser(u.id)}
                                    className="rounded-full bg-[#991b1b] px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
                                  >
                                    Confirm
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    aria-label={`Delete ${u.email}`}
                                    onClick={() => setConfirmDeleteId(u.id)}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-white text-[#991b1b] hover:bg-[#fef2f2]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : tab === "newsletter" ? (
          <NewsletterAdminTab
            adminEmail={adminEmail}
            availableTemplates={Object.values(templates).map((t) => ({
              slug: t.slug,
              name: t.name,
            }))}
            onOpenEmailStudio={(slug) => {
              setActiveSlug(slug);
              setTab("emails");
              setEditorDrawerOpen(true);
              setNotice(null);
            }}
          />
        ) : (
          <div
            className={
              flowModeOpen
                ? "flex h-[100dvh] min-h-0 w-full flex-1 flex-col overflow-hidden"
                : "space-y-4"
            }
          >
            {newTemplateOpen && (
              <form
                onSubmit={handleCreateCustomTemplate}
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-3"
              >
                <input
                  type="text"
                  required
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  placeholder="Template name (e.g. Weekly Playbook #1, Promo Drop)"
                  className="h-10 min-w-[220px] flex-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs focus:outline-none"
                />
                <button
                  type="submit"
                  className="lg-prominent inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
                >
                  Create Draft
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewTemplateOpen(false);
                    setNewTemplateName("");
                  }}
                  className="inline-flex h-10 items-center rounded-full border border-[var(--lg-glass-border)] px-3 text-xs font-semibold text-[var(--lg-text-muted)]"
                >
                  Cancel
                </button>
              </form>
            )}

            {!flowModeOpen ? (
              <EmailAutomationsList
                templates={Object.values(templates)}
                smtpConfigured={health.smtpConfigured}
                onOpenFlow={(slug) => {
                  setActiveSlug(slug);
                  setFlowModeOpen(true);
                  setNotice(null);
                }}
                onEditTemplate={(slug) => {
                  setActiveSlug(slug);
                  setEditorDrawerOpen(true);
                  setNotice(null);
                }}
                onNewTemplate={() => setNewTemplateOpen(true)}
                onDeleteCustom={(slug) => void handleDeleteCustomTemplate(slug)}
              />
            ) : (
              <>
                <header className="lg-clear-glass sticky top-0 z-40 flex min-h-[56px] shrink-0 flex-wrap items-center justify-between gap-2 border-x-0 border-t-0 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:flex-nowrap md:gap-3 md:pt-2 lg:px-4">
                  <div className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFlowModeOpen(false)}
                      className="lg-jelly-btn inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">All Emails</span>
                    </button>
                    <h1 className="truncate font-display text-sm font-bold tracking-tight sm:text-base">
                      {current.name}
                    </h1>
                    <span
                      className="shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                      style={
                        health.smtpConfigured
                          ? { backgroundColor: "#79ff72", color: "#0f0f0f" }
                          : {
                              backgroundColor: "var(--lg-negative-bg)",
                              color: "var(--lg-negative-text)",
                            }
                      }
                    >
                      {health.smtpConfigured ? "LIVE" : "SMTP OFF"}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditorDrawerOpen(true)}
                      className="lg-jelly-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-3.5 text-xs font-semibold hover:bg-[var(--lg-surface-2)]"
                    >
                      Edit Email
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveTemplate()}
                      className="lg-prominent inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold disabled:opacity-60"
                    >
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      {saving ? "Saving..." : "Save Template"}
                    </button>
                  </div>
                </header>

                <EmailFlowCanvas
                  template={current}
                  smtpConfigured={health.smtpConfigured}
                  onEditTemplate={() => setEditorDrawerOpen(true)}
                  onNewTemplate={() => setNewTemplateOpen(true)}
                  onOpenNewsletter={() => {
                    setTab("newsletter");
                    setNotice(null);
                  }}
                />
              </>
            )}

            {editorDrawerOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Edit ${current.name}`}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-6"
              >
                <div className="relative flex max-h-[92dvh] w-full max-w-[1220px] flex-col overflow-hidden rounded-3xl border border-[var(--lg-glass-border)] bg-[#FAF8F5] shadow-2xl">
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] bg-white px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                        Email Template Editor
                      </p>
                      <h2 className="truncate font-display text-base font-bold">
                        {current.name}
                      </h2>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleSaveTemplate()}
                        className="lg-prominent inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold disabled:opacity-60"
                      >
                        {saving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        {saving ? "Saving..." : "Save Template"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorDrawerOpen(false)}
                        aria-label="Close editor"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)] hover:bg-[#0f0f0f] hover:text-white"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 sm:p-5 lg:grid-cols-12 lg:items-start">
              {/* Editor Column */}
              <section className="lg-squircle-inner lg-surface-card space-y-5 p-5 sm:p-6 lg:col-span-5">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] pb-4">
                  <div className="flex min-w-0 items-center gap-2">
                    <h2 className="truncate font-display text-base font-bold">
                      {current.name}
                    </h2>
                    {!isBuiltInEmailSlug(current.slug) && (
                      <button
                        type="button"
                        disabled={deletingTemplate}
                        onClick={() =>
                          void handleDeleteCustomTemplate(current.slug)
                        }
                        aria-label={`Delete ${current.name}`}
                        title="Delete custom template"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] text-[var(--lg-negative-text)] disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <JellySwitch
                    size="sm"
                    checked={current.useRawHtml}
                    onChange={(checked) =>
                      updateCurrent({ useRawHtml: checked })
                    }
                    label={
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                        Raw HTML
                      </span>
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-email-subject"
                    className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
                  >
                    Subject Line
                  </label>
                  <input
                    id="admin-email-subject"
                    value={current.subject}
                    onChange={(e) => updateCurrent({ subject: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-medium focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                  />
                </div>

                {current.useRawHtml ? (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="admin-email-html"
                      className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
                    >
                      Custom HTML Body
                    </label>
                    <textarea
                      id="admin-email-html"
                      rows={14}
                      value={current.htmlBody}
                      onChange={(e) =>
                        updateCurrent({ htmlBody: e.target.value })
                      }
                      placeholder="<!doctype html><html>...</html>"
                      className="w-full resize-y rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3.5 font-mono text-[11px] leading-relaxed focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                    />
                  </div>
                ) : (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="admin-email-style"
                          className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
                        >
                          Layout Preset
                        </label>
                        <JellySelect
                          id="admin-email-style"
                          ariaLabel="Email layout preset"
                          value={current.templateStyle}
                          onChange={(val) =>
                            updateCurrent({
                              templateStyle: val as EmailTemplateStyle,
                            })
                          }
                          options={presetOptions}
                          triggerClassName="!h-10 !min-h-[40px] !rounded-xl bg-[var(--lg-surface-2)] text-xs font-medium"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="admin-email-color"
                          className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
                        >
                          Brand Color
                        </label>
                        <div className="flex h-10 items-center gap-2.5 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3">
                          <label
                            htmlFor="admin-email-color"
                            style={{ backgroundColor: current.brandColor }}
                            className="relative h-5 w-5 shrink-0 cursor-pointer rounded-full border border-black/10 shadow-inner"
                            title="Pick brand color"
                          >
                            <input
                              id="admin-email-color"
                              type="color"
                              value={current.brandColor}
                              onChange={(e) =>
                                updateCurrent({ brandColor: e.target.value })
                              }
                              className="sr-only"
                            />
                          </label>
                          <input
                            type="text"
                            aria-label="Brand color hex"
                            value={current.brandColor.toUpperCase()}
                            onChange={(e) =>
                              updateCurrent({ brandColor: e.target.value })
                            }
                            className="w-full min-w-0 bg-transparent font-mono text-xs font-semibold uppercase focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="admin-email-header"
                        className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
                      >
                        Header Title
                      </label>
                      <input
                        id="admin-email-header"
                        value={current.headerTitle}
                        onChange={(e) =>
                          updateCurrent({ headerTitle: e.target.value })
                        }
                        className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-medium focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="admin-email-body"
                          className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
                        >
                          Message Body
                        </label>
                        <div className="flex flex-wrap items-center gap-1">
                          {["{{name}}", "{{code}}", "{{url}}", "{{email}}"].map(
                            (token) => (
                              <button
                                key={token}
                                type="button"
                                onClick={() =>
                                  updateCurrent({
                                    body: current.body
                                      ? `${current.body} ${token}`
                                      : token,
                                  })
                                }
                                className="rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--lg-text-secondary)] transition hover:border-[#0f0f0f] hover:bg-[#fff100] hover:text-[#0f0f0f]"
                              >
                                +{token}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                      <textarea
                        id="admin-email-body"
                        rows={8}
                        value={current.body}
                        onChange={(e) =>
                          updateCurrent({ body: e.target.value })
                        }
                        className="w-full resize-y rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3.5 text-xs leading-relaxed focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="admin-email-cta-label"
                          className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
                        >
                          Button Label
                        </label>
                        <input
                          id="admin-email-cta-label"
                          value={current.ctaLabel}
                          onChange={(e) =>
                            updateCurrent({ ctaLabel: e.target.value })
                          }
                          className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs font-medium focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="admin-email-cta-url"
                          className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
                        >
                          Button URL
                        </label>
                        <input
                          id="admin-email-cta-url"
                          value={current.ctaUrl}
                          onChange={(e) =>
                            updateCurrent({ ctaUrl: e.target.value })
                          }
                          className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 font-mono text-[11px] focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="admin-email-footer"
                        className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]"
                      >
                        Footer Text
                      </label>
                      <input
                        id="admin-email-footer"
                        value={current.footerText}
                        onChange={(e) =>
                          updateCurrent({ footerText: e.target.value })
                        }
                        className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 text-xs focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {/* Send Test Email */}
                <div className="space-y-2 border-t border-[var(--lg-glass-border)] pt-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                    Send Test Preview
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="email"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      placeholder="you@cylrc.in"
                      aria-label="Test recipient email"
                      className="h-10 min-w-0 flex-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={testing || !testEmail.trim()}
                      onClick={() => void handleSendTest()}
                      className="lg-jelly-btn inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-4 text-xs font-semibold hover:bg-[#fff100] disabled:opacity-50"
                    >
                      {testing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      {testing ? "Sending..." : "Send Test"}
                    </button>
                  </div>
                </div>
              </section>

              {/* Sticky Live Email Client Preview Column */}
              <section className="lg-squircle-inner lg-surface-card flex flex-col overflow-hidden lg:sticky lg:top-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-5 py-3.5">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#15803d]" />
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                        Inbox Preview
                      </p>
                    </div>
                    <p className="truncate text-xs font-bold text-[var(--lg-text-primary)]">
                      {renderedPreview.subject}
                    </p>
                    <p className="truncate font-mono text-[10px] text-[var(--lg-text-muted)]">
                      From: cylrcDM &lt;support@cylrc.in&gt; · To: alex@example.com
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
                          : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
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
                          : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 items-start justify-center bg-[#f2efea] p-4 sm:p-6">
                  <div
                    className={`overflow-hidden rounded-2xl border border-[#0f0f0f]/10 bg-white shadow-sm transition-all ${
                      previewDevice === "mobile" ? "w-[360px] max-w-full" : "w-full"
                    }`}
                  >
                    <iframe
                      title="Email template preview"
                      sandbox=""
                      srcDoc={renderedPreview.html}
                      className="block h-[600px] w-full border-0 bg-white"
                    />
                  </div>
                </div>
              </section>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Floating Bottom Capsule Nav — matches Dashboard WorkspaceShell */}
      <nav
        aria-label="Admin mobile navigation"
        className="lg-clear-glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center justify-around gap-1 rounded-full p-1.5 md:hidden"
      >
        {adminNavItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setNotice(null);
              }}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition ${
                active
                  ? "bg-[#0f0f0f] text-[#fff100]"
                  : "text-[var(--lg-text-secondary)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <Link
          href="/dashboard"
          className="flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold text-[var(--lg-text-secondary)]"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          <span>App</span>
        </Link>
      </nav>
    </div>
  );
}
