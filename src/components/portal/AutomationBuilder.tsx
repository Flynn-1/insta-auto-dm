"use client";

import React, { useRef, useState } from "react";
import {
  ArrowLeft,
  Image as ImageIcon,
  Layers,
  Link2,
  Plus,
  Trash2,
  UserPlus,
  Video,
} from "lucide-react";
import type { Account, MediaItem, RuleFormValues } from "./types";

function previewText(text: string): string {
  return text.replace(/\{username\}/gi, "@maya.studio");
}

export default function AutomationBuilder({
  initialValues,
  editingRuleId,
  media,
  selectedAccount,
  saving,
  onSave,
  onCancel,
}: {
  initialValues: RuleFormValues;
  editingRuleId: string | null;
  media: MediaItem[];
  selectedAccount?: Account;
  saving: boolean;
  onSave: (values: RuleFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<RuleFormValues>(initialValues);
  const [showButton2, setShowButton2] = useState(
    Boolean(initialValues.button2Title || initialValues.button2Url)
  );
  const dmTextareaRef = useRef<HTMLTextAreaElement>(null);

  const update = <K extends keyof RuleFormValues>(
    key: K,
    value: RuleFormValues[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const insertUsernameToken = () => {
    const el = dmTextareaRef.current;
    if (!el) {
      update("dmMessage", `${form.dmMessage} {username}`.trimStart());
      return;
    }
    const start = el.selectionStart ?? form.dmMessage.length;
    const end = el.selectionEnd ?? form.dmMessage.length;
    const next =
      form.dmMessage.slice(0, start) +
      "{username}" +
      form.dmMessage.slice(end);
    update("dmMessage", next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + "{username}".length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(form);
  };

  const replyLines = form.publicReplyText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted transition hover:bg-surface-hover hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to automations
        </button>
        <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
          {editingRuleId ? "Editing rule" : "New automation"}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <form
          onSubmit={handleSubmit}
          className="hairline-border card-elevation space-y-5 rounded-2xl bg-surface p-5 sm:p-6 lg:col-span-7"
        >
          {/* Basics */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="builder-name"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Automation name
              </label>
              <input
                id="builder-name"
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Reel Freebie Link"
                className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3.5 text-sm text-ink placeholder:text-stone-400"
              />
            </div>

            <div>
              <label
                htmlFor="builder-trigger"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Trigger type
              </label>
              <select
                id="builder-trigger"
                value={form.triggerType}
                onChange={(e) =>
                  update(
                    "triggerType",
                    e.target.value as "COMMENT" | "DM" | "STORY_REPLY"
                  )
                }
                className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
              >
                <option value="COMMENT">Comment on Post / Reel</option>
                <option value="DM">Incoming Direct Message</option>
                <option value="STORY_REPLY">Instagram Story Reply</option>
              </select>
            </div>
          </div>

          {/* Visual Post / Reel Picker */}
          {form.triggerType === "COMMENT" && (
            <div>
              <p className="mb-2 text-sm font-medium text-ink">
                Target post or Reel
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => update("mediaId", "ALL")}
                  className={`flex min-h-[60px] items-center gap-3 rounded-xl border p-3 text-left transition ${
                    form.mediaId === "ALL"
                      ? "border-[#111827] bg-canvas ring-1 ring-[#111827]"
                      : "border-black/[0.09] bg-surface hover:bg-canvas/60"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sidebar text-ink">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      All posts &amp; Reels
                    </p>
                    <p className="text-xs text-muted">
                      Trigger on any matching comment
                    </p>
                  </div>
                </button>

                {media.map((m) => {
                  const isSelected = form.mediaId === m.id;
                  const MediaIcon =
                    m.media_type === "VIDEO" ? Video : ImageIcon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => update("mediaId", m.id)}
                      className={`flex min-h-[60px] items-center gap-3 rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? "border-[#111827] bg-canvas ring-1 ring-[#111827]"
                          : "border-black/[0.09] bg-surface hover:bg-canvas/60"
                      }`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sidebar text-muted">
                        {m.thumbnail_url || m.media_url ? (
                          <img
                            src={m.thumbnail_url || m.media_url}
                            alt=""
                            className="h-10 w-10 object-cover"
                          />
                        ) : (
                          <MediaIcon className="h-4 w-4" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] font-semibold uppercase text-muted">
                          {m.media_type}
                        </p>
                        <p className="truncate text-xs font-medium text-ink">
                          {m.caption || m.id}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Keyword Matching */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="builder-match"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Match mode
              </label>
              <select
                id="builder-match"
                value={form.matchMode}
                onChange={(e) =>
                  update(
                    "matchMode",
                    e.target.value as "CONTAINS" | "EXACT" | "ANY"
                  )
                }
                className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3 text-sm text-ink"
              >
                <option value="CONTAINS">Contains keyword</option>
                <option value="EXACT">Exact match</option>
                <option value="ANY">Any text</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="builder-keywords"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Keywords (comma-separated)
              </label>
              <input
                id="builder-keywords"
                disabled={form.matchMode === "ANY"}
                value={form.keywords}
                onChange={(e) => update("keywords", e.target.value)}
                placeholder="link, guide, pdf"
                className="hairline-border h-11 w-full rounded-[10px] bg-canvas/50 px-3.5 text-sm text-ink disabled:opacity-50"
              />
            </div>
          </div>

          {/* DM Message + Personalization */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="builder-dm"
                className="text-sm font-medium text-ink"
              >
                Auto-DM message
              </label>
              <button
                type="button"
                onClick={insertUsernameToken}
                className="hairline-border inline-flex items-center gap-1 rounded-md bg-sidebar px-2 py-1 font-mono text-[11px] font-medium text-ink transition hover:bg-surface-hover"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                {"{username}"}
              </button>
            </div>
            <textarea
              ref={dmTextareaRef}
              id="builder-dm"
              required
              rows={3}
              value={form.dmMessage}
              onChange={(e) => update("dmMessage", e.target.value)}
              className="hairline-border w-full rounded-[10px] bg-canvas/50 px-3.5 py-2.5 text-sm leading-relaxed text-ink"
            />
          </div>

          {/* CTA Link Buttons (up to 2) + Track Clicks */}
          <div className="space-y-3 rounded-xl bg-sidebar p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink">
                Link buttons (up to 2)
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  checked={form.trackLinks}
                  onChange={(e) => update("trackLinks", e.target.checked)}
                  className="h-4 w-4 rounded accent-[#111827]"
                />
                Track clicks &amp; CTR
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="builder-btn1-title"
                  className="mb-1 block text-xs font-medium text-muted"
                >
                  Button 1 label (max 20)
                </label>
                <input
                  id="builder-btn1-title"
                  maxLength={20}
                  value={form.buttonTitle}
                  onChange={(e) => update("buttonTitle", e.target.value)}
                  placeholder="Download Guide"
                  className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3 text-sm text-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="builder-btn1-url"
                  className="mb-1 block text-xs font-medium text-muted"
                >
                  Button 1 URL
                </label>
                <input
                  id="builder-btn1-url"
                  type="url"
                  value={form.buttonUrl}
                  onChange={(e) => update("buttonUrl", e.target.value)}
                  placeholder="https://cylrc.com/guide"
                  className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3 text-sm text-ink"
                />
              </div>
            </div>

            {showButton2 ? (
              <div className="space-y-2 border-t border-black/[0.08] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    Button 2 (optional)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowButton2(false);
                      update("button2Title", "");
                      update("button2Url", "");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#991B1B] hover:underline"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Remove
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    aria-label="Button 2 label"
                    maxLength={20}
                    value={form.button2Title}
                    onChange={(e) => update("button2Title", e.target.value)}
                    placeholder="Watch Tutorial"
                    className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3 text-sm text-ink"
                  />
                  <input
                    aria-label="Button 2 URL"
                    type="url"
                    value={form.button2Url}
                    onChange={(e) => update("button2Url", e.target.value)}
                    placeholder="https://cylrc.com/video"
                    className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3 text-sm text-ink"
                  />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowButton2(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add second button
              </button>
            )}
          </div>

          {/* Rotating Public Comment Replies */}
          {form.triggerType === "COMMENT" && (
            <div className="rounded-xl bg-sidebar p-4">
              <label className="flex min-h-[28px] cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.publicReplyEnabled}
                  onChange={(e) =>
                    update("publicReplyEnabled", e.target.checked)
                  }
                  className="h-4 w-4 rounded accent-[#111827]"
                />
                Rotate public comment replies
              </label>
              {form.publicReplyEnabled && (
                <div className="mt-3">
                  <label
                    htmlFor="builder-public-replies"
                    className="mb-1 block text-xs text-muted"
                  >
                    One reply per line ({replyLines.length} variation
                    {replyLines.length === 1 ? "" : "s"} — picked at random)
                  </label>
                  <textarea
                    id="builder-public-replies"
                    rows={3}
                    value={form.publicReplyText}
                    onChange={(e) => update("publicReplyText", e.target.value)}
                    placeholder={
                      "Just sent it to your DMs!\nCheck your message requests!"
                    }
                    className="hairline-border w-full rounded-[10px] bg-surface px-3 py-2 text-sm text-ink"
                  />
                </div>
              )}
            </div>
          )}

          {/* Follow Gate */}
          <div className="rounded-xl bg-sidebar p-4">
            <label className="flex min-h-[28px] cursor-pointer items-start gap-2.5 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={form.requireFollow}
                onChange={(e) => update("requireFollow", e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#111827]"
              />
              <span>
                <span className="inline-flex items-center gap-1.5">
                  <UserPlus
                    className="h-4 w-4 text-[#1D4ED8]"
                    aria-hidden="true"
                  />
                  Require follow before sending DM (Follow Gate)
                </span>
                <span className="mt-0.5 block text-xs font-normal text-muted">
                  Asks users to follow first and verifies via Meta API before
                  unlocking your links.
                </span>
              </span>
            </label>

            <div
              aria-hidden={!form.requireFollow}
              className={`grid transition-[grid-template-rows,opacity,margin] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                form.requireFollow
                  ? "mt-4 grid-rows-[1fr] opacity-100"
                  : "pointer-events-none mt-0 grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="-m-1 overflow-hidden p-1">
                <div className="space-y-3 border-t border-black/[0.08] pt-3">
                  <div>
                    <label
                      htmlFor="builder-follow-prompt"
                      className="mb-1 block text-xs font-medium text-ink"
                    >
                      Ask-to-follow DM
                    </label>
                    <textarea
                      id="builder-follow-prompt"
                      rows={2}
                      maxLength={640}
                      tabIndex={form.requireFollow ? 0 : -1}
                      value={form.followPromptMessage}
                      onChange={(e) =>
                        update("followPromptMessage", e.target.value)
                      }
                      className="hairline-border w-full rounded-[10px] bg-surface px-3 py-2 text-sm text-ink"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="builder-follow-btn"
                      className="mb-1 block text-xs font-medium text-ink"
                    >
                      Verify button label (max 20)
                    </label>
                    <input
                      id="builder-follow-btn"
                      maxLength={20}
                      tabIndex={form.requireFollow ? 0 : -1}
                      value={form.followButtonLabel}
                      onChange={(e) =>
                        update("followButtonLabel", e.target.value)
                      }
                      className="hairline-border h-11 w-full rounded-[10px] bg-surface px-3 text-sm text-ink"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="builder-not-following"
                      className="mb-1 block text-xs font-medium text-ink"
                    >
                      Reminder if not following yet
                    </label>
                    <textarea
                      id="builder-not-following"
                      rows={2}
                      maxLength={640}
                      tabIndex={form.requireFollow ? 0 : -1}
                      value={form.notFollowingMessage}
                      onChange={(e) =>
                        update("notFollowingMessage", e.target.value)
                      }
                      className="hairline-border w-full rounded-[10px] bg-surface px-3 py-2 text-sm text-ink"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-black/[0.08] pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="hairline-border inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-[#111827] px-5 text-sm font-semibold text-white transition hover:bg-[#1F2937] active:scale-[0.97] disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingRuleId
                  ? "Update automation"
                  : "Save automation"}
            </button>
          </div>
        </form>

        {/* Right column: Sticky Instagram Phone DM Preview */}
        <div className="lg:sticky lg:top-[84px] lg:col-span-5">
          <section className="hairline-border card-elevation rounded-2xl bg-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">
                Live DM preview
              </h3>
              <span className="text-xs text-muted">
                as @maya.studio
              </span>
            </div>

            <div className="mx-auto max-w-[340px] rounded-[24px] border border-black/[0.12] bg-canvas p-4">
              <div className="mb-3 flex items-center gap-2.5 border-b border-black/[0.08] pb-2.5">
                <div
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111827] text-xs font-semibold uppercase text-white"
                >
                  {(selectedAccount?.username || "a").slice(0, 1)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">
                    @{selectedAccount?.username || "your_account"}
                  </p>
                  <p className="text-[11px] text-muted">Instagram</p>
                </div>
              </div>

              <div className="space-y-3">
                {form.requireFollow && (
                  <>
                    <div className="hairline-border rounded-2xl rounded-tl-sm bg-surface p-3.5 text-sm leading-relaxed text-ink shadow-sm">
                      <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#1D4ED8]">
                        Step 1 · Follow Check
                      </p>
                      <p className="whitespace-pre-wrap">
                        {previewText(
                          form.followPromptMessage ||
                            "Please follow us first, then tap below."
                        )}
                      </p>
                      <div className="mt-3 flex min-h-[38px] items-center justify-center rounded-lg bg-sidebar px-3 text-xs font-semibold text-ink">
                        {form.followButtonLabel || "Yes, I followed!"}
                      </div>
                    </div>
                    <p className="text-center text-[11px] text-muted">
                      Not following yet → sends reminder &amp; re-checks
                    </p>
                  </>
                )}

                <div className="hairline-border rounded-2xl rounded-tl-sm bg-surface p-3.5 text-sm leading-relaxed text-ink shadow-sm">
                  {form.requireFollow && (
                    <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#166534]">
                      Step 2 · Follow Verified
                    </p>
                  )}
                  <p className="whitespace-pre-wrap">
                    {previewText(
                      form.dmMessage || "Write your automated reply message..."
                    )}
                  </p>

                  {(form.buttonTitle && form.buttonUrl) ||
                  (form.button2Title && form.button2Url) ? (
                    <div className="mt-3 space-y-2">
                      {form.buttonTitle && form.buttonUrl && (
                        <div className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-sidebar px-3 text-xs font-semibold text-[#1D4ED8]">
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="truncate">{form.buttonTitle}</span>
                        </div>
                      )}
                      {form.button2Title && form.button2Url && (
                        <div className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-sidebar px-3 text-xs font-semibold text-[#1D4ED8]">
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="truncate">{form.button2Title}</span>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
