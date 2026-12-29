"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  HelpCircle,
  Image as ImageIcon,
  Instagram,
  Layers,
  Link2,
  MessageSquare,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Type,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import type {
  CarouselCardItem,
  IgMedia,
  MatchMode,
  TriggerType,
} from "./types";

export type FlowNodeId = "trigger" | "openingDm" | "mainMessage";

export interface Pos {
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
  onUndo?: () => void;
  onRedo?: () => void;
  onAutoArrangeSignal?: number;
}

function getDefaultPositions(requireFollow: boolean): Record<FlowNodeId, Pos> {
  if (requireFollow) {
    return {
      openingDm: { x: 185, y: 76 },
      trigger: { x: 185, y: 318 },
      mainMessage: { x: 760, y: 170 },
    };
  }
  return {
    openingDm: { x: 185, y: 76 },
    trigger: { x: 155, y: 185 },
    mainMessage: { x: 640, y: 145 },
  };
}

const NODE_WIDTH: Record<FlowNodeId, number> = {
  openingDm: 256,
  trigger: 266,
  mainMessage: 268,
};

function makeCurve(sx: number, sy: number, tx: number, ty: number) {
  const dx = Math.max(84, Math.abs(tx - sx) * 0.48);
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
    ctrPercent,
  } = props;

  const [selectedNode, setSelectedNode] = useState<FlowNodeId | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingButtonIdx, setEditingButtonIdx] = useState<0 | 1 | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [zoom, setZoom] = useState(0.95);
  const [pan, setPan] = useState<Pos>({ x: 0, y: 0 });
  const [positions, setPositions] = useState<Record<FlowNodeId, Pos>>(() =>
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
        id: FlowNodeId;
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
      ? `User comments on your ${mediaId === "ALL" ? "Post or Reel" : "selected Post"}`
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
    if ((e.target as HTMLElement).closest("[data-flow-ui]")) return;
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
    id: FlowNodeId,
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
      if (d.kind === "node") {
        setSelectedNode(d.id);
        setSidebarOpen(true);
        setEditingButtonIdx(null);
      } else {
        setSelectedNode(null);
        setEditingButtonIdx(null);
      }
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }
  };

  const autoArrange = () => {
    setZoom(0.95);
    setPan({ x: 0, y: 0 });
    setPositions(getDefaultPositions(requireFollow));
  };

  const openStep = (id: FlowNodeId) => {
    setSelectedNode(id);
    setSidebarOpen(true);
    setEditingButtonIdx(null);
    setShowAddMenu(false);
  };

  // Compute exact ManyChat-style smooth Bézier connectors
  const tPos = positions.trigger;
  const oPos = positions.openingDm;
  const mPos = positions.mainMessage;

  const connectors: {
    id: string;
    sx: number;
    sy: number;
    tx: number;
    ty: number;
    d: string;
    filled?: boolean;
  }[] = [];

  if (requireFollow) {
    // Opening DM button -> Main Message top-left edge
    const oSx = oPos.x + NODE_WIDTH.openingDm;
    const oSy = oPos.y + 148;
    const mTx = mPos.x;
    const mTy = mPos.y + 44;
    connectors.push({
      id: "opening-main",
      sx: oSx,
      sy: oSy,
      tx: mTx,
      ty: mTy,
      d: makeCurve(oSx, oSy, mTx, mTy),
      filled: true,
    });
    // Trigger Then -> Main Message top-left edge (matches ManyChat reference curve)
    const tSx = tPos.x + NODE_WIDTH.trigger;
    const tSy = tPos.y + 186;
    connectors.push({
      id: "trigger-main",
      sx: tSx,
      sy: tSy,
      tx: mTx,
      ty: mTy,
      d: makeCurve(tSx, tSy, mTx, mTy),
      filled: true,
    });
  } else {
    const tSx = tPos.x + NODE_WIDTH.trigger;
    const tSy = tPos.y + 186;
    const mTx = mPos.x;
    const mTy = mPos.y + 44;
    connectors.push({
      id: "trigger-main",
      sx: tSx,
      sy: tSy,
      tx: mTx,
      ty: mTy,
      d: makeCurve(tSx, tSy, mTx, mTy),
      filled: true,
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

  const hasBtn1 = Boolean(buttonTitle.trim());
  const hasBtn2 = Boolean(button2Title.trim());
  const dmMaxChars = hasBtn1 || hasBtn2 ? 640 : 1000;
  const openBtnTitle = editingButtonIdx === 1 ? button2Title : buttonTitle;
  const openBtnUrl = editingButtonIdx === 1 ? button2Url : buttonUrl;

  return (
    <div className="relative flex min-h-[calc(100vh-56px)] flex-1 bg-[#1e1e1e]">
      {/* LEFT-RAIL INSPECTOR DRAWER (dark plum header matching ManyChat edit view) */}
      {sidebarOpen && (
        <aside
          data-flow-ui="sidebar"
          className="relative z-20 flex w-[304px] shrink-0 flex-col border-r border-white/10 bg-[#181818] text-white"
        >
          {/* Subtle dark plum drawer header */}
          <div className="flex h-12 items-center justify-center gap-2 bg-[#341f37] px-4">
            <h2 className="text-sm font-semibold">
              {selectedNode === "trigger"
                ? "When..."
                : selectedNode === "openingDm"
                  ? "Send Message"
                  : selectedNode === "mainMessage"
                    ? "Send Message"
                    : "Flow Summary"}
            </h2>
            <Pencil className="h-3.5 w-3.5 text-white/60" aria-hidden="true" />
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
            {/* NO NODE SELECTED: Metrics & Quick overview */}
            {!selectedNode && (
              <div className="space-y-4">
                <p className="text-xs font-semibold text-white/60">
                  Key metrics
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-white/10 bg-[#232323] p-3">
                    <p className="text-[11px] text-white/55">Sends</p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                      {sends}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#232323] p-3">
                    <p className="text-[11px] text-white/55">Clicks</p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                      {clicks}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#232323] p-3">
                    <p className="text-[11px] text-white/55">CTR</p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                      {sends > 0 ? `${ctrPercent}%` : "0%"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#232323] p-3">
                    <p className="text-[11px] text-white/55">Steps</p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                      {requireFollow ? 3 : 2}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-white/50">
                  Click any card on the canvas to edit its message, buttons,
                  delay, or trigger rules right here.
                </p>
              </div>
            )}

            {/* TRIGGER INSPECTOR */}
            {selectedNode === "trigger" && (
              <div className="space-y-3.5">
                <div className="flex gap-1 rounded-lg bg-[#232323] p-1 text-[11px] font-semibold">
                  {(["COMMENT", "STORY_REPLY", "DM"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTriggerType(t);
                        setMediaId("ALL");
                        if (t !== "COMMENT") setPublicReplyEnabled(false);
                      }}
                      className={`flex-1 rounded py-1.5 transition ${
                        triggerType === t
                          ? "bg-[#3a3a3c] text-white"
                          : "text-white/55 hover:text-white"
                      }`}
                    >
                      {t === "COMMENT" ? "Post" : t === "STORY_REPLY" ? "Story" : "DM"}
                    </button>
                  ))}
                </div>

                {triggerType !== "DM" && pickablePosts.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-white/60">Target post</span>
                      <button
                        type="button"
                        onClick={() => setMediaId("ALL")}
                        className="font-semibold text-[#4da6ff] hover:underline"
                      >
                        {mediaId === "ALL" ? "Any selected" : "Use any"}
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
                            className={`aspect-square overflow-hidden rounded-md border ${
                              mediaId === item.id
                                ? "border-[#22c55e] ring-1 ring-[#22c55e]"
                                : "border-white/10 opacity-75"
                            }`}
                          >
                            {thumb ? (
                              <img
                                src={thumb}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-[#262626] text-white/40">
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
                  <label className="mb-1 block text-[11px] text-white/60">
                    Match mode
                  </label>
                  <JellySelect
                    ariaLabel="Keyword match mode"
                    value={matchMode}
                    onChange={(v) => setMatchMode(v as MatchMode)}
                    triggerClassName="bg-[#232323] text-xs border-white/10 text-white"
                    options={[
                      { value: "CONTAINS", label: "Contains" },
                      { value: "FUZZY", label: "Fuzzy (typo-safe)" },
                      { value: "EXACT", label: "Exact" },
                      { value: "ANY", label: "Any text" },
                    ]}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Keywords (comma-separated)
                  </label>
                  <input
                    disabled={matchMode === "ANY"}
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="link, kit, send"
                    className="h-9 w-full rounded-lg border border-white/10 bg-[#232323] px-3 text-xs text-white disabled:opacity-50"
                  />
                </div>

                {triggerType === "COMMENT" && (
                  <div className="space-y-2 border-t border-white/10 pt-3">
                    <label className="flex cursor-pointer items-center justify-between text-[11px] font-semibold">
                      <span>Public comment replies</span>
                      <input
                        type="checkbox"
                        checked={publicReplyEnabled}
                        onChange={(e) => setPublicReplyEnabled(e.target.checked)}
                        style={{ accentColor: "#0084ff" }}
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
                          className="h-8 w-full rounded-md border border-white/10 bg-[#232323] px-2.5 text-xs text-white"
                        />
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* OPENING DM / PRIVATE REPLY INSPECTOR */}
            {selectedNode === "openingDm" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] text-white/80">
                    Send{" "}
                    <span className="border-b border-dashed border-white/50 pb-0.5 font-semibold text-white">
                      as Private Reply
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRequireFollow(false);
                      setSelectedNode(null);
                    }}
                    className="text-[11px] font-semibold text-[#fca5a5] hover:underline"
                  >
                    Remove
                  </button>
                </div>

                {/* Bubble editor box */}
                <div className="overflow-hidden rounded-xl border border-white/10 bg-[#232323]">
                  <textarea
                    rows={4}
                    maxLength={640}
                    value={followPromptMessage}
                    onChange={(e) => setFollowPromptMessage(e.target.value)}
                    className="w-full resize-none bg-transparent p-3 text-xs leading-relaxed text-white focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2 px-3 pb-2 text-[10px] text-white/45">
                    <button
                      type="button"
                      onClick={() =>
                        setFollowPromptMessage(
                          `${followPromptMessage} {username}`.trim()
                        )
                      }
                      className="rounded px-1 font-mono text-white/70 hover:bg-white/10"
                      title="Insert username"
                    >
                      {"{}"}
                    </button>
                    <span className="font-mono tabular-nums">
                      {640 - followPromptMessage.length}
                    </span>
                  </div>
                  <div className="border-t border-white/10 px-3 py-2">
                    <label className="mb-1 block text-[10px] text-white/45">
                      Confirm button
                    </label>
                    <input
                      maxLength={20}
                      value={followButtonLabel}
                      onChange={(e) => setFollowButtonLabel(e.target.value)}
                      className="h-8 w-full rounded-md border border-white/10 bg-[#181818] px-2.5 text-center text-xs font-semibold text-[#4da6ff]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] text-white/60">
                    If not following yet (reminder)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={640}
                    value={notFollowingMessage}
                    onChange={(e) => setNotFollowingMessage(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#232323] p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="rounded-lg border border-dashed border-white/10 px-3 py-2 text-center text-[11px] text-white/30">
                  + Add Quick Reply (disabled on Private Reply)
                </div>
              </div>
            )}

            {/* MAIN 24H SEND MESSAGE INSPECTOR */}
            {selectedNode === "mainMessage" && (
              <div className="space-y-3.5">
                <p className="text-[12px] text-white/80">
                  Send{" "}
                  <span className="border-b border-dashed border-white/50 pb-0.5 font-semibold text-white">
                    within 24 hour window
                  </span>
                </p>

                {messageFormat === "TEXT" ? (
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-[#232323]">
                    <textarea
                      rows={3}
                      maxLength={dmMaxChars}
                      value={dmMessage}
                      onChange={(e) => setDmMessage(e.target.value)}
                      className="w-full resize-none bg-transparent p-3 text-xs leading-relaxed text-white focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2 px-3 pb-2 text-[10px] text-white/45">
                      <button
                        type="button"
                        onClick={() =>
                          setDmMessage(`${dmMessage} {username}`.trim())
                        }
                        className="rounded px-1 font-mono text-white/70 hover:bg-white/10"
                        title="Insert username"
                      >
                        {"{}"}
                      </button>
                      <span className="font-mono tabular-nums">
                        {dmMaxChars - dmMessage.length}
                      </span>
                    </div>

                    {/* Stacked clickable button rows (opens Edit Button popover!) */}
                    {hasBtn1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingButtonIdx(editingButtonIdx === 0 ? null : 0)
                        }
                        className={`flex w-full items-center justify-between border-t border-white/10 px-3 py-2.5 text-xs font-medium transition hover:bg-white/5 ${
                          editingButtonIdx === 0
                            ? "text-[#4ade80]"
                            : "text-[#4da6ff]"
                        }`}
                      >
                        <span className="truncate">{buttonTitle}</span>
                        <Link2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      </button>
                    )}

                    {hasBtn2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingButtonIdx(editingButtonIdx === 1 ? null : 1)
                        }
                        className={`flex w-full items-center justify-between border-t border-white/10 px-3 py-2.5 text-xs font-medium transition hover:bg-white/5 ${
                          editingButtonIdx === 1
                            ? "text-[#4ade80]"
                            : "text-[#4da6ff]"
                        }`}
                      >
                        <span className="truncate">{button2Title}</span>
                        <Link2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      </button>
                    )}

                    {(!hasBtn1 || !hasBtn2) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!hasBtn1) {
                            setButtonTitle("Open Link");
                            setButtonUrl(buttonUrl || "https://cylrc.com");
                            setEditingButtonIdx(0);
                          } else {
                            setButton2Title("Bonus Link");
                            setButton2Url(button2Url || "https://cylrc.com");
                            setEditingButtonIdx(1);
                          }
                        }}
                        className="w-full border-t border-dashed border-white/15 py-2 text-center text-[11px] font-medium text-white/55 hover:bg-white/5 hover:text-white"
                      >
                        + Add Button
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {carouselCards.map((card, i) => (
                      <div
                        key={i}
                        className="space-y-1.5 rounded-lg border border-white/10 bg-[#232323] p-2.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-semibold text-white/50">
                          <span>CARD {i + 1}</span>
                          {carouselCards.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setCarouselCards((p) =>
                                  p.filter((_, idx) => idx !== i)
                                )
                              }
                              className="text-[#fca5a5]"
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
                          className="h-8 w-full rounded border border-white/10 bg-[#181818] px-2 text-xs text-white"
                        />
                        <input
                          value={card.subtitle}
                          onChange={(e) =>
                            updateCard(i, "subtitle", e.target.value)
                          }
                          placeholder="Subtitle"
                          className="h-8 w-full rounded border border-white/10 bg-[#181818] px-2 text-xs text-white"
                        />
                        <input
                          value={card.buttonTitle}
                          onChange={(e) =>
                            updateCard(i, "buttonTitle", e.target.value)
                          }
                          placeholder="Button"
                          className="h-8 w-full rounded border border-white/10 bg-[#181818] px-2 text-xs text-white"
                        />
                      </div>
                    ))}
                    {carouselCards.length < 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCarouselCards((p) => [...p, { ...EMPTY_CARD }])
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4da6ff] hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add card
                      </button>
                    )}
                  </div>
                )}

                {/* Delay pill & Follow-up block inside drawer */}
                {followUpEnabled && (
                  <>
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#232323] px-3 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs text-white/80">
                        <Clock className="h-3.5 w-3.5 text-[#a78bfa]" />
                        Waiting
                        <input
                          type="number"
                          min={1}
                          max={23}
                          value={followUpDelayHours}
                          onChange={(e) =>
                            setFollowUpDelayHours(
                              Math.min(
                                23,
                                Math.max(1, Number(e.target.value) || 1)
                              )
                            )
                          }
                          className="mx-1 h-6 w-11 rounded border border-white/15 bg-[#181818] text-center font-mono text-[11px] text-white"
                        />
                        hour(s)
                      </span>
                      <button
                        type="button"
                        onClick={() => setFollowUpEnabled(false)}
                        aria-label="Remove delay"
                        className="text-white/40 hover:text-[#fca5a5]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#232323] p-2.5">
                      <textarea
                        rows={2}
                        maxLength={640}
                        value={followUpMessage}
                        onChange={(e) => setFollowUpMessage(e.target.value)}
                        className="w-full resize-none bg-transparent text-xs text-white focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {/* Content Blocks Palette (ManyChat bottom grid) */}
                <div className="border-t border-white/10 pt-3">
                  <p className="mb-2 text-[11px] text-white/55">
                    Add one of the content blocks:
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <PaletteBtn
                      icon={<Type className="h-3.5 w-3.5" />}
                      label="Text"
                      active={messageFormat === "TEXT"}
                      onClick={() => setMessageFormat("TEXT")}
                    />
                    <PaletteBtn
                      icon={<Layers className="h-3.5 w-3.5" />}
                      label="Carousel"
                      active={messageFormat === "CAROUSEL"}
                      onClick={() => setMessageFormat("CAROUSEL")}
                    />
                    <PaletteBtn
                      icon={<Clock className="h-3.5 w-3.5" />}
                      label="Delay"
                      active={followUpEnabled}
                      onClick={() => setFollowUpEnabled(!followUpEnabled)}
                    />
                    <PaletteBtn
                      icon={<UserPlus className="h-3.5 w-3.5" />}
                      label="Follow Gate"
                      active={requireFollow}
                      onClick={() => setRequireFollow(!requireFollow)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* FLOATING EDIT BUTTON POPOVER (exact match to ManyChat screenshot 3) */}
          {selectedNode === "mainMessage" && editingButtonIdx !== null && (
            <div
              data-flow-ui="btn-popover"
              className="absolute left-[312px] top-12 z-30 w-[264px] rounded-xl border border-white/15 bg-[#1a1a1c] p-4 text-white shadow-[0_24px_56px_rgba(0,0,0,0.75)]"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">Edit Button</h3>
                <button
                  type="button"
                  onClick={() => setEditingButtonIdx(null)}
                  aria-label="Close button editor"
                  className="text-white/50 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Button title
                  </label>
                  <div className="relative">
                    <input
                      maxLength={20}
                      value={openBtnTitle}
                      onChange={(e) =>
                        editingButtonIdx === 1
                          ? setButton2Title(e.target.value)
                          : setButtonTitle(e.target.value)
                      }
                      className="h-9 w-full rounded-lg border border-[#0084ff] bg-[#141416] pl-3 pr-10 text-xs text-white focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-white/45">
                      {20 - openBtnTitle.length}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="mb-1 text-[11px] text-white/60">
                    When this button is pressed:
                  </p>
                  <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#232325] px-3 py-2">
                    <Link2 className="h-4 w-4 text-[#0084ff]" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">Open website</p>
                      <p className="truncate text-[10px] text-white/45">
                        {openBtnUrl || "https://cylrc.com"}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Website URL
                  </label>
                  <input
                    type="url"
                    value={openBtnUrl}
                    onChange={(e) =>
                      editingButtonIdx === 1
                        ? setButton2Url(e.target.value)
                        : setButtonUrl(e.target.value)
                    }
                    placeholder="https://cylrc.com/link"
                    className="h-9 w-full rounded-lg border border-white/10 bg-[#141416] px-3 text-xs text-white focus:border-[#0084ff] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (editingButtonIdx === 1) {
                        setButton2Title("");
                        setButton2Url("");
                      } else {
                        setButtonTitle("");
                        setButtonUrl("");
                      }
                      setEditingButtonIdx(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#f87171] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete button
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingButtonIdx(null)}
                    className="rounded-lg bg-[#0084ff] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Drawer toggle handle on left edge */}
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Collapse step inspector"
            className="absolute -right-3 top-1/2 z-30 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#262626] text-white/80 shadow hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </aside>
      )}

      {/* MAIN SOLID CHARCOAL CANVAS (no dot clutter, exact ManyChat feel) */}
      <div
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative min-h-[580px] flex-1 cursor-grab overflow-hidden bg-[#1e1e1e] active:cursor-grabbing"
      >
        {/* Collapsed drawer handle (`>`) on left edge */}
        {!sidebarOpen && (
          <button
            data-flow-ui="open-drawer"
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open step inspector"
            className="absolute left-3 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#2c2c2e] text-white/80 shadow hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {/* Top-center floating helper pill (exact ManyChat copy switch!) */}
        <div
          data-flow-ui="helper-pill"
          className="pointer-events-none absolute left-1/2 top-3.5 z-20 -translate-x-1/2 rounded-lg border border-white/10 bg-[#2a2a2c]/95 px-3 py-1.5 text-[11px] font-medium text-white/80 shadow"
        >
          {selectedNode
            ? "👉 Edit step in sidebar"
            : "👇 Tap some step to edit"}
        </div>

        {/* Pannable & Zoomable Node Stage */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "0 0",
          }}
          className="relative h-[700px] w-[1320px]"
        >
          {/* Smooth steel-gray cubic Bézier connectors */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            {connectors.map((c) => (
              <g key={c.id}>
                <path
                  d={c.d}
                  fill="none"
                  stroke="#8b949e"
                  strokeWidth={1.75}
                />
                <circle cx={c.sx} cy={c.sy} r={4.5} fill="#8b949e" />
                <path
                  d={`M ${c.tx - 6} ${c.ty - 4} L ${c.tx} ${c.ty} L ${c.tx - 6} ${c.ty + 4} Z`}
                  fill="#8b949e"
                />
              </g>
            ))}
          </svg>

          {/* Optional Warm Cream Sticky Notes (exact ManyChat template feel) */}
          {showNotes && (
            <>
              <div
                style={{ left: tPos.x, top: tPos.y + 236 }}
                className="pointer-events-none absolute w-[228px] rounded-xl bg-[#fdf0dc] px-3.5 py-2.5 text-[11px] leading-snug text-[#1c1917] shadow-md"
              >
                Your trigger here is &quot;{triggerTitle}&quot;
              </div>

              {requireFollow && (
                <div
                  style={{ left: oPos.x + 286, top: oPos.y + 242 }}
                  className="pointer-events-none absolute w-[240px] rounded-xl bg-[#fdf0dc] p-3.5 text-[11px] leading-relaxed text-[#1c1917] shadow-md"
                >
                  This is the first message a follower sees in their DMs. We
                  ask them to confirm before sending the next step.
                  <br />
                  <br />
                  (Meta requires text and buttons only on the initial comment
                  reply.)
                </div>
              )}

              <div
                style={{ left: mPos.x, top: mPos.y - 84 }}
                className="pointer-events-none absolute w-[240px] rounded-xl bg-[#fdf0dc] px-3.5 py-2.5 text-[11px] leading-snug text-[#1c1917] shadow-md"
              >
                Make sure you update the button URL so it opens your link!
              </div>
            </>
          )}

          {/* NODE 1: Opening DM / Private Reply (shown when Follow Gate is active) */}
          {requireFollow && (
            <div
              data-flow-node="openingDm"
              onPointerDown={(e) => handleNodePointerDown("openingDm", e)}
              style={{
                left: oPos.x,
                top: oPos.y,
                width: NODE_WIDTH.openingDm,
              }}
              className={`absolute cursor-move select-none rounded-2xl bg-[#e9eaec] p-3 text-[#18181b] shadow-xl transition-shadow ${
                selectedNode === "openingDm"
                  ? "ring-[2.5px] ring-[#22c55e]"
                  : "ring-1 ring-black/10"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white">
                    <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[10px] text-[#71717a]">Instagram</p>
                    <p className="text-xs font-semibold">Send Message</p>
                  </div>
                </div>
                <MessageSquare
                  className="h-4 w-4 text-[#0084ff]"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-2.5 rounded-xl bg-white p-2.5 text-[11px] leading-snug text-[#27272a]">
                <p className="line-clamp-3">{followPromptMessage}</p>
                <div className="mt-2 rounded-lg border border-[#e4e4e7] bg-[#fafafa] px-2.5 py-1.5 text-center text-[11px] font-semibold">
                  {followButtonLabel || "Yes, I followed!"}
                </div>
              </div>
            </div>
          )}

          {/* NODE 2: Trigger ("When...") */}
          <div
            data-flow-node="trigger"
            onPointerDown={(e) => handleNodePointerDown("trigger", e)}
            style={{
              left: tPos.x,
              top: tPos.y,
              width: NODE_WIDTH.trigger,
            }}
            className={`absolute cursor-move select-none rounded-2xl bg-[#e9eaec] p-3 text-[#18181b] shadow-xl transition-shadow ${
              selectedNode === "trigger"
                ? "ring-[2.5px] ring-[#22c55e]"
                : "ring-1 ring-black/10"
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#18181b]">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              When...
            </div>

            <div className="mt-2.5 rounded-xl bg-white p-2.5">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white">
                  <Instagram className="h-3 w-3" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold leading-snug">
                    {triggerTitle}
                  </p>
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
                      className="rounded bg-[#f4f4f5] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#18181b]"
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
                  className="mt-2 h-12 w-full rounded-md object-cover"
                />
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openStep("trigger");
              }}
              className="mt-2 w-full rounded-xl border border-dashed border-[#b4b4bb] py-2 text-center text-[11px] font-semibold text-[#0084ff] hover:bg-white/60"
            >
              + New Trigger
            </button>

            <div className="mt-2 flex items-center justify-end text-[10px] font-semibold text-[#71717a]">
              Then
            </div>
          </div>

          {/* NODE 3: Main Send Message (+ Lavender Delay + Follow-Up OR Side-by-Side Carousel) */}
          <div
            data-flow-node="mainMessage"
            onPointerDown={(e) => handleNodePointerDown("mainMessage", e)}
            style={{ left: mPos.x, top: mPos.y }}
            className="absolute flex cursor-move select-none items-start gap-3"
          >
            <div
              style={{ width: NODE_WIDTH.mainMessage }}
              className={`rounded-2xl bg-[#e9eaec] p-3 text-[#18181b] shadow-xl transition-shadow ${
                selectedNode === "mainMessage"
                  ? "ring-[2.5px] ring-[#22c55e]"
                  : "ring-1 ring-black/10"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white">
                  <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="leading-tight">
                  <p className="text-[10px] text-[#71717a]">Instagram</p>
                  <p className="text-xs font-semibold">Send Message</p>
                </div>
              </div>

              {messageFormat === "CAROUSEL" && validCards.length > 0 ? (
                <div className="mt-2.5 overflow-hidden rounded-xl bg-white">
                  {validCards[0].imageUrl ? (
                    <img
                      src={validCards[0].imageUrl}
                      alt=""
                      draggable={false}
                      className="h-28 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-24 items-center justify-center bg-[#f4f4f5] text-[#a1a1aa]">
                      <ImageIcon className="h-6 w-6" />
                    </div>
                  )}
                  <div className="space-y-1 p-2.5">
                    <p className="truncate text-[11px] font-semibold">
                      {validCards[0].title}
                    </p>
                    <p className="line-clamp-2 text-[10px] text-[#71717a]">
                      {validCards[0].subtitle}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between rounded-md border border-[#e4e4e7] px-2 py-1 text-[10px] font-semibold">
                      <span className="truncate">
                        {validCards[0].buttonTitle || "View"}
                      </span>
                      <Link2 className="h-3 w-3 text-[#0084ff]" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-2.5 rounded-xl bg-white p-2.5 text-[11px] leading-snug text-[#27272a]">
                  <p className="line-clamp-3">{dmMessage}</p>
                  {hasBtn1 && (
                    <div className="mt-2 flex items-center justify-between rounded-lg border border-[#e4e4e7] bg-[#fafafa] px-2.5 py-1.5 text-[11px] font-semibold">
                      <span className="truncate">{buttonTitle}</span>
                      <span className="inline-flex shrink-0 items-center gap-1">
                        <Link2 className="h-3 w-3 text-[#0084ff]" />
                        <span className="h-2.5 w-2.5 rounded-full border border-[#f59e0b]" />
                      </span>
                    </div>
                  )}
                  {hasBtn2 && (
                    <div className="mt-1.5 flex items-center justify-between rounded-lg border border-[#e4e4e7] bg-[#fafafa] px-2.5 py-1.5 text-[11px] font-semibold">
                      <span className="truncate">{button2Title}</span>
                      <Link2 className="h-3 w-3 text-[#0084ff]" />
                    </div>
                  )}
                </div>
              )}

              {/* Exact ManyChat lavender Delay pill */}
              {followUpEnabled && (
                <>
                  <div className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-[#ede9fe] py-2 text-[11px] font-semibold text-[#5b21b6]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Waiting {followUpDelayHours} hr...
                  </div>
                  <div className="mt-2 rounded-xl bg-white p-2.5 text-[11px] leading-snug text-[#27272a]">
                    <p className="line-clamp-2">{followUpMessage}</p>
                  </div>
                </>
              )}

              {/* Hollow unconnected Next Step port */}
              <div className="relative mt-2.5 flex items-center justify-end text-[10px] font-semibold text-[#71717a]">
                <span className="mr-1.5">Next Step</span>
                <span className="absolute -right-4 h-2.5 w-2.5 rounded-full border-2 border-[#a1a1aa] bg-[#e9eaec]" />
              </div>
            </div>

            {/* Side-by-side Carousel peek cards */}
            {messageFormat === "CAROUSEL" &&
              validCards.slice(1, 3).map((card, i) => (
                <div
                  key={i}
                  className="mt-10 w-[180px] shrink-0 overflow-hidden rounded-2xl bg-white text-[#18181b] shadow-lg"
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
                      <ImageIcon className="h-6 w-6" />
                    </div>
                  )}
                  <div className="space-y-1 p-2.5">
                    <p className="truncate text-[11px] font-semibold">
                      {card.title}
                    </p>
                    <p className="line-clamp-2 text-[10px] text-[#71717a]">
                      {card.subtitle}
                    </p>
                    <div className="mt-1.5 rounded-md border border-[#e4e4e7] px-2 py-1 text-center text-[10px] font-semibold">
                      {card.buttonTitle || "View"}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* TOP-RIGHT: Blue Circular "+" Add Step FAB (exact ManyChat) */}
        <div data-flow-ui="fab" className="absolute right-5 top-5 z-20">
          <button
            type="button"
            onClick={() => setShowAddMenu((v) => !v)}
            aria-label="Add step"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0084ff] text-white shadow-xl transition hover:scale-105"
          >
            <Plus className="h-6 w-6" />
          </button>

          {showAddMenu && (
            <div className="absolute right-0 top-14 w-52 space-y-1 rounded-xl border border-white/10 bg-[#262626] p-2 text-xs text-white shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setRequireFollow(true);
                  setPositions(getDefaultPositions(true));
                  openStep("openingDm");
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#4da6ff]" />
                Opening DM / Follow Gate
              </button>
              <button
                type="button"
                onClick={() => {
                  setFollowUpEnabled(true);
                  openStep("mainMessage");
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
              >
                <Clock className="h-3.5 w-3.5 text-[#a78bfa]" />
                Add Follow-Up Delay
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessageFormat("CAROUSEL");
                  openStep("mainMessage");
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
              >
                <Layers className="h-3.5 w-3.5 text-[#4da6ff]" />
                Switch to Carousel
              </button>
            </div>
          )}
        </div>

        {/* MID-RIGHT: Auto Arrange, Zoom In, Zoom Out vertical stack */}
        <div
          data-flow-ui="zoom"
          className="absolute right-5 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-px overflow-hidden rounded-lg border border-white/10 bg-[#2a2a2c] shadow-lg"
        >
          <button
            type="button"
            onClick={autoArrange}
            aria-label="Auto arrange steps"
            title="Auto arrange steps"
            className="flex h-9 w-9 items-center justify-center text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))
            }
            aria-label="Zoom in"
            className="flex h-9 w-9 items-center justify-center border-t border-white/10 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))
            }
            aria-label="Zoom out"
            className="flex h-9 w-9 items-center justify-center border-t border-white/10 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* BOTTOM-RIGHT: Toggle Sticky Notes ("?") */}
        <button
          data-flow-ui="notes-toggle"
          type="button"
          onClick={() => setShowNotes((v) => !v)}
          aria-label="Toggle canvas notes"
          title={showNotes ? "Hide helper notes" : "Show helper notes"}
          className={`absolute bottom-5 right-5 z-20 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 shadow-lg transition ${
            showNotes
              ? "bg-[#fdf0dc] text-[#1c1917]"
              : "bg-[#2a2a2c] text-white/75 hover:text-white"
          }`}
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function PaletteBtn({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] font-medium transition ${
        active
          ? "border-[#22c55e]/60 bg-[#22c55e]/10 text-white"
          : "border-dashed border-white/15 bg-transparent text-white/70 hover:bg-white/5 hover:text-white"
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}
