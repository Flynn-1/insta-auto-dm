"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Instagram,
  MessageCircle,
  Plus,
  Sparkles,
  UserPlus,
  Zap,
} from "lucide-react";
import TemplateGalleryModal from "./TemplateGalleryModal";
import type { AutomationRuleItem, DashboardStats, IgAccount } from "./types";

const QUICK_TEMPLATES = [
  {
    id: "comment-link",
    badge: "POPULAR",
    title: "Auto-DM links from comments",
    desc: "Send a link & CTA button whenever someone comments a keyword on your Reel.",
    trigger: "Post or Reel Comment",
    icon: MessageCircle,
  },
  {
    id: "follow-gate",
    badge: "GROWTH",
    title: "Grow followers with Follow Gate",
    desc: "Ask commenters to follow first and verify via Meta API before unlocking the link.",
    trigger: "Follow Check Loop",
    icon: UserPlus,
  },
  {
    id: "story-reply",
    badge: "STORY",
    title: "Generate leads with stories",
    desc: "Deliver discount codes, guides, or links automatically from Story replies.",
    trigger: "Story Reply",
    icon: Sparkles,
  },
  {
    id: "dm-keyword",
    badge: "INBOX",
    title: "Respond to all your DMs",
    desc: "Answer pricing, links, or FAQ keywords automatically inside Instagram Direct.",
    trigger: "DM Keyword",
    icon: Zap,
  },
];

export default function HomeView({ firstName }: { firstName: string }) {
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [rules, setRules] = useState<AutomationRuleItem[]>([]);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    sentCount: 0,
    pendingCount: 0,
    failedCount: 0,
    activeRules: 0,
    totalClicks: 0,
    awaitingFollowCount: 0,
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/accounts").then((r) => (r.ok ? r.json() : { accounts: [] })),
      fetch("/api/rules").then((r) => (r.ok ? r.json() : { rules: [] })),
      fetch("/api/logs").then((r) => (r.ok ? r.json() : { stats: null })),
    ])
      .then(([accData, ruleData, logData]) => {
        setAccounts(accData.accounts || []);
        setRules(ruleData.rules || []);
        if (logData?.stats) setStats(logData.stats);
      })
      .catch(() => undefined);
  }, []);

  const totalTriggers = rules.reduce((sum, r) => sum + r.triggerCount, 0);
  const ctrPercent =
    totalTriggers > 0
      ? Math.round(((stats.totalClicks || 0) / totalTriggers) * 100)
      : 0;

  const hasAccount = accounts.length > 0;
  const hasRule = rules.length > 0;
  const hasSent = stats.sentCount > 0;
  const completedSteps = [hasAccount, hasRule, hasSent].filter(Boolean).length;

  return (
    <div className="space-y-7 text-[var(--lg-text-primary)]">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="heading-balance font-display text-3xl font-semibold tracking-[-0.025em]">
            Hello, {firstName}!
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--lg-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
              {accounts.length} connected channel{accounts.length === 1 ? "" : "s"}
            </span>
            <span aria-hidden="true">·</span>
            <Link
              href="/dashboard/analytics"
              className="font-semibold text-[var(--lg-accent-text)] hover:underline"
            >
              See Insights
            </Link>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTemplatesOpen(true)}
          className="lg-prominent inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Automation
        </button>
      </div>

      {/* Start Here Templates Carousel / Grid (ManyChat signature section) */}
      <section aria-label="Start here templates">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold">Start here</h2>
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
          >
            Explore all Templates
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_TEMPLATES.map((tpl) => {
            const Icon = tpl.icon;
            return (
              <Link
                key={tpl.id}
                href={`/dashboard/studio?template=${encodeURIComponent(tpl.id)}`}
                className="lg-squircle-inner lg-surface-card group flex flex-col justify-between p-4 transition hover:ring-1 hover:ring-[var(--lg-accent-fill)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--lg-surface-2)] text-[var(--lg-accent-text)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[var(--lg-accent-text)]">
                      {tpl.badge}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold leading-snug">
                    {tpl.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--lg-text-muted)]">
                    {tpl.desc}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--lg-glass-border)] pt-2.5 text-[11px] font-medium text-[var(--lg-text-secondary)]">
                  <span>{tpl.trigger}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Your Next Best Moves: Checklist + Channel Summary */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="lg-squircle-inner lg-surface-card p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold">
                Your next best moves
              </h2>
              <p className="text-xs text-[var(--lg-text-muted)]">
                First steps checklist · {completedSteps} of 3 completed
              </p>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-[var(--lg-accent-text)]">
              {Math.round((completedSteps / 3) * 100)}%
            </span>
          </div>

          <div className="divide-y divide-[var(--lg-glass-border)]">
            <ChecklistRow
              done={hasAccount}
              title="Connect your Instagram account"
              detail="Use official Meta OAuth or add a Demo Account."
              href="/dashboard/setup"
              cta="Configure"
            />
            <ChecklistRow
              done={hasRule}
              title="Launch your first Comment-to-DM rule"
              detail="Attach keywords, CTA link buttons, or a Follow Gate."
              href="/dashboard/studio"
              cta="Open Builder"
            />
            <ChecklistRow
              done={hasSent}
              title="Test in the 3-stage simulator"
              detail="Verify Post, Comments, and DM delivery before going live."
              href="/dashboard/activity"
              cta="Run Test"
            />
          </div>
        </div>

        <div className="lg-squircle-inner lg-surface-card flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <h2 className="font-display text-base font-semibold">
              Your last 7 days
            </h2>
            <p className="text-xs text-[var(--lg-text-muted)]">
              Live automation performance rollup
            </p>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <StatTile label="DMs sent" value={String(stats.sentCount)} />
              <StatTile label="Active rules" value={String(stats.activeRules)} />
              <StatTile label="Link clicks" value={String(stats.totalClicks || 0)} />
              <StatTile label="Avg CTR" value={`${ctrPercent}%`} />
            </div>
          </div>
          <Link
            href="/dashboard/basic"
            className="mt-5 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] text-xs font-semibold text-[var(--lg-text-primary)] hover:opacity-85"
          >
            Configure Basic Automations
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <TemplateGalleryModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
      />
    </div>
  );
}

function ChecklistRow({
  done,
  title,
  detail,
  href,
  cta,
}: {
  done: boolean;
  title: string;
  detail: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-start gap-3">
        {done ? (
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0"
            style={{ color: "var(--lg-positive-text)" }}
            aria-hidden="true"
          />
        ) : (
          <Circle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-text-muted)]"
            aria-hidden="true"
          />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
            {title}
          </p>
          <p className="text-xs text-[var(--lg-text-muted)]">{detail}</p>
        </div>
      </div>
      <Link
        href={href}
        className="inline-flex min-h-[32px] shrink-0 items-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold text-[var(--lg-text-primary)] hover:opacity-80"
      >
        {cta}
      </Link>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[var(--lg-surface-2)] p-3.5">
      <p className="text-[11px] font-medium text-[var(--lg-text-muted)]">
        {label}
      </p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--lg-text-primary)]">
        {value}
      </p>
    </div>
  );
}
