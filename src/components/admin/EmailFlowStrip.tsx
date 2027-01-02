"use client";

import React from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Zap,
} from "lucide-react";

interface FlowStep {
  badge: string;
  title: string;
  detail: string;
  icon: typeof Zap;
  tone: "trigger" | "action" | "engine" | "outcome";
}

function getFlowSteps(slug: string, name: string, smtpConfigured: boolean): FlowStep[] {
  const engineStep: FlowStep = {
    badge: smtpConfigured ? "SMTP Live" : "SMTP Off",
    title: "Hostinger SMTP Delivery",
    detail: smtpConfigured
      ? "Configured · sends via mailer.ts"
      : "Missing SMTP env vars on server",
    icon: Send,
    tone: "engine",
  };

  switch (slug) {
    case "verify-email":
      return [
        {
          badge: "Trigger",
          title: "Signup or 2FA Login",
          detail: "Better Auth requests 6-digit OTP",
          icon: ShieldCheck,
          tone: "trigger",
        },
        {
          badge: "Template",
          title: "Render OTP Email",
          detail: "Injects {{name}} & {{code}} · 10m TTL",
          icon: Mail,
          tone: "action",
        },
        engineStep,
        {
          badge: "Outcome",
          title: "Account Verified / Signed In",
          detail: "Flips emailVerified → triggers Welcome",
          icon: CheckCircle2,
          tone: "outcome",
        },
      ];
    case "reset-password":
      return [
        {
          badge: "Trigger",
          title: "Forgot Password",
          detail: "User submits email on /login",
          icon: Zap,
          tone: "trigger",
        },
        {
          badge: "Template",
          title: "Render Reset Link",
          detail: "Injects {{name}} & {{url}} · 15m TTL",
          icon: Mail,
          tone: "action",
        },
        engineStep,
        {
          badge: "Outcome",
          title: "Password Updated",
          detail: "Synced to Better Auth account",
          icon: CheckCircle2,
          tone: "outcome",
        },
      ];
    case "welcome":
      return [
        {
          badge: "Trigger",
          title: "First Email Verification",
          detail: "emailVerified flips false → true",
          icon: UserPlus,
          tone: "trigger",
        },
        {
          badge: "Action",
          title: "Save + Send Welcome",
          detail: "Upserts subscriber (onboarding) + renders",
          icon: Database,
          tone: "action",
        },
        engineStep,
        {
          badge: "Outcome",
          title: "Creator Onboarded",
          detail: "CTA opens dm.cylrc.in/dashboard",
          icon: Sparkles,
          tone: "outcome",
        },
      ];
    case "newsletter-welcome":
      return [
        {
          badge: "Trigger",
          title: "Footer Signup Form",
          detail: "POST /api/newsletter (source: footer)",
          icon: UserPlus,
          tone: "trigger",
        },
        {
          badge: "Action",
          title: "Store + Render Playbook",
          detail: "Upserts NewsletterSubscriber row",
          icon: Database,
          tone: "action",
        },
        engineStep,
        {
          badge: "Outcome",
          title: "Subscriber Active",
          detail: "Ready for weekly Newsletter broadcasts",
          icon: CheckCircle2,
          tone: "outcome",
        },
      ];
    case "marketing":
      return [
        {
          badge: "Trigger",
          title: "Admin Broadcast",
          detail: "Newsletter tab → Send Broadcast",
          icon: Zap,
          tone: "trigger",
        },
        {
          badge: "Template",
          title: "Render Campaign",
          detail: "Personalizes {{name}} per subscriber",
          icon: Mail,
          tone: "action",
        },
        engineStep,
        {
          badge: "Outcome",
          title: "Audience Reached",
          detail: "Reports sent & failed counts live",
          icon: CheckCircle2,
          tone: "outcome",
        },
      ];
    default:
      return [
        {
          badge: "Trigger",
          title: "Manual Broadcast / Test",
          detail: "Selected inside Newsletter tab",
          icon: Clock,
          tone: "trigger",
        },
        {
          badge: "Custom",
          title: name,
          detail: "Saved in SystemEmailTemplate table",
          icon: Mail,
          tone: "action",
        },
        engineStep,
        {
          badge: "Outcome",
          title: "Delivered to Audience",
          detail: "Sent to Footer, Onboarding, or All",
          icon: CheckCircle2,
          tone: "outcome",
        },
      ];
  }
}

export default function EmailFlowStrip({
  slug,
  name,
  smtpConfigured,
  isSaved,
  useRawHtml,
}: {
  slug: string;
  name: string;
  smtpConfigured: boolean;
  isSaved: boolean;
  useRawHtml: boolean;
}) {
  const steps = getFlowSteps(slug, name, smtpConfigured);

  return (
    <div className="lg-squircle-inner lg-surface-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-[#15803d]" />
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
            Automation Flow · {name}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase"
            style={
              isSaved
                ? {
                    backgroundColor: "var(--lg-positive-bg)",
                    color: "var(--lg-positive-text)",
                  }
                : {
                    backgroundColor: "var(--lg-surface-2)",
                    color: "var(--lg-text-muted)",
                  }
            }
          >
            {isSaved ? "Saved" : "Default"}
          </span>
          {useRawHtml && (
            <span className="rounded-full bg-[#0f0f0f] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#fff100]">
              Raw HTML
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col items-stretch gap-2 lg:flex-row lg:items-center lg:gap-1.5">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isEngineOff = step.tone === "engine" && !smtpConfigured;
          const badgeStyle =
            isEngineOff
              ? {
                  backgroundColor: "var(--lg-negative-bg)",
                  color: "var(--lg-negative-text)",
                }
              : step.tone === "trigger"
                ? { backgroundColor: "#fff100", color: "#0f0f0f" }
                : step.tone === "outcome"
                  ? {
                      backgroundColor: "var(--lg-positive-bg)",
                      color: "var(--lg-positive-text)",
                    }
                  : step.tone === "engine"
                    ? { backgroundColor: "#0f0f0f", color: "#ffffff" }
                    : {
                        backgroundColor: "var(--lg-surface-2)",
                        color: "var(--lg-text-primary)",
                      };

          return (
            <React.Fragment key={`${slug}-${step.title}`}>
              <div className="flex min-w-0 flex-1 items-start gap-2.5 rounded-2xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/60 p-3">
                <span
                  style={badgeStyle}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--lg-text-muted)]">
                    {step.badge}
                  </p>
                  <p className="truncate text-xs font-bold text-[var(--lg-text-primary)]">
                    {step.title}
                  </p>
                  <p className="truncate text-[11px] text-[var(--lg-text-muted)]">
                    {step.detail}
                  </p>
                </div>
              </div>
              {idx < steps.length - 1 && (
                <ArrowRight
                  className="mx-auto h-3.5 w-3.5 shrink-0 rotate-90 text-[var(--lg-text-muted)] lg:mx-0 lg:rotate-0"
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
