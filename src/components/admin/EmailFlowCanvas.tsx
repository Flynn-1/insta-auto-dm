"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  GitBranch,
  HelpCircle,
  Loader2,
  Mail,
  Maximize2,
  Minus,
  Monitor,
  Plus,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  UserPlus,
  Zap,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import {
  EMAIL_TEMPLATE_PRESETS,
  type EmailTemplateStyle,
} from "@/lib/emailTemplates";
import {
  isBuiltInEmailSlug,
  renderSystemEmail,
  SYSTEM_EMAIL_SAMPLE_VARS,
  type SystemEmailTemplateDto,
} from "@/lib/systemEmails";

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

interface NodePos {
  x: number;
  y: number;
}

const DEFAULT_POSITIONS: Record<
  "trigger" | "email" | "gate" | "outcome" | "note",
  NodePos
> = {
  trigger: { x: 70, y: 210 },
  email: { x: 370, y: 80 },
  note: { x: 370, y: 365 },
  gate: { x: 690, y: 110 },
  outcome: { x: 975, y: 185 },
};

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
        outcomeTitle: "Account Verified",
        outcomeBody:
          "First verification flips emailVerified → true and auto-triggers Onboarding Welcome.",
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
        outcomeBody:
          "Updates both User.passwordHash and Better Auth account.password in one transaction.",
        outcomeCta: "Ready to Sign In",
        note: "Single-use token. Expired links guide the user back to request a fresh reset email.",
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
        outcomeBody:
          "Guides the new user into the Studio to connect Instagram and launch their first DM rule.",
        outcomeCta: "Open Dashboard",
        note: "Click the Send Email card to customize subject, brand color, copy, or Raw HTML anytime.",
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
        outcomeBody:
          "Stored in MySQL and automatically included in future Newsletter Broadcasts.",
        outcomeCta: "Open Newsletter Tab",
        note: "Prevents duplicate welcome emails if someone enters the same address twice.",
      };
    case "marketing":
      return {
        triggerTitle: "Admin sends Broadcast",
        triggerSub: "Newsletter tab · /api/admin/newsletter/send",
        triggerTags: ["Campaign", "Bulk SMTP"],
        gateTitle: "SMTP configured?",
        gateBody: "Loops through matching subscribed recipients via Nodemailer.",
        passLabel: "Delivered",
        failLabel: "Failed / skipped",
        outcomeTitle: "Campaign Complete",
        outcomeBody:
          "Returns live sent and failed counts directly in the Newsletter tab.",
        outcomeCta: "View Live Stats",
        note: "Personalizes {{name}} and {{email}} for every recipient automatically.",
      };
    default:
      return {
        triggerTitle: "Selected for Broadcast / Test",
        triggerSub: "Custom Template · SystemEmailTemplate",
        triggerTags: ["Custom", slug],
        gateTitle: "SMTP configured?",
        gateBody: "Renders your saved template with recipient variables.",
        passLabel: "Delivered",
        failLabel: "SMTP error",
        outcomeTitle: `${name} Sent`,
        outcomeBody:
          "Available inside the Newsletter Broadcast composer dropdown anytime.",
        outcomeCta: "Use in Broadcast",
        note: "Custom templates can be edited, previewed, test-sent, or deleted without touching system emails.",
      };
  }
}

function bezierPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(48, Math.abs(x2 - x1) * 0.5);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

export default function EmailFlowCanvas({
  template,
  smtpConfigured,
  sidebarOpen,
  onSetSidebarOpen,
  onUpdateTemplate,
  onSaveTemplate,
  saving,
  onSendTest,
  testing,
  testEmail,
  onTestEmailChange,
  onDeleteCustom,
  deleting,
  onOpenNewsletter,
  onNewTemplate,
}: {
  template: SystemEmailTemplateDto;
  smtpConfigured: boolean;
  sidebarOpen: boolean;
  onSetSidebarOpen: (open: boolean) => void;
  onUpdateTemplate: (patch: Partial<SystemEmailTemplateDto>) => void;
  onSaveTemplate: () => void;
  saving: boolean;
  onSendTest: () => void;
  testing: boolean;
  testEmail: string;
  onTestEmailChange: (email: string) => void;
  onDeleteCustom: () => void;
  deleting: boolean;
  onOpenNewsletter?: () => void;
  onNewTemplate?: () => void;
}) {
  const cfg = useMemo(
    () => getEmailFlowConfig(template.slug, template.name),
    [template.slug, template.name]
  );
  const [sidebarTab, setSidebarTab] = useState<"edit" | "preview">("edit");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const presetOptions = useMemo(
    () => EMAIL_TEMPLATE_PRESETS.map((p) => ({ value: p.id, label: p.name })),
    []
  );
  const renderedPreview = useMemo(
    () =>
      renderSystemEmail(template, SYSTEM_EMAIL_SAMPLE_VARS, { preview: true }),
    [template]
  );

  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 16, y: 12 });
  const [pos, setPos] = useState(DEFAULT_POSITIONS);
  const [showHelp, setShowHelp] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    kind: "pan" | "node";
    nodeId?: keyof typeof DEFAULT_POSITIONS;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const TriggerIcon =
    template.slug === "verify-email"
      ? ShieldCheck
      : template.slug === "welcome" || template.slug === "newsletter-welcome"
        ? UserPlus
        : Zap;

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-flow-ui], [data-flow-node]")) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: "pan",
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
  };

  const handleNodePointerDown = (
    nodeId: keyof typeof DEFAULT_POSITIONS,
    e: React.PointerEvent<HTMLElement>
  ) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: "node",
      nodeId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos[nodeId].x,
      originY: pos[nodeId].y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;

    if (d.kind === "pan") {
      setPan({ x: d.originX + dx, y: d.originY + dy });
    } else if (d.nodeId) {
      const id = d.nodeId;
      setPos((prev) => ({
        ...prev,
        [id]: {
          x: Math.round(d.originX + dx / zoom),
          y: Math.round(d.originY + dy / zoom),
        },
      }));
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  React.useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        setZoom((z) =>
          Math.min(1.5, Math.max(0.5, Number((z - e.deltaY * 0.0015).toFixed(2))))
        );
      } else {
        setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const fitView = () => {
    setZoom(0.92);
    setPan({ x: 16, y: 12 });
    setPos(DEFAULT_POSITIONS);
  };

  // Dynamic connector anchors
  const wTrigger = { x1: pos.trigger.x + 240, y1: pos.trigger.y + 168 };
  const wEmailIn = { x2: pos.email.x, y2: pos.email.y + 72 };
  const wEmailOut = { x1: pos.email.x + 252, y1: pos.email.y + 148 };
  const wGateIn = { x2: pos.gate.x, y2: pos.gate.y + 52 };
  const wGatePass = { x1: pos.gate.x + 224, y1: pos.gate.y + 112 };
  const wGateFail = { x1: pos.gate.x + 224, y1: pos.gate.y + 138 };
  const wOutcomeIn = { x2: pos.outcome.x, y2: pos.outcome.y + 62 };

  return (
    <div className="relative isolate flex h-full min-h-0 flex-1 overflow-hidden bg-[#0f0f0f]">
      {/* DOCKED LEFT DARK INSPECTOR SIDEBAR — matches FlowCanvasView */}
      {sidebarOpen && (
        <aside
          data-flow-ui="sidebar"
          className="absolute inset-x-2.5 bottom-20 top-2.5 z-30 flex max-w-[360px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#161618] text-white shadow-2xl sm:left-3 sm:right-auto sm:w-[336px] lg:relative lg:inset-auto lg:z-20 lg:h-full lg:max-h-full lg:min-h-0 lg:w-[336px] lg:max-w-none lg:shrink-0 lg:rounded-none lg:border-y-0 lg:border-l-0 lg:border-r lg:border-white/12 lg:shadow-none"
        >
          {/* Sidebar Header */}
          <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/12 bg-[#0f0f0f] px-3.5">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-[#fff100]"
                aria-hidden="true"
              />
              <span className="truncate text-xs font-bold">{template.name}</span>
              {!isBuiltInEmailSlug(template.slug) && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={onDeleteCustom}
                  aria-label="Delete custom template"
                  title="Delete custom template"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7f1d1d]/40 text-[#fca5a5] hover:bg-[#991b1b]"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSetSidebarOpen(false)}
              aria-label="Collapse inspector"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Sliding Jelly Pill Tab Switcher (Edit | Preview) */}
          <div className="shrink-0 px-3.5 pt-3">
            <div className="relative grid grid-cols-2 rounded-full bg-[#26262a] p-1">
              <span
                aria-hidden="true"
                style={{
                  width: "calc(50% - 4px)",
                  transform: `translate3d(${sidebarTab === "edit" ? "0%" : "100%"}, 0, 0)`,
                  transition: "transform 300ms cubic-bezier(0.34, 1.45, 0.64, 1)",
                }}
                className="pointer-events-none absolute inset-y-1 left-1 rounded-full bg-[#fff100]"
              />
              <button
                type="button"
                onClick={() => setSidebarTab("edit")}
                className={`lg-jelly-btn relative z-10 h-8 rounded-full text-xs font-bold transition-colors ${
                  sidebarTab === "edit"
                    ? "text-[#0f0f0f]"
                    : "text-white/75 hover:text-white"
                }`}
              >
                Edit Email
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("preview")}
                className={`lg-jelly-btn relative z-10 h-8 rounded-full text-xs font-bold transition-colors ${
                  sidebarTab === "preview"
                    ? "text-[#0f0f0f]"
                    : "text-white/75 hover:text-white"
                }`}
              >
                Preview
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="no-scrollbar min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain p-3.5">
            {sidebarTab === "edit" ? (
              <>
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#202024] px-3 py-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-white/70">
                    Raw HTML Mode
                  </span>
                  <JellySwitch
                    size="sm"
                    checked={template.useRawHtml}
                    onChange={(checked) =>
                      onUpdateTemplate({ useRawHtml: checked })
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                    Subject Line
                  </label>
                  <input
                    value={template.subject}
                    onChange={(e) =>
                      onUpdateTemplate({ subject: e.target.value })
                    }
                    className="h-9 w-full rounded-xl border border-white/12 bg-[#202024] px-3 text-xs text-white focus:border-[#fff100] focus:outline-none"
                  />
                </div>

                {template.useRawHtml ? (
                  <div className="space-y-1">
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                      Custom HTML
                    </label>
                    <textarea
                      rows={12}
                      value={template.htmlBody}
                      onChange={(e) =>
                        onUpdateTemplate({ htmlBody: e.target.value })
                      }
                      placeholder="<!doctype html><html>...</html>"
                      className="w-full resize-y rounded-xl border border-white/12 bg-[#202024] p-2.5 font-mono text-[11px] text-white focus:border-[#fff100] focus:outline-none"
                    />
                  </div>
                ) : (
                  <>
                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                        Layout Preset
                      </label>
                      <JellySelect
                        ariaLabel="Email layout preset"
                        value={template.templateStyle}
                        onChange={(val) =>
                          onUpdateTemplate({
                            templateStyle: val as EmailTemplateStyle,
                          })
                        }
                        options={presetOptions}
                        triggerClassName="!h-9 !min-h-[36px] !rounded-xl !border-white/12 !bg-[#202024] !text-white text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                        Brand Color
                      </label>
                      <div className="flex h-9 items-center gap-2 rounded-xl border border-white/12 bg-[#202024] px-2.5">
                        <label
                          style={{ backgroundColor: template.brandColor }}
                          className="relative h-5 w-5 shrink-0 cursor-pointer rounded-full border border-white/20"
                        >
                          <input
                            type="color"
                            value={template.brandColor}
                            onChange={(e) =>
                              onUpdateTemplate({ brandColor: e.target.value })
                            }
                            className="sr-only"
                          />
                        </label>
                        <input
                          type="text"
                          value={template.brandColor.toUpperCase()}
                          onChange={(e) =>
                            onUpdateTemplate({ brandColor: e.target.value })
                          }
                          className="w-full bg-transparent font-mono text-xs text-white uppercase focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                        Header Title
                      </label>
                      <input
                        value={template.headerTitle}
                        onChange={(e) =>
                          onUpdateTemplate({ headerTitle: e.target.value })
                        }
                        className="h-9 w-full rounded-xl border border-white/12 bg-[#202024] px-3 text-xs text-white focus:border-[#fff100] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                          Message Body
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-1 pb-1">
                        {["{{name}}", "{{code}}", "{{url}}", "{{email}}"].map(
                          (token) => (
                            <button
                              key={token}
                              type="button"
                              onClick={() =>
                                onUpdateTemplate({
                                  body: template.body
                                    ? `${template.body} ${token}`
                                    : token,
                                })
                              }
                              className="rounded-full border border-white/15 bg-[#202024] px-2 py-0.5 font-mono text-[9px] font-semibold text-white/80 hover:border-[#fff100] hover:text-[#fff100]"
                            >
                              +{token}
                            </button>
                          )
                        )}
                      </div>
                      <textarea
                        rows={6}
                        value={template.body}
                        onChange={(e) =>
                          onUpdateTemplate({ body: e.target.value })
                        }
                        className="w-full resize-y rounded-xl border border-white/12 bg-[#202024] p-2.5 text-xs leading-relaxed text-white focus:border-[#fff100] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                          Button
                        </label>
                        <input
                          value={template.ctaLabel}
                          onChange={(e) =>
                            onUpdateTemplate({ ctaLabel: e.target.value })
                          }
                          className="h-9 w-full rounded-xl border border-white/12 bg-[#202024] px-2.5 text-xs text-white focus:border-[#fff100] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                          URL
                        </label>
                        <input
                          value={template.ctaUrl}
                          onChange={(e) =>
                            onUpdateTemplate({ ctaUrl: e.target.value })
                          }
                          className="h-9 w-full rounded-xl border border-white/12 bg-[#202024] px-2.5 font-mono text-[10px] text-white focus:border-[#fff100] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                        Footer Text
                      </label>
                      <input
                        value={template.footerText}
                        onChange={(e) =>
                          onUpdateTemplate({ footerText: e.target.value })
                        }
                        className="h-9 w-full rounded-xl border border-white/12 bg-[#202024] px-3 text-xs text-white focus:border-[#fff100] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {/* Send Test Email */}
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-white/60">
                    Send Test Preview
                  </p>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="email"
                      value={testEmail}
                      onChange={(e) => onTestEmailChange(e.target.value)}
                      placeholder="you@cylrc.in"
                      className="h-9 min-w-0 flex-1 rounded-full border border-white/12 bg-[#202024] px-3 text-xs text-white focus:border-[#fff100] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={testing || !testEmail.trim()}
                      onClick={onSendTest}
                      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#fff100] px-3 text-[11px] font-bold text-[#0f0f0f] disabled:opacity-50"
                    >
                      {testing ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Send className="h-3 w-3" />
                      )}
                      Test
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[11px] font-semibold text-white/85">
                    {renderedPreview.subject}
                  </p>
                  <div className="flex shrink-0 items-center gap-1 rounded-full bg-[#26262a] p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
                        previewDevice === "desktop"
                          ? "bg-[#fff100] text-[#0f0f0f]"
                          : "text-white/60"
                      }`}
                    >
                      <Monitor className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
                        previewDevice === "mobile"
                          ? "bg-[#fff100] text-[#0f0f0f]"
                          : "text-white/60"
                      }`}
                    >
                      <Smartphone className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="overflow-hidden rounded-xl border border-white/15 bg-white">
                  <iframe
                    title="Email sidebar preview"
                    sandbox=""
                    srcDoc={renderedPreview.html}
                    className={`block h-[460px] border-0 bg-white ${
                      previewDevice === "mobile" ? "mx-auto w-[280px]" : "w-full"
                    }`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Sticky Save Footer */}
          <div className="shrink-0 border-t border-white/12 bg-[#0f0f0f] p-3">
            <button
              type="button"
              disabled={saving}
              onClick={onSaveTemplate}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#fff100] text-xs font-bold text-[#0f0f0f] transition hover:bg-[#ffe100] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              {saving ? "Saving..." : "Save Template"}
            </button>
          </div>
        </aside>
      )}

      {/* MAIN OBSIDIAN BLUEPRINT-GRID CANVAS */}
      <div
        ref={viewportRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="bg-blueprint-grid-dark relative h-full min-h-0 flex-1 touch-none select-none overflow-hidden bg-[#0f0f0f] cursor-grab active:cursor-grabbing"
      >
        {!sidebarOpen && (
          <button
            data-flow-ui="open-sidebar"
            type="button"
            onClick={() => onSetSidebarOpen(true)}
            aria-label="Open email inspector"
            className="absolute left-3 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#18181b] text-white/85 shadow-lg hover:bg-[#26262a] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      {/* Top-center floating yellow mono pill */}
      <div
        data-flow-ui="hint"
        className="pointer-events-none absolute left-1/2 top-4 z-20 flex max-w-[calc(100%-7rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#18181b]/95 px-4 py-1.5 font-mono text-[11px] font-medium text-[#fff100] shadow-lg"
      >
        <span className="truncate sm:hidden">Tap email · Drag to pan</span>
        <span className="hidden truncate sm:inline">
          Tap step to edit · Drag nodes or canvas · Ctrl+scroll to zoom
        </span>
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${
            smtpConfigured ? "bg-[#79ff72]" : "bg-[#f87171]"
          }`}
          aria-hidden="true"
        />
      </div>

      {/* Top-right yellow circular + button */}
      {onNewTemplate && (
        <button
          data-flow-ui="new-template"
          type="button"
          onClick={onNewTemplate}
          aria-label="New email template"
          title="New email template"
          className="lg-jelly-btn absolute right-4 top-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-[#fff100] text-[#0f0f0f] shadow-[0_8px_24px_rgba(255,241,0,0.28)] hover:bg-[#ffe100]"
        >
          <Plus className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}

      {/* Right-side floating vertical tool rail */}
      <div
        data-flow-ui="tools"
        className="absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#18181b]/95 text-white shadow-2xl backdrop-blur-md sm:right-4"
      >
        <button
          type="button"
          onClick={() => onSetSidebarOpen(true)}
          aria-label="Edit email template"
          title="Edit email template"
          className="flex h-10 w-10 items-center justify-center border-b border-white/10 transition hover:bg-white/10 hover:text-[#fff100]"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
        </button>
        {onOpenNewsletter && (
          <button
            type="button"
            onClick={onOpenNewsletter}
            aria-label="Open Newsletter Broadcasts"
            title="Newsletter Broadcasts"
            className="flex h-10 w-10 items-center justify-center border-b border-white/10 transition hover:bg-white/10 hover:text-[#fff100]"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={fitView}
          aria-label="Reset canvas layout"
          title="Fit & reset layout"
          className="flex h-10 w-10 items-center justify-center border-b border-white/10 transition hover:bg-white/10 hover:text-[#fff100]"
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.12).toFixed(2))))}
          aria-label="Zoom in"
          title="Zoom in"
          className="flex h-10 w-10 items-center justify-center border-b border-white/10 transition hover:bg-white/10 hover:text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.12).toFixed(2))))}
          aria-label="Zoom out"
          title="Zoom out"
          className="flex h-10 w-10 items-center justify-center transition hover:bg-white/10 hover:text-white"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom-left Minimap */}
      <div
        data-flow-ui="minimap"
        className="pointer-events-none absolute bottom-4 left-4 z-20 hidden h-[78px] w-[134px] overflow-hidden rounded-xl border border-white/15 bg-[#18181b]/90 p-1.5 shadow-lg sm:block"
      >
        <div className="relative h-full w-full">
          {(["trigger", "email", "gate", "outcome", "note"] as const).map(
            (key) => (
              <span
                key={key}
                style={{
                  left: `${Math.max(0, Math.min(86, (pos[key].x / 1300) * 100))}%`,
                  top: `${Math.max(0, Math.min(82, (pos[key].y / 520) * 100))}%`,
                }}
                className={`absolute h-2 w-4 rounded-[3px] ${
                  key === "trigger"
                    ? "bg-[#fff100]"
                    : key === "note"
                      ? "bg-[#d6c289]"
                      : key === "outcome"
                        ? smtpConfigured
                          ? "bg-[#79ff72]"
                          : "bg-[#f87171]"
                        : "bg-white/60"
                }`}
              />
            )
          )}
        </div>
      </div>

      {/* Bottom-right Help Button */}
      <div
        data-flow-ui="help"
        className="absolute bottom-[calc(88px+env(safe-area-inset-bottom))] right-3 z-20 md:bottom-4 md:right-4"
      >
        {showHelp && (
          <div className="mb-2 w-56 rounded-2xl border border-white/15 bg-[#18181b]/95 p-3 text-[11px] leading-relaxed text-white/85 shadow-xl">
            <p className="font-semibold text-[#fff100]">Canvas Controls</p>
            <p className="mt-1">• Drag empty space to pan</p>
            <p>• Drag any card to reposition</p>
            <p>• Click Send Email card to edit & preview</p>
          </div>
        )}
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          aria-label="Toggle canvas help"
          className="ml-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#fef3d6] text-[#0f0f0f] shadow-lg transition hover:bg-[#fff100]"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Pan + Zoom Stage */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "0 0",
        }}
        className="relative h-[600px] w-[1320px]"
      >
        {/* Dynamic Curved SVG Connectors */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1320 600"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <path
            d={bezierPath(wTrigger.x1, wTrigger.y1, wEmailIn.x2, wEmailIn.y2)}
            fill="none"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="2"
          />
          <path
            d={bezierPath(wEmailOut.x1, wEmailOut.y1, wGateIn.x2, wGateIn.y2)}
            fill="none"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="2"
          />
          <path
            d={bezierPath(wGatePass.x1, wGatePass.y1, wOutcomeIn.x2, wOutcomeIn.y2)}
            fill="none"
            stroke="#22c55e"
            strokeWidth="2.4"
          />
          <path
            d={bezierPath(wGateFail.x1, wGateFail.y1, wOutcomeIn.x2 + 12, wOutcomeIn.y2 + 64)}
            fill="none"
            stroke="#f97316"
            strokeDasharray="4 4"
            strokeWidth="1.6"
            opacity="0.7"
          />
        </svg>

        {/* 1. WHEN... Trigger Node */}
        <div
          data-flow-node="trigger"
          onPointerDown={(e) => handleNodePointerDown("trigger", e)}
          style={{ left: pos.trigger.x, top: pos.trigger.y }}
          className="absolute w-[240px] cursor-grab rounded-2xl border border-black/10 bg-[#f4f4f5] p-3.5 text-[#0f0f0f] shadow-[0_14px_36px_rgba(0,0,0,0.45)] active:cursor-grabbing"
        >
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
                <p className="text-xs font-bold leading-snug">{cfg.triggerTitle}</p>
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

        {/* 2. SEND EMAIL Node */}
        <div
          data-flow-node="email"
          onPointerDown={(e) => handleNodePointerDown("email", e)}
          onClick={() => {
            if (!dragRef.current?.moved) onSetSidebarOpen(true);
          }}
          style={{ left: pos.email.x, top: pos.email.y }}
          className={`group absolute w-[252px] cursor-pointer rounded-2xl border bg-[#f4f4f5] p-3.5 text-[#0f0f0f] shadow-[0_14px_36px_rgba(0,0,0,0.45)] transition ${
            sidebarOpen
              ? "border-[#79ff72] ring-2 ring-[#79ff72]"
              : "border-black/10 hover:ring-2 hover:ring-[#fff100]"
          }`}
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
                <p className="text-xs font-bold leading-none">Send Email</p>
              </div>
            </div>
            <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#1D4ED8] group-hover:bg-[#0f0f0f] group-hover:text-[#fff100]">
              Edit
            </span>
          </div>
          <div className="space-y-2 rounded-xl border border-black/8 bg-white p-3">
            <p className="line-clamp-1 text-[11px] font-bold">{template.subject}</p>
            <p className="line-clamp-3 text-[11px] leading-relaxed text-[#525252]">
              {template.useRawHtml
                ? "Custom raw HTML body active — click to inspect."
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
            <span>{template.updatedAt ? "Saved in DB" : "Default"}</span>
            <span className="inline-flex items-center gap-1.5">
              Next Step
              <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#71717a]" />
            </span>
          </div>
        </div>

        {/* Sticky Note */}
        <div
          data-flow-node="note"
          onPointerDown={(e) => handleNodePointerDown("note", e)}
          style={{ left: pos.note.x, top: pos.note.y }}
          className="absolute w-[252px] cursor-grab rounded-2xl border border-[#e6d5b8] bg-[#fef3d6] p-3.5 text-[11px] leading-relaxed text-[#3b3326] shadow-lg active:cursor-grabbing"
        >
          {cfg.note}
        </div>

        {/* 3. GATE / CONDITION Node */}
        <div
          data-flow-node="gate"
          onPointerDown={(e) => handleNodePointerDown("gate", e)}
          style={{ left: pos.gate.x, top: pos.gate.y }}
          className="absolute w-[224px] cursor-grab rounded-2xl border border-black/10 bg-[#f4f4f5] p-3.5 text-[#0f0f0f] shadow-[0_14px_36px_rgba(0,0,0,0.45)] active:cursor-grabbing"
        >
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
        <div
          data-flow-node="outcome"
          onPointerDown={(e) => handleNodePointerDown("outcome", e)}
          style={{ left: pos.outcome.x, top: pos.outcome.y }}
          className="absolute w-[240px] cursor-grab rounded-2xl border border-black/10 bg-[#f4f4f5] p-3.5 text-[#0f0f0f] shadow-[0_14px_36px_rgba(0,0,0,0.45)] active:cursor-grabbing"
        >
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
              <p className="text-xs font-bold leading-none">{cfg.outcomeTitle}</p>
            </div>
          </div>
          <div className="space-y-2 rounded-xl border border-black/8 bg-white p-3">
            <p className="text-[11px] leading-relaxed text-[#525252]">
              {cfg.outcomeBody}
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (
                  onOpenNewsletter &&
                  (template.slug === "newsletter-welcome" ||
                    template.slug === "marketing" ||
                    template.isCustom)
                ) {
                  onOpenNewsletter();
                } else {
                  onSetSidebarOpen(true);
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
    </div>
  );
}
