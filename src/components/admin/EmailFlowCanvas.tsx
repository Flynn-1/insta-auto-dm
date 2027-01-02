"use client";

import React from "react";
import {
  CheckCircle2,
  Database,
  GitBranch,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Zap,
} from "lucide-react";
import type { SystemEmailTemplateDto } from "@/lib/systemEmails";

interface FlowConfig {
  triggerTitle: string;
  triggerSub: string;
  triggerTags: string[];
  gateTitle: string;
  gateBody: string;
  passLabel: string;
  failLabel: string;
  outcomeTitle: string;
  outcomeBody: string;
  outcomeCta: string;
  note: string;
}

function getEmailFlowConfig(slug: string, name: string): FlowConfig {
  switch (slug) {
    case "verify-email":
      return {
        triggerTitle: "User signs up or 2FA login",
        triggerSub: "Better Auth · emailOTP / twoFactor",
        triggerTags: ["6-digit OTP", "10m TTL"],
        gateTitle: "Code verified?",
        gateBody: "Validates one-time code against Verification table.",
        passLabel: "Valid code",
        failLabel: "Expired / invalid",
        outcomeTitle: "Account Verified / Signed In",
        outcomeBody: "First-time verification flips emailVerified → true and auto-triggers Onboarding Welcome.",
        outcomeCta: "Triggers Welcome Flow",
        note: "Sent via Hostinger SMTP automatically whenever a user registers or completes 2FA sign-in.",
      };
    case "reset-password":
      return {
        triggerTitle: "User clicks Forgot Password",
        triggerSub: "Login form · /api/auth/forgot-password",
        triggerTags: ["One-time token", "15m TTL"],
        gateTitle: "Reset link valid?",
        gateBody: "Verifies token hash before accepting new password.",
        passLabel: "Verified",
        failLabel: "Expired",
        outcomeTitle: "Password Synced",
        outcomeBody: "Updates both User.passwordHash and Better Auth account.password in one transaction.",
        outcomeCta: "Ready to Sign In",
        note: "Uses a single-use token. Expired links redirect the user back to request a fresh reset email.",
      };
    case "welcome":
      return {
        triggerTitle: "emailVerified flips false → true",
        triggerSub: "Better Auth · user.update.before hook",
        triggerTags: ["Onboarding", "Auto-subscribed"],
        gateTitle: "New user check",
        gateBody: "Upserts NewsletterSubscriber (source: onboarding) once.",
        passLabel: "First time",
        failLabel: "Already verified",
        outcomeTitle: "Creator Onboarded",
        outcomeBody: "Guides the new user into the Studio to connect Instagram and launch their first DM rule.",
        outcomeCta: "Open Dashboard",
        note: "Edit the subject, copy, or brand color inside the Editor tab — changes take effect immediately.",
      };
    case "newsletter-welcome":
      return {
        triggerTitle: "Visitor submits footer form",
        triggerSub: "SiteFooter · POST /api/newsletter",
        triggerTags: ["Footer Signup", "MySQL Upsert"],
        gateTitle: "Already subscribed?",
        gateBody: "Checks NewsletterSubscriber.status before sending.",
        passLabel: "New / resub",
        failLabel: "Already active",
        outcomeTitle: "Subscriber Active",
        outcomeBody: "Stored in MySQL and automatically included in future Newsletter Broadcasts.",
        outcomeCta: "View in Newsletter Tab",
        note: "Prevents duplicate welcome emails if someone enters the same address twice.",
      };
    case "marketing":
      return {
        triggerTitle: "Admin sends Broadcast",
        triggerSub: "Newsletter tab · POST /api/admin/newsletter/send",
        triggerTags: ["Campaign", "Bulk SMTP"],
        gateTitle: "SMTP configured?",
        gateBody: "Loops through matching subscribed recipients via Nodemailer.",
        passLabel: "Delivered",
        failLabel: "Failed / skipped",
        outcomeTitle: "Campaign Complete",
        outcomeBody: "Returns live sent and failed counts directly in the Newsletter tab.",
        outcomeCta: "View Live Stats",
        note: "Personalizes {{name}} and {{email}} for every recipient automatically.",
      };
    default:
      return {
        triggerTitle: "Selected for Broadcast or Test",
        triggerSub: "Custom Template · SystemEmailTemplate",
        triggerTags: ["Custom", slug],
        gateTitle: "SMTP configured?",
        gateBody: "Renders your saved template with recipient variables.",
        passLabel: "Delivered",
        failLabel: "SMTP error",
        outcomeTitle: `${name} Sent`,
        outcomeBody: "Available in the Newsletter Broadcast composer dropdown anytime.",
        outcomeCta: "Use in Broadcast",
        note: "Custom templates can be edited, previewed, test-sent, or deleted safely without affecting system emails.",
      };
  }
}

export default function EmailFlowCanvas({
  template,
  smtpConfigured,
  onEditTemplate,
  onOpenNewsletter,
}: {
  template: SystemEmailTemplateDto;
  smtpConfigured: boolean;
  onEditTemplate: () => void;
  onOpenNewsletter?: () => void;
}) {
  const cfg = getEmailFlowConfig(template.slug, template.name);
  const TriggerIcon =
    template.slug === "verify-email"
      ? ShieldCheck
      : template.slug === "welcome" || template.slug === "newsletter-welcome"
        ? UserPlus
        : Zap;

  return (
    <div className="bg-blueprint-grid-dark relative w-full overflow-x-auto rounded-3xl border border-white/10 bg-[#0f0f0f] p-4 sm:p-6">
      {/* Top-center floating yellow mono pill */}
      <div className="mb-6 flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#18181b]/95 px-4 py-1.5 font-mono text-[11px] font-medium text-[#fff100] shadow-lg">
          <span>Click any email step to edit · Live SMTP flow</span>
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              smtpConfigured ? "bg-[#79ff72]" : "bg-[#f87171]"
            }`}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Horizontal Node + Curved SVG Wire Stage */}
      <div className="relative mx-auto flex min-w-[980px] max-w-[1140px] items-start justify-between gap-2 pb-4 pt-2">
        {/* SVG Curved Connectors behind cards */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1120 420"
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
        >
          {/* Trigger -> Send Email */}
          <path
            d="M 248 242 C 282 242, 272 118, 308 118"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="2"
          />
          {/* Send Email -> Condition Gate */}
          <path
            d="M 556 150 C 590 150, 580 78, 616 78"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="2"
          />
          {/* Gate (pass) -> Outcome */}
          <path
            d="M 838 110 C 864 110, 860 142, 886 142"
            fill="none"
            stroke="#22c55e"
            strokeWidth="2.2"
          />
          {/* Gate (fail) subtle dashed */}
          <path
            d="M 838 136 C 862 136, 858 205, 892 205"
            fill="none"
            stroke="#f97316"
            strokeDasharray="4 4"
            strokeWidth="1.5"
            opacity="0.65"
          />
        </svg>

        {/* 1. WHEN... Trigger Node */}
        <div className="relative z-10 mt-28 w-[240px] shrink-0 rounded-2xl border border-black/10 bg-[#f4f4f5] p-3.5 text-[#0f0f0f] shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold">
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>When...</span>
          </div>
          <div className="space-y-2 rounded-xl border border-black/8 bg-white p-3">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fff100] text-[#0f0f0f]">
                <TriggerIcon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-snug">
                  {cfg.triggerTitle}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-[#525252]">
                  {cfg.triggerSub}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {cfg.triggerTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-[#f4f4f5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0f0f0f]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-end gap-1.5 font-mono text-[10px] text-[#525252]">
            <span>Then</span>
            <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#71717a]" />
          </div>
        </div>

        {/* 2. SEND EMAIL Node + Sticky Note */}
        <div className="relative z-10 w-[250px] shrink-0 space-y-4">
          <button
            type="button"
            onClick={onEditTemplate}
            className="group w-full rounded-2xl border border-black/10 bg-[#f4f4f5] p-3.5 text-left text-[#0f0f0f] shadow-[0_14px_36px_rgba(0,0,0,0.45)] transition hover:-translate-y-0.5 hover:ring-2 hover:ring-[#fff100]"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  style={{ backgroundColor: template.brandColor }}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-[#525252]">
                    {template.useRawHtml ? "Custom HTML" : "Email Template"}
                  </p>
                  <p className="text-xs font-bold leading-none">
                    Send Email
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#1D4ED8] group-hover:bg-[#0f0f0f] group-hover:text-[#fff100]">
                Edit
              </span>
            </div>
            <div className="space-y-2 rounded-xl border border-black/8 bg-white p-3">
              <p className="line-clamp-1 text-[11px] font-bold">
                {template.subject}
              </p>
              <p className="line-clamp-3 text-[11px] leading-relaxed text-[#525252]">
                {template.useRawHtml
                  ? "Custom raw HTML body active — click Edit to inspect."
                  : template.body}
              </p>
              {template.ctaLabel && !template.useRawHtml && (
                <div className="flex items-center justify-between rounded-lg bg-[#f4f4f5] px-2.5 py-1.5 text-[11px] font-semibold">
                  <span className="truncate">{template.ctaLabel}</span>
                  <Send className="h-3 w-3 shrink-0 text-[#525252]" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-[#525252]">
              <span className="truncate">
                {template.updatedAt ? "Saved in DB" : "Default"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                Next Step
                <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#71717a]" />
              </span>
            </div>
          </button>

          {/* Warm Sticky Note */}
          <div className="rounded-2xl border border-[#e6d5b8] bg-[#fef3d6] p-3.5 text-[11px] leading-relaxed text-[#3b3326] shadow-lg">
            {cfg.note}
          </div>
        </div>

        {/* 3. GATE / SMTP CONDITION Node */}
        <div className="relative z-10 mt-6 w-[224px] shrink-0 rounded-2xl border border-black/10 bg-[#f4f4f5] p-3.5 text-[#0f0f0f] shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
            <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{cfg.gateTitle}</span>
          </div>
          <div className="rounded-xl border border-black/8 bg-white p-2.5 text-[11px] leading-snug text-[#525252]">
            {cfg.gateBody}
          </div>
          <div className="mt-3 space-y-1.5 font-mono text-[10px] font-bold">
            <div className="flex items-center justify-end gap-1.5 text-[#15803d]">
              <span>{cfg.passLabel}</span>
              <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#22c55e]" />
            </div>
            <div className="flex items-center justify-end gap-1.5 text-[#c2410c]">
              <span>{cfg.failLabel}</span>
              <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#f97316]" />
            </div>
          </div>
        </div>

        {/* 4. OUTCOME Node */}
        <div className="relative z-10 mt-20 w-[236px] shrink-0 rounded-2xl border border-black/10 bg-[#f4f4f5] p-3.5 text-[#0f0f0f] shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
          <div className="mb-2.5 flex items-center gap-2">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white ${
                smtpConfigured ? "bg-[#15803d]" : "bg-[#b91c1c]"
              }`}
            >
              {template.slug === "welcome" ||
              template.slug === "newsletter-welcome" ? (
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[#525252]">
                {smtpConfigured ? "SMTP Live" : "SMTP Missing"}
              </p>
              <p className="text-xs font-bold leading-none">
                {cfg.outcomeTitle}
              </p>
            </div>
          </div>
          <div className="space-y-2 rounded-xl border border-black/8 bg-white p-3">
            <p className="text-[11px] leading-relaxed text-[#525252]">
              {cfg.outcomeBody}
            </p>
            <button
              type="button"
              onClick={() => {
                if (
                  onOpenNewsletter &&
                  (template.slug === "newsletter-welcome" ||
                    template.slug === "marketing" ||
                    template.isCustom)
                ) {
                  onOpenNewsletter();
                } else {
                  onEditTemplate();
                }
              }}
              className="flex w-full items-center justify-between rounded-lg bg-[#f4f4f5] px-2.5 py-1.5 text-[11px] font-semibold transition hover:bg-[#0f0f0f] hover:text-[#fff100]"
            >
              <span className="truncate">{cfg.outcomeCta}</span>
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
