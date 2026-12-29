"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Film,
  Image as ImageIcon,
  Instagram,
  Layers,
  Maximize2,
  Minus,
  Plus,
  UserPlus,
  Zap,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import type {
  CarouselCardItem,
  IgMedia,
  MatchMode,
  TriggerType,
} from "./types";

type NodeId = "trigger" | "followGate" | "reminder" | "mainMessage" | "followUp";

interface Pos {
  x: number;
  y: number;
}

const EMPTY_CARD: CarouselCardItem = {
  title: "",
  subtitle: "",
  imageUrl: "",
  buttonTitle: "View Offer",
  buttonUrl: "https://cylrc.com",
};

interface FlowCanvasViewProps {
  name: string;
  triggerType: TriggerType;
  setTriggerType: (v: TriggerType) => void;
  mediaId: string;
  setMediaId: (v: string) => void;
  media: IgMedia[];
  mediaThumbnail?: string;
  matchMode: MatchMode;
  setMatchMode: (v: MatchMode) => void;
  keywords: string;
  setKeywords: (v: string) => void;
  publicReplyEnabled: boolean;
  setPublicReplyEnabled: (v: boolean) => void;
  replyLines: [string, string, string];
  setReplyLines: React.Dispatch<React.SetStateAction<[string, string, string]>>;
  dmMessage: string;
  setDmMessage: (v: string) => void;
  buttonTitle: string;
  setButtonTitle: (v: string) => void;
  buttonUrl: string;
  setButtonUrl: (v: string) => void;
  button2Title: string;
  setButton2Title: (v: string) => void;
  button2Url: string;
  setButton2Url: (v: string) => void;
  messageFormat: "TEXT" | "CAROUSEL";
  setMessageFormat: (v: "TEXT" | "CAROUSEL") => void;
  carouselCards: CarouselCardItem[];
  setCarouselCards: React.Dispatch<React.SetStateAction<CarouselCardItem[]>>;
  requireFollow: boolean;
  setRequireFollow: (v: boolean) => void;
  followPromptMessage: string;
  setFollowPromptMessage: (v: string) => void;
  followButtonLabel: string;
  setFollowButtonLabel: (v: string) => void;
  notFollowingMessage: string;
  setNotFollowingMessage: (v: string) => void;
  followUpEnabled: boolean;
  setFollowUpEnabled: (v: boolean) => void;
  followUpDelayHours: number;
  setFollowUpDelayHours: (v: number) => void;
  followUpMessage: string;
  setFollowUpMessage: (v: string) => void;
  sends: number;
  clicks: number;
  pendingCount: number;
  ctrPercent: number;
  isActive: boolean;
}

function getDefaultPositions(requireFollow: boolean): Record<NodeId, Pos> {
  if (requireFollow) {
    return {
      trigger: { x: 48, y: 120 },
      followGate: { x: 365, y: 56 },
      reminder: { x: 365, y: 345 },
      mainMessage: { x: 695, y: 112 },
      followUp: { x: 1050, y: 145 },
    };
  }
  return {
    trigger: { x: 64, y: 110 },
    followGate: { x: 365, y: 56 },
    reminder: { x: 365, y: 345 },
    mainMessage: { x: 395, y: 140 },
    followUp: { x: 750, y: 165 },
  };
}

const NODE_WIDTH: Record<NodeId, number> = {
  trigger: 244,
  followGate: 246,
  reminder: 236,
  mainMessage: 264,
  followUp: 232,
};

function makeCurve(sx: number, sy: number, tx: number, ty: number) {
  const dx = Math.max(56, Math.abs(tx - sx) * 0.52);
  return `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;
}

export default function FlowCanvasView(props: FlowCanvasViewProps) {
  const {
    triggerType,
    setTriggerType,
    mediaId,
    setMediaId,
    media,
    mediaThumbnail,
    matchMode,
    setMatchMode,
    keywords,
    setKeywords,
    publicReplyEnabled,
    setPublicReplyEnabled,
    replyLines,
    setReplyLines,
    dmMessage,
    setDmMessage,
    buttonTitle,
    setButtonTitle,
    buttonUrl,
    setButtonUrl,
    button2Title,
    setButton2Title,
    button2Url,
    setButton2Url,
    messageFormat,
    setMessageFormat,
    carouselCards,
    setCarouselCards,
    requireFollow,
    setRequireFollow,
    followPromptMessage,
    setFollowPromptMessage,
    followButtonLabel,
    setFollowButtonLabel,
    notFollowingMessage,
    setNotFollowingMessage,
    followUpEnabled,
    setFollowUpEnabled,
    followUpDelayHours,
    setFollowUpDelayHours,
    followUpMessage,
    setFollowUpMessage,
    sends,
    clicks,
    pendingCount,
    ctrPercent,
    isActive,
  } = props;

  const [selectedNode, setSelectedNode] = useState<NodeId | null>(null);
  const [zoom, setZoom] = useState(0.95);
  const [pan, setPan] = useState<Pos>({ x: 0, y: 0 });
  const [positions, setPositions] = useState<Record<NodeId, Pos>>(() =>
    getDefaultPositions(requireFollow)
  );

  const dragRef = useRef<
    | {
        kind: "pan";
        startX: number;
        startY: number;
        origX: number;
        origY: number;
        moved: boolean;
      }
    | {
        kind: "node";
        id: NodeId;
        startX: number;
        startY: number;
        origX: number;
        origY: number;
        moved: boolean;
      }
    | null
  >(null);

  const kwList = useMemo(
    () =>
      keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
    [keywords]
  );
  const validCards = carouselCards.filter((c) => c.title.trim());

  const triggerTitle =
    triggerType === "COMMENT"
      ? `User comments on ${mediaId === "ALL" ? "any Post or Reel" : "your Post or Reel"}`
      : triggerType === "STORY_REPLY"
        ? "User replies to your Story"
        : triggerType === "STORY_MENTION"
          ? "User mentions you in a Story"
          : "User sends a Direct Message";

  const triggerSubtitle =
    triggerType === "COMMENT"
      ? "Post or Reel Comments"
      : triggerType === "STORY_REPLY"
        ? "Story Reply"
        : triggerType === "STORY_MENTION"
          ? "Story Mention"
          : "DM Keyword";

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-flow-node]")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: "pan",
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
  };

  const handleNodePointerDown = (
    id: NodeId,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: "node",
      id,
      startX: e.clientX,
      startY: e.clientY,
      origX: positions[id].x,
      origY: positions[id].y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;

    if (d.kind === "pan") {
      setPan({ x: d.origX + dx, y: d.origY + dy });
    } else {
      setPositions((prev) => ({
        ...prev,
        [d.id]: {
          x: Math.round(d.origX + dx / zoom),
          y: Math.round(d.origY + dy / zoom),
        },
      }));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    if (!d.moved) {
      if (d.kind === "node") setSelectedNode(d.id);
      if (d.kind === "pan") setSelectedNode(null);
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const resetView = () => {
    setZoom(0.95);
    setPan({ x: 0, y: 0 });
    setPositions(getDefaultPositions(requireFollow));
  };

  const toggleFollowGate = (next: boolean) => {
    setRequireFollow(next);
    setPositions((prev) => ({
      ...getDefaultPositions(next),
      trigger: prev.trigger,
    }));
    if (!next && (selectedNode === "followGate" || selectedNode === "reminder")) {
      setSelectedNode(null);
    }
  };

  // Compute exact dynamic connector paths between node port anchors
  const connectors: {
    id: string;
    d: string;
    stroke: string;
    dashed?: boolean;
    sx: number;
    sy: number;
    tx: number;
    ty: number;
    label?: string;
  }[] = [];

  const tPos = positions.trigger;
  const fgPos = positions.followGate;
  const rPos = positions.reminder;
  const mPos = positions.mainMessage;
  const fuPos = positions.followUp;

  if (requireFollow) {
    connectors.push({
      id: "trigger-fg",
      sx: tPos.x + NODE_WIDTH.trigger,
      sy: tPos.y + 132,
      tx: fgPos.x,
      ty: fgPos.y + 42,
      stroke: "#8a8a8f",
      d: makeCurve(
        tPos.x + NODE_WIDTH.trigger,
        tPos.y + 132,
        fgPos.x,
        fgPos.y + 42
      ),
    });
    connectors.push({
      id: "fg-main",
      sx: fgPos.x + NODE_WIDTH.followGate,
      sy: fgPos.y + 148,
      tx: mPos.x,
      ty: mPos.y + 52,
      stroke: "#22c55e",
      label: "Following",
      d: makeCurve(
        fgPos.x + NODE_WIDTH.followGate,
        fgPos.y + 148,
        mPos.x,
        mPos.y + 52
      ),
    });
    connectors.push({
      id: "fg-reminder",
      sx: fgPos.x + NODE_WIDTH.followGate,
      sy: fgPos.y + 184,
      tx: rPos.x + NODE_WIDTH.reminder,
      ty: rPos.y + 62,
      stroke: "#f59e0b",
      dashed: true,
      label: "Not yet",
      d: `M ${fgPos.x + NODE_WIDTH.followGate} ${fgPos.y + 184} C ${fgPos.x + NODE_WIDTH.followGate + 46} ${fgPos.y + 210}, ${rPos.x + NODE_WIDTH.reminder + 46} ${rPos.y + 26}, ${rPos.x + NODE_WIDTH.reminder} ${rPos.y + 62}`,
    });
  } else {
    connectors.push({
      id: "trigger-main",
      sx: tPos.x + NODE_WIDTH.trigger,
      sy: tPos.y + 132,
      tx: mPos.x,
      ty: mPos.y + 52,
      stroke: "#8a8a8f",
      d: makeCurve(
        tPos.x + NODE_WIDTH.trigger,
        tPos.y + 132,
        mPos.x,
        mPos.y + 52
      ),
    });
  }

  if (followUpEnabled) {
    const mainRight =
      mPos.x +
      NODE_WIDTH.mainMessage +
      (messageFormat === "CAROUSEL" && validCards.length > 0
        ? Math.min(2, validCards.length - 1) * 184
        : 0);
    connectors.push({
      id: "main-followup",
      sx: mainRight,
      sy: mPos.y + 168,
      tx: fuPos.x,
      ty: fuPos.y + 48,
      stroke: "#8a8a8f",
      d: makeCurve(mainRight, mPos.y + 168, fuPos.x, fuPos.y + 48),
    });
  }

  const pickablePosts = media.filter((item) => {
    const product = (item.media_product_type || "").toUpperCase();
    return triggerType === "STORY_REPLY"
      ? product === "STORY"
      : product !== "STORY";
  });

  const updateCard = (
    idx: number,
    key: keyof CarouselCardItem,
    value: string
  ) => {
    setCarouselCards((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [key]: value } : c))
    );
  };

  return (
    <div className="flex min-h-[calc(100vh-56px)] flex-1 flex-col lg:flex-row">
      {/* LEFT RAIL: Key metrics (default) OR Live Node Editor Drawer */}
      <aside className="w-full shrink-0 overflow-y-auto border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface)] p-5 lg:max-h-[calc(100vh-56px)] lg:w-[296px] lg:border-b-0 lg:border-r">
        {selectedNode === null ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--lg-text-primary)]">
                Key metrics
              </h2>
              <span className="rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--lg-text-secondary)]">
                All triggers
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <MetricTile label="Sends" value={`${sends}`} sub="times" />
              <MetricTile label="Clicks" value={`${clicks}`} />
              <MetricTile
                label="CTR"
                value={sends > 0 ? `${ctrPercent}%` : "0%"}
              />
              <MetricTile label="Pending" value={`${pendingCount}`} />
            </div>

            {/* Quick step toggles right inside Flow Builder */}
            <div className="space-y-2 border-t border-[var(--lg-glass-border)] pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                Flow Steps
              </p>
              <button
                type="button"
                onClick={() => toggleFollowGate(!requireFollow)}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-2.5 text-xs font-semibold transition hover:border-[#0084ff]"
              >
                <span className="inline-flex items-center gap-2">
                  <UserPlus className="h-3.5 w-3.5 text-[var(--lg-accent-text)]" />
                  Follow Gate Branch
                </span>
                <span
                  className="font-mono text-[10px]"
                  style={{
                    color: requireFollow
                      ? "var(--lg-positive-text)"
                      : "var(--lg-text-muted)",
                  }}
                >
                  {requireFollow ? "ON" : "OFF"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFollowUpEnabled(!followUpEnabled)}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-2.5 text-xs font-semibold transition hover:border-[#0084ff]"
              >
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[var(--lg-accent-text)]" />
                  +{followUpDelayHours}h Follow-Up
                </span>
                <span
                  className="font-mono text-[10px]"
                  style={{
                    color: followUpEnabled
                      ? "var(--lg-positive-text)"
                      : "var(--lg-text-muted)",
                  }}
                >
                  {followUpEnabled ? "ON" : "OFF"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMessageFormat(
                    messageFormat === "CAROUSEL" ? "TEXT" : "CAROUSEL"
                  );
                  setSelectedNode("mainMessage");
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-2.5 text-xs font-semibold transition hover:border-[#0084ff]"
              >
                <span className="inline-flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-[var(--lg-accent-text)]" />
                  Carousel Gallery
                </span>
                <span className="font-mono text-[10px] text-[var(--lg-accent-text)]">
                  {messageFormat === "CAROUSEL" ? "ON" : "OFF"}
                </span>
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[var(--lg-text-muted)]">
              Drag any card to rearrange the graph, drag empty grid space to
              pan, or click a card to edit it right here.
            </p>
          </div>
        ) : (
          /* IN-PLACE NODE EDITOR DRAWER */
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setSelectedNode(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Key metrics
            </button>

            {selectedNode === "trigger" && (
              <div className="space-y-3">
                <h2 className="text-sm font-bold">Edit Trigger</h2>
                <div className="flex gap-1 rounded-lg bg-[var(--lg-canvas)] p-1 text-[11px] font-semibold">
                  {(["COMMENT", "STORY_REPLY", "DM"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTriggerType(t);
                        setMediaId("ALL");
                        if (t !== "COMMENT") setPublicReplyEnabled(false);
                      }}
                      className={`flex-1 rounded-md py-1.5 ${
                        triggerType === t
                          ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                          : "text-[var(--lg-text-muted)]"
                      }`}
                    >
                      {t === "COMMENT" ? "Post" : t === "STORY_REPLY" ? "Story" : "DM"}
                    </button>
                  ))}
                </div>

                {triggerType !== "DM" && pickablePosts.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[var(--lg-text-muted)]">
                        Target post
                      </span>
                      <button
                        type="button"
                        onClick={() => setMediaId("ALL")}
                        className="font-semibold text-[var(--lg-accent-text)] hover:underline"
                      >
                        {mediaId === "ALL" ? "All selected" : "Use any"}
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {pickablePosts.slice(0, 6).map((item) => {
                        const thumb = item.thumbnail_url || item.media_url;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setMediaId(item.id)}
                            className={`aspect-square overflow-hidden rounded-lg border ${
                              mediaId === item.id
                                ? "border-[#0084ff] ring-2 ring-[#0084ff]/60"
                                : "border-[var(--lg-glass-border)] opacity-75"
                            }`}
                          >
                            {thumb ? (
                              <img
                                src={thumb}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-[var(--lg-surface-2)] text-[var(--lg-text-muted)]">
                                <Film className="h-3.5 w-3.5" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    Match mode
                  </label>
                  <JellySelect
                    ariaLabel="Keyword match mode"
                    value={matchMode}
                    onChange={(v) => setMatchMode(v as MatchMode)}
                    triggerClassName="bg-[var(--lg-canvas)] text-xs"
                    options={[
                      { value: "CONTAINS", label: "Contains" },
                      { value: "FUZZY", label: "Fuzzy (typo-safe)" },
                      { value: "EXACT", label: "Exact" },
                      { value: "ANY", label: "Any text" },
                    ]}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    Keywords
                  </label>
                  <input
                    disabled={matchMode === "ANY"}
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="link, kit, send"
                    className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-3 text-xs disabled:opacity-50"
                  />
                </div>

                {triggerType === "COMMENT" && (
                  <div className="space-y-2 border-t border-[var(--lg-glass-border)] pt-3">
                    <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
                      <span>Public comment replies</span>
                      <input
                        type="checkbox"
                        checked={publicReplyEnabled}
                        onChange={(e) => setPublicReplyEnabled(e.target.checked)}
                        style={{ accentColor: "var(--lg-accent-fill)" }}
                      />
                    </label>
                    {publicReplyEnabled &&
                      [0, 1, 2].map((i) => (
                        <input
                          key={i}
                          value={replyLines[i]}
                          onChange={(e) =>
                            setReplyLines((prev) => {
                              const next: [string, string, string] = [...prev];
                              next[i] = e.target.value;
                              return next;
                            })
                          }
                          placeholder={`Reply ${i + 1}`}
                          className="h-8 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2.5 text-xs"
                        />
                      ))}
                  </div>
                )}
              </div>
            )}

            {selectedNode === "followGate" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">Follow Gate Check</h2>
                  <button
                    type="button"
                    onClick={() => toggleFollowGate(false)}
                    className="text-[11px] font-semibold text-[var(--lg-negative-text)] hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    Ask to follow message
                  </label>
                  <textarea
                    rows={4}
                    maxLength={640}
                    value={followPromptMessage}
                    onChange={(e) => setFollowPromptMessage(e.target.value)}
                    className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-2.5 text-xs leading-relaxed"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    Confirm button label
                  </label>
                  <input
                    maxLength={20}
                    value={followButtonLabel}
                    onChange={(e) => setFollowButtonLabel(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-3 text-xs"
                  />
                </div>
              </div>
            )}

            {selectedNode === "reminder" && (
              <div className="space-y-3">
                <h2 className="text-sm font-bold">Not Following Reminder</h2>
                <textarea
                  rows={4}
                  maxLength={640}
                  value={notFollowingMessage}
                  onChange={(e) => setNotFollowingMessage(e.target.value)}
                  className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-2.5 text-xs leading-relaxed"
                />
              </div>
            )}

            {selectedNode === "mainMessage" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">Send Message</h2>
                  <div className="inline-flex rounded-md bg-[var(--lg-canvas)] p-0.5 text-[10px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setMessageFormat("TEXT")}
                      className={`rounded px-2 py-0.5 ${
                        messageFormat === "TEXT"
                          ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                          : "text-[var(--lg-text-muted)]"
                      }`}
                    >
                      Text
                    </button>
                    <button
                      type="button"
                      onClick={() => setMessageFormat("CAROUSEL")}
                      className={`rounded px-2 py-0.5 ${
                        messageFormat === "CAROUSEL"
                          ? "bg-[var(--lg-surface-2)] text-[var(--lg-text-primary)]"
                          : "text-[var(--lg-text-muted)]"
                      }`}
                    >
                      Carousel
                    </button>
                  </div>
                </div>

                {messageFormat === "TEXT" ? (
                  <>
                    <textarea
                      rows={4}
                      value={dmMessage}
                      onChange={(e) => setDmMessage(e.target.value)}
                      className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-2.5 text-xs leading-relaxed"
                    />
                    <input
                      value={buttonTitle}
                      maxLength={20}
                      onChange={(e) => setButtonTitle(e.target.value)}
                      placeholder="Button 1 label"
                      className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-3 text-xs"
                    />
                    <input
                      type="url"
                      value={buttonUrl}
                      onChange={(e) => setButtonUrl(e.target.value)}
                      placeholder="https://cylrc.com/link"
                      className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-3 text-xs"
                    />
                    <input
                      value={button2Title}
                      maxLength={20}
                      onChange={(e) => setButton2Title(e.target.value)}
                      placeholder="Button 2 label (optional)"
                      className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-3 text-xs"
                    />
                    <input
                      type="url"
                      value={button2Url}
                      onChange={(e) => setButton2Url(e.target.value)}
                      placeholder="https://cylrc.com/bonus"
                      className="h-9 w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-3 text-xs"
                    />
                  </>
                ) : (
                  <div className="space-y-2.5">
                    {carouselCards.map((card, i) => (
                      <div
                        key={i}
                        className="space-y-1.5 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-2.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--lg-text-muted)]">
                          <span>CARD {i + 1}</span>
                          {carouselCards.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setCarouselCards((p) =>
                                  p.filter((_, idx) => idx !== i)
                                )
                              }
                              className="text-[var(--lg-negative-text)]"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <input
                          value={card.title}
                          onChange={(e) =>
                            updateCard(i, "title", e.target.value)
                          }
                          placeholder="Title"
                          className="h-8 w-full rounded border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-xs"
                        />
                        <input
                          value={card.subtitle}
                          onChange={(e) =>
                            updateCard(i, "subtitle", e.target.value)
                          }
                          placeholder="Subtitle"
                          className="h-8 w-full rounded border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-xs"
                        />
                        <input
                          value={card.buttonTitle}
                          onChange={(e) =>
                            updateCard(i, "buttonTitle", e.target.value)
                          }
                          placeholder="Button"
                          className="h-8 w-full rounded border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-xs"
                        />
                      </div>
                    ))}
                    {carouselCards.length < 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCarouselCards((p) => [...p, { ...EMPTY_CARD }])
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--lg-accent-text)] hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add card
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedNode === "followUp" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">Follow-Up Nudge</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setFollowUpEnabled(false);
                      setSelectedNode(null);
                    }}
                    className="text-[11px] font-semibold text-[var(--lg-negative-text)] hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[var(--lg-text-muted)]">Delay:</span>
                  <input
                    type="number"
                    min={1}
                    max={23}
                    value={followUpDelayHours}
                    onChange={(e) =>
                      setFollowUpDelayHours(
                        Math.min(23, Math.max(1, Number(e.target.value) || 1))
                      )
                    }
                    className="h-8 w-16 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-2 text-center font-mono text-xs"
                  />
                  <span className="text-[var(--lg-text-muted)]">hour(s)</span>
                </div>
                <textarea
                  rows={4}
                  maxLength={640}
                  value={followUpMessage}
                  onChange={(e) => setFollowUpMessage(e.target.value)}
                  className="w-full rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] p-2.5 text-xs leading-relaxed"
                />
              </div>
            )}
          </div>
        )}
      </aside>

      {/* RIGHT PANNABLE DOT-GRID CANVAS */}
      <div
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="mc-dot-canvas relative min-h-[560px] flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "0 0",
          }}
          className="relative h-[680px] w-[1420px]"
        >
          {/* Dynamic SVG Bezier S-Curve Connectors + Port Dots */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            {connectors.map((c) => (
              <g key={c.id}>
                <path
                  d={c.d}
                  fill="none"
                  stroke={c.stroke}
                  strokeWidth={2}
                  strokeDasharray={c.dashed ? "5 4" : undefined}
                />
                <circle cx={c.sx} cy={c.sy} r={4.5} fill={c.stroke} />
                <circle cx={c.tx} cy={c.ty} r={4} fill={c.stroke} />
              </g>
            ))}
          </svg>

          {/* NODE 1: When... Trigger Card */}
          <div
            data-flow-node="trigger"
            onPointerDown={(e) => handleNodePointerDown("trigger", e)}
            style={{
              left: positions.trigger.x,
              top: positions.trigger.y,
              width: NODE_WIDTH.trigger,
            }}
            className={`absolute cursor-move select-none rounded-xl border bg-white p-3 text-[#18181b] shadow-xl transition-shadow ${
              selectedNode === "trigger"
                ? "border-[#0084ff] ring-2 ring-[#0084ff]"
                : "border-[#e4e4e7]"
            }`}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#52525b]">
              <Zap className="h-3.5 w-3.5 text-[#18181b]" aria-hidden="true" />
              When...
            </div>

            <div
              className={`mt-2 rounded-lg border p-2.5 ${
                isActive
                  ? "border-[#86efac] bg-[#f0fdf4]"
                  : "border-[#e4e4e7] bg-[#f4f4f5]"
              }`}
            >
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white">
                  <Instagram className="h-3 w-3" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] font-semibold leading-snug text-[#18181b]">
                      {triggerTitle}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[10px] text-[#71717a]">
                    {triggerSubtitle}
                  </p>
                </div>
              </div>

              {matchMode !== "ANY" && kwList.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {kwList.slice(0, 4).map((kw) => (
                    <span
                      key={kw}
                      className="rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#18181b] ring-1 ring-black/10"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {mediaThumbnail && (
                <img
                  src={mediaThumbnail}
                  alt=""
                  draggable={false}
                  className="mt-2 h-14 w-full rounded-md object-cover"
                />
              )}
            </div>

            <div className="mt-2.5 flex items-center justify-end gap-1.5 text-[10px] font-semibold text-[#71717a]">
              <span>Then</span>
              <span className="h-2.5 w-2.5 rounded-full border border-[#8a8a8f] bg-white" />
            </div>
          </div>

          {/* OPTIONAL NODE 2: Follow Gate Branching Card */}
          {requireFollow && (
            <>
              <div
                data-flow-node="followGate"
                onPointerDown={(e) => handleNodePointerDown("followGate", e)}
                style={{
                  left: positions.followGate.x,
                  top: positions.followGate.y,
                  width: NODE_WIDTH.followGate,
                }}
                className={`absolute cursor-move select-none rounded-xl border bg-white p-3 text-[#18181b] shadow-xl transition-shadow ${
                  selectedNode === "followGate"
                    ? "border-[#0084ff] ring-2 ring-[#0084ff]"
                    : "border-[#e4e4e7]"
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1d4ed8]">
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Follow Gate Check
                </div>
                <p className="mt-2 line-clamp-2 rounded-lg bg-[#f4f4f5] p-2 text-[10px] leading-snug text-[#27272a]">
                  {followPromptMessage}
                </p>
                <div className="mt-2 rounded-md border border-[#d4d4d8] px-2 py-1 text-center text-[10px] font-semibold">
                  {followButtonLabel || "Yes, I followed!"}
                </div>

                {/* Dual branch outgoing ports */}
                <div className="mt-2.5 space-y-1.5 border-t border-[#f0f0f0] pt-2 text-[10px] font-semibold">
                  <div className="flex items-center justify-end gap-1.5 text-[#16a34a]">
                    <span>Following</span>
                    <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]" />
                  </div>
                  <div className="flex items-center justify-end gap-1.5 text-[#d97706]">
                    <span>Not following</span>
                    <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
                  </div>
                </div>
              </div>

              {/* NODE 2B: Not-Following Reminder DM */}
              <div
                data-flow-node="reminder"
                onPointerDown={(e) => handleNodePointerDown("reminder", e)}
                style={{
                  left: positions.reminder.x,
                  top: positions.reminder.y,
                  width: NODE_WIDTH.reminder,
                }}
                className={`absolute cursor-move select-none rounded-xl border bg-white p-3 text-[#18181b] shadow-xl transition-shadow ${
                  selectedNode === "reminder"
                    ? "border-[#0084ff] ring-2 ring-[#0084ff]"
                    : "border-[#fde68a]"
                }`}
              >
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#b45309]">
                  <Instagram className="h-3 w-3" aria-hidden="true" />
                  Reminder DM (Retry)
                </div>
                <p className="mt-2 line-clamp-3 rounded-lg bg-[#fffbeb] p-2 text-[10px] leading-snug text-[#27272a]">
                  {notFollowingMessage}
                </p>
              </div>
            </>
          )}

          {/* NODE 3: Send Message (+ side-by-side Carousel cards!) */}
          <div
            data-flow-node="mainMessage"
            onPointerDown={(e) => handleNodePointerDown("mainMessage", e)}
            style={{
              left: positions.mainMessage.x,
              top: positions.mainMessage.y,
            }}
            className="absolute flex cursor-move select-none items-start gap-3"
          >
            <div
              style={{ width: NODE_WIDTH.mainMessage }}
              className={`rounded-xl border bg-white p-3 text-[#18181b] shadow-xl transition-shadow ${
                selectedNode === "mainMessage"
                  ? "border-[#0084ff] ring-2 ring-[#0084ff]"
                  : "border-[#e4e4e7]"
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#52525b]">
                <Instagram
                  className="h-3.5 w-3.5 text-[#d62976]"
                  aria-hidden="true"
                />
                Send Message
              </div>

              {/* ManyChat inline stats bar */}
              <div className="mt-2 grid grid-cols-3 gap-1 border-y border-[#f0f0f0] py-1.5 text-center">
                <div>
                  <p className="font-mono text-xs font-bold tabular-nums text-[#0084ff]">
                    {sends}
                  </p>
                  <p className="text-[9px] text-[#71717a]">Sent</p>
                </div>
                <div>
                  <p className="font-mono text-xs font-bold tabular-nums text-[#18181b]">
                    {clicks}
                  </p>
                  <p className="text-[9px] text-[#71717a]">Clicks</p>
                </div>
                <div>
                  <p className="font-mono text-xs font-bold tabular-nums text-[#16a34a]">
                    {ctrPercent}%
                  </p>
                  <p className="text-[9px] text-[#71717a]">CTR</p>
                </div>
              </div>

              {messageFormat === "CAROUSEL" && validCards.length > 0 ? (
                <div className="mt-2.5 overflow-hidden rounded-lg border border-[#e4e4e7] bg-[#fafafa]">
                  {validCards[0].imageUrl ? (
                    <img
                      src={validCards[0].imageUrl}
                      alt=""
                      draggable={false}
                      className="h-28 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-24 items-center justify-center bg-[#f4f4f5] text-[#a1a1aa]">
                      <ImageIcon className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}
                  <div className="space-y-1 p-2.5">
                    <p className="truncate text-[11px] font-semibold">
                      {validCards[0].title}
                    </p>
                    <p className="line-clamp-2 text-[10px] text-[#71717a]">
                      {validCards[0].subtitle}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between rounded border border-[#d4d4d8] bg-white px-2 py-1 text-[10px] font-semibold">
                      <span className="truncate">
                        {validCards[0].buttonTitle || "View"}
                      </span>
                      <span className="rounded bg-[#e0f2fe] px-1 py-0.5 font-mono text-[8px] text-[#0369a1]">
                        CTR {ctrPercent}%
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2">
                  <p className="line-clamp-4 rounded-lg bg-[#f4f4f5] p-2.5 text-[11px] leading-snug text-[#27272a]">
                    {dmMessage || "Write your DM message."}
                  </p>
                  {buttonTitle && buttonUrl && (
                    <div className="flex items-center justify-between gap-1 rounded-md border border-[#d4d4d8] px-2.5 py-1.5 text-[10px] font-semibold">
                      <span className="truncate">{buttonTitle}</span>
                      <span className="shrink-0 rounded bg-[#e0f2fe] px-1.5 py-0.5 font-mono text-[9px] text-[#0369a1]">
                        CTR {ctrPercent}%
                      </span>
                    </div>
                  )}
                  {button2Title && (
                    <div className="rounded-md border border-[#d4d4d8] px-2.5 py-1.5 text-center text-[10px] font-semibold">
                      {button2Title}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-2.5 flex items-center justify-end gap-1.5 text-[10px] font-semibold text-[#71717a]">
                <span>Next Step</span>
                <span className="h-2.5 w-2.5 rounded-full border border-[#8a8a8f] bg-white" />
              </div>
            </div>

            {/* Extra Carousel cards peeking side-by-side (ManyChat exact style!) */}
            {messageFormat === "CAROUSEL" &&
              validCards.slice(1, 3).map((card, i) => (
                <div
                  key={i}
                  className="mt-14 w-[172px] shrink-0 overflow-hidden rounded-xl border border-[#e4e4e7] bg-white text-[#18181b] shadow-lg"
                >
                  {card.imageUrl ? (
                    <img
                      src={card.imageUrl}
                      alt=""
                      draggable={false}
                      className="h-28 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-24 items-center justify-center bg-[#f4f4f5] text-[#a1a1aa]">
                      <ImageIcon className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}
                  <div className="space-y-1 p-2.5">
                    <p className="truncate text-[11px] font-semibold">
                      {card.title}
                    </p>
                    <p className="line-clamp-2 text-[10px] text-[#71717a]">
                      {card.subtitle}
                    </p>
                    <div className="mt-1.5 rounded border border-[#d4d4d8] px-2 py-1 text-center text-[10px] font-semibold">
                      {card.buttonTitle || "View"}
                    </div>
                  </div>
                </div>
              ))}
          </div>

          {/* OPTIONAL NODE 4: +23h Follow-Up */}
          {followUpEnabled && (
            <div
              data-flow-node="followUp"
              onPointerDown={(e) => handleNodePointerDown("followUp", e)}
              style={{
                left: positions.followUp.x,
                top: positions.followUp.y,
                width: NODE_WIDTH.followUp,
              }}
              className={`absolute cursor-move select-none rounded-xl border border-dashed bg-white p-3 text-[#18181b] shadow-xl transition-shadow ${
                selectedNode === "followUp"
                  ? "border-[#0084ff] ring-2 ring-[#0084ff]"
                  : "border-[#a1a1aa]"
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#52525b]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                +{followUpDelayHours}h Follow-Up
              </div>
              <p className="mt-2 line-clamp-3 rounded-lg bg-[#f4f4f5] p-2.5 text-[11px] leading-snug text-[#27272a]">
                {followUpMessage || "Checking in — did you grab the link?"}
              </p>
            </div>
          )}
        </div>

        {/* Bottom-right Zoom & Fit Toolbar */}
        <div className="absolute bottom-5 right-5 flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-[#262626] p-1 shadow-lg">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="font-mono text-[9px] text-white/60">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Fit and reset layout"
            title="Reset layout"
            className="flex h-8 w-8 items-center justify-center rounded-lg border-t border-white/10 pt-1 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function MetricTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-3">
      <p className="text-[11px] font-medium text-[var(--lg-text-muted)]">
        {label}
      </p>
      <div className="mt-1.5 flex items-center justify-between gap-1">
        <div className="flex items-baseline gap-1">
          <span className="font-mono text-xl font-semibold tabular-nums text-[var(--lg-text-primary)]">
            {value}
          </span>
          {sub && (
            <span className="text-[10px] text-[var(--lg-text-muted)]">
              {sub}
            </span>
          )}
        </div>
        <ChevronRight
          className="h-3.5 w-3.5 text-[var(--lg-text-muted)]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
