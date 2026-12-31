"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  GitBranch,
  HelpCircle,
  Image as ImageIcon,
  Instagram,
  Layers,
  Link2,
  MessageSquare,
  Minus,
  Pencil,
  Plus,
  Radio,
  Sparkles,
  StickyNote,
  Trash2,
  Type,
  Unlink,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";
import JellySwitch from "@/components/ui/JellySwitch";
import JellyTabs from "@/components/ui/JellyTabs";
import type {
  CarouselCardItem,
  IgMedia,
  MatchMode,
  TriggerType,
} from "./types";

export interface FlowButtonItem {
  id: string;
  title: string;
  url: string;
  action: "NEXT_STEP" | "OPEN_URL";
}

export type FlowNodeKind =
  | "trigger"
  | "privateReply"
  | "message"
  | "aiAgent"
  | "condition"
  | "note";

export interface GraphNode {
  id: string;
  kind: FlowNodeKind;
  x: number;
  y: number;
  title: string;
  text: string;
  buttons?: FlowButtonItem[];
  delayEnabled?: boolean;
  delayHours?: number;
  followUpText?: string;
  aiCollectField?: "NONE" | "EMAIL" | "PHONE";
  aiMaxTurns?: number;
}

export interface GraphEdge {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
}

interface GraphSnapshot {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface FlowCanvasHandle {
  undo: () => void;
  redo: () => void;
}

export interface AiFlowStepDraft {
  goalPrompt: string;
  collectField: "NONE" | "EMAIL" | "PHONE";
  maxTurns: number;
}

interface FlowCanvasViewProps {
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
  ctrPercent: number;
  handleRef?: React.MutableRefObject<FlowCanvasHandle | null>;
  onHistoryChange?: (state: { canUndo: boolean; canRedo: boolean }) => void;
  aiStep?: AiFlowStepDraft | null;
  setAiStep?: (v: AiFlowStepDraft | null) => void;
}

const EMPTY_CARD: CarouselCardItem = {
  title: "",
  subtitle: "",
  imageUrl: "",
  buttonTitle: "View Offer",
  buttonUrl: "https://cylrc.com",
};

function makeCurve(sx: number, sy: number, tx: number, ty: number) {
  const dx = Math.max(72, Math.abs(tx - sx) * 0.48);
  return `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;
}

function buildInitialGraph(props: FlowCanvasViewProps): GraphSnapshot {
  const hasOpeningStep =
    Boolean(props.requireFollow) ||
    Boolean(props.followPromptMessage && props.followPromptMessage.trim());

  const nodes: GraphNode[] = [
    {
      id: "trigger-1",
      kind: "trigger",
      x: 72,
      y: hasOpeningStep ? 230 : 185,
      title: "When...",
      text: "",
    },
    {
      id: "msg-main",
      kind: "message",
      x: hasOpeningStep ? 785 : 440,
      y: hasOpeningStep ? 120 : 150,
      title: "Send Message",
      text: props.dmMessage || "Tap below to grab the link you asked for:",
      buttons: [
        ...(props.buttonTitle.trim()
          ? [
              {
                id: "btn-url-1",
                title: props.buttonTitle,
                url: props.buttonUrl,
                action: "OPEN_URL" as const,
              },
            ]
          : []),
        ...(props.button2Title.trim()
          ? [
              {
                id: "btn-url-2",
                title: props.button2Title,
                url: props.button2Url,
                action: "OPEN_URL" as const,
              },
            ]
          : []),
      ],
      delayEnabled: props.followUpEnabled,
      delayHours: props.followUpDelayHours || 23,
      followUpText:
        props.followUpMessage ||
        "Did you have any questions about the link? I'm here to help!",
    },
  ];

  const edges: GraphEdge[] = [];

  if (props.aiStep) {
    nodes.push({
      id: "ai-1",
      kind: "aiAgent",
      x: hasOpeningStep ? 580 : 410,
      y: 250,
      title: "AI Agent (BYOK)",
      text: props.aiStep.goalPrompt,
      aiCollectField: props.aiStep.collectField,
      aiMaxTurns: props.aiStep.maxTurns,
    });
  }

  if (hasOpeningStep) {
    nodes.push(
      {
        id: "private-1",
        kind: "privateReply",
        x: 392,
        y: 92,
        title: "Send Message",
        text:
          props.followPromptMessage ||
          "I'm so excited you'd like to see what I've got on offer!",
        buttons: [
          {
            id: "btn-open-1",
            title: props.followButtonLabel || "Send me the link",
            url: "",
            action: "NEXT_STEP",
          },
        ],
      },
      {
        id: "note-1",
        kind: "note",
        x: 392,
        y: 356,
        title: "Private Reply Rule",
        text: "This is the first message a follower sees after commenting. Meta allows text and buttons only — tapping the button unlocks the 24-hour window.",
      }
    );

    edges.push(
      {
        id: "e-trigger-private",
        sourceNodeId: "trigger-1",
        sourcePortId: "then",
        targetNodeId: "private-1",
      },
      {
        id: "e-private-main",
        sourceNodeId: "private-1",
        sourcePortId: "btn-open-1",
        targetNodeId: "msg-main",
      }
    );

    if (props.requireFollow) {
      nodes.push({
        id: "cond-follow",
        kind: "condition",
        x: 750,
        y: 44,
        title: "Follows you?",
        text:
          props.notFollowingMessage ||
          "Looks like you haven't followed yet! Tap Follow and press confirm again.",
      });
      const main = nodes.find((n) => n.id === "msg-main");
      if (main) {
        main.x = 1070;
        main.y = 110;
      }
      edges.splice(
        1,
        1,
        {
          id: "e-private-cond",
          sourceNodeId: "private-1",
          sourcePortId: "btn-open-1",
          targetNodeId: "cond-follow",
        },
        {
          id: "e-cond-main",
          sourceNodeId: "cond-follow",
          sourcePortId: "yes",
          targetNodeId: "msg-main",
        }
      );
    }
  } else {
    edges.push({
      id: "e-trigger-main",
      sourceNodeId: "trigger-1",
      sourcePortId: "then",
      targetNodeId: "msg-main",
    });
  }

  return { nodes, edges };
}

let seqCounter = 10;
const nextId = (prefix: string) => `${prefix}-${++seqCounter}`;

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
    setDmMessage,
    setButtonTitle,
    setButtonUrl,
    setButton2Title,
    setButton2Url,
    messageFormat,
    setMessageFormat,
    carouselCards,
    setCarouselCards,
    setRequireFollow,
    setFollowPromptMessage,
    setFollowButtonLabel,
    setNotFollowingMessage,
    setFollowUpEnabled,
    setFollowUpDelayHours,
    setFollowUpMessage,
    handleRef,
    onHistoryChange,
    aiStep,
    setAiStep,
  } = props;

  const [graph, setGraph] = useState<GraphSnapshot>(() =>
    buildInitialGraph(props)
  );

  useEffect(() => {
    if (!aiStep) return;
    setGraph((prev) => {
      if (prev.nodes.some((n) => n.kind === "aiAgent")) return prev;
      return {
        ...prev,
        nodes: [
          ...prev.nodes,
          {
            id: "ai-1",
            kind: "aiAgent",
            x: 420,
            y: 250,
            title: "AI Agent (BYOK)",
            text: aiStep.goalPrompt,
            aiCollectField: aiStep.collectField,
            aiMaxTurns: aiStep.maxTurns,
          },
        ],
      };
    });
  }, [aiStep]);
  const [past, setPast] = useState<GraphSnapshot[]>([]);
  const [future, setFuture] = useState<GraphSnapshot[]>([]);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [editingBtnId, setEditingBtnId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [isRenamingNode, setIsRenamingNode] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");
  const [triggerChannel, setTriggerChannel] = useState<
    "POST" | "STORY" | "LIVE" | "DM"
  >(() => {
    if (triggerType === "STORY_REPLY") return "STORY";
    if (triggerType === "DM") return "DM";
    const matched = media.find((m) => m.id === mediaId);
    if ((matched?.media_product_type || "").toUpperCase() === "LIVE") {
      return "LIVE";
    }
    return "POST";
  });

  useEffect(() => {
    if (triggerType === "STORY_REPLY") setTriggerChannel("STORY");
    else if (triggerType === "DM") setTriggerChannel("DM");
    else {
      const matched = media.find((m) => m.id === mediaId);
      if ((matched?.media_product_type || "").toUpperCase() === "LIVE") {
        setTriggerChannel("LIVE");
      } else {
        setTriggerChannel((prev) => (prev === "LIVE" ? "LIVE" : "POST"));
      }
    }
  }, [triggerType, mediaId, media]);

  useEffect(() => {
    setIsRenamingNode(false);
  }, [selectedNodeId]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("autodm:showHints");
      if (saved !== null) setShowNotes(saved === "true");
    } catch {
      // ignore storage errors
    }
  }, []);
  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;
  const [portCoords, setPortCoords] = useState<{
    out: Record<string, { x: number; y: number }>;
    in: Record<string, { x: number; y: number }>;
  }>({ out: {}, in: {} });

  const [wireDraft, setWireDraft] = useState<{
    sourceNodeId: string;
    sourcePortId: string;
    sx: number;
    sy: number;
    cx: number;
    cy: number;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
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
        nodeId: string;
        startX: number;
        startY: number;
        origX: number;
        origY: number;
        moved: boolean;
        before: GraphSnapshot;
      }
    | null
  >(null);

  // Sync canonical graph edits back to ReelStudio form state so Save persists everything cleanly
  const syncGraphToParent = useCallback(
    (snap: GraphSnapshot) => {
      const priv = snap.nodes.find((n) => n.kind === "privateReply");
      if (priv) {
        setFollowPromptMessage(priv.text);
        if (priv.buttons?.[0]?.title) {
          setFollowButtonLabel(priv.buttons[0].title);
        }
      }
      const cond = snap.nodes.find((n) => n.kind === "condition");
      setRequireFollow(Boolean(cond));
      if (cond?.text) setNotFollowingMessage(cond.text);

      const aiNode = snap.nodes.find((n) => n.kind === "aiAgent");
      setAiStep?.(
        aiNode
          ? {
              goalPrompt:
                aiNode.text.trim() ||
                "Answer follower questions and ask for their email.",
              collectField: aiNode.aiCollectField || "EMAIL",
              maxTurns: aiNode.aiMaxTurns || 3,
            }
          : null
      );

      const main =
        snap.nodes.find((n) => n.id === "msg-main") ||
        snap.nodes.find((n) => n.kind === "message");
      if (main) {
        setDmMessage(main.text);
        const urlBtns = (main.buttons || []).filter(
          (b) => b.action === "OPEN_URL"
        );
        setButtonTitle(urlBtns[0]?.title || "");
        setButtonUrl(urlBtns[0]?.url || "");
        setButton2Title(urlBtns[1]?.title || "");
        setButton2Url(urlBtns[1]?.url || "");
        setFollowUpEnabled(Boolean(main.delayEnabled));
        setFollowUpDelayHours(main.delayHours || 23);
        if (main.followUpText != null) setFollowUpMessage(main.followUpText);
      }
    },
    [
      setButton2Title,
      setButton2Url,
      setButtonTitle,
      setButtonUrl,
      setDmMessage,
      setFollowButtonLabel,
      setFollowPromptMessage,
      setFollowUpDelayHours,
      setFollowUpEnabled,
      setFollowUpMessage,
      setNotFollowingMessage,
      setRequireFollow,
      setAiStep,
    ]
  );

  const commit = useCallback(
    (updater: (prev: GraphSnapshot) => GraphSnapshot, pushUndo = true) => {
      setGraph((prev) => {
        const next = updater(prev);
        if (pushUndo) {
          setPast((p) => [...p.slice(-24), prev]);
          setFuture([]);
        }
        syncGraphToParent(next);
        return next;
      });
    },
    [syncGraphToParent]
  );

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [graph, ...f]);
      setGraph(previous);
      syncGraphToParent(previous);
      return p.slice(0, -1);
    });
  }, [graph, syncGraphToParent]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p, graph]);
      setGraph(next);
      syncGraphToParent(next);
      return f.slice(1);
    });
  }, [graph, syncGraphToParent]);

  useEffect(() => {
    if (handleRef) handleRef.current = { undo, redo };
  }, [handleRef, undo, redo]);

  useEffect(() => {
    onHistoryChange?.({ canUndo: past.length > 0, canRedo: future.length > 0 });
  }, [past.length, future.length, onHistoryChange]);

  // Keyboard shortcuts: Delete edge, Ctrl+Z / Ctrl+Shift+Z
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedEdgeId
      ) {
        e.preventDefault();
        commit((prev) => ({
          ...prev,
          edges: prev.edges.filter((ed) => ed.id !== selectedEdgeId),
        }));
        setSelectedEdgeId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedEdgeId, undo, redo, commit]);

  // Measure real DOM port positions so wires NEVER detach from dots/buttons!
  const measurePorts = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const sRect = stage.getBoundingClientRect();
    const outMap: Record<string, { x: number; y: number }> = {};
    const inMap: Record<string, { x: number; y: number }> = {};

    stage.querySelectorAll<HTMLElement>("[data-port-out]").forEach((el) => {
      const key = el.dataset.portOut;
      if (!key) return;
      const r = el.getBoundingClientRect();
      outMap[key] = {
        x: (r.left + r.width / 2 - sRect.left) / zoom,
        y: (r.top + r.height / 2 - sRect.top) / zoom,
      };
    });

    stage.querySelectorAll<HTMLElement>("[data-port-in]").forEach((el) => {
      const key = el.dataset.portIn;
      if (!key) return;
      const r = el.getBoundingClientRect();
      inMap[key] = {
        x: (r.left + r.width / 2 - sRect.left) / zoom,
        y: (r.top + r.height / 2 - sRect.top) / zoom,
      };
    });

    setPortCoords({ out: outMap, in: inMap });
  }, [zoom]);

  useLayoutEffect(() => {
    measurePorts();
    const raf = window.requestAnimationFrame(measurePorts);
    return () => window.cancelAnimationFrame(raf);
  }, [
    measurePorts,
    graph,
    keywords,
    mediaThumbnail,
    messageFormat,
    carouselCards,
    showNotes,
    sidebarOpen,
  ]);

  useEffect(() => {
    window.addEventListener("resize", measurePorts);
    return () => window.removeEventListener("resize", measurePorts);
  }, [measurePorts]);

  // Non-passive wheel listener for smooth trackpad/mouse pan & cursor-anchored pinch/Ctrl zoom
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest('[data-flow-ui="sidebar"], [data-flow-ui="btn-popover"]')
      ) {
        return;
      }

      const textarea = target?.closest("textarea");
      if (
        !(e.ctrlKey || e.metaKey) &&
        textarea &&
        textarea.scrollHeight > textarea.clientHeight
      ) {
        return;
      }

      const carousel = target?.closest("[data-flow-carousel]");
      if (
        !(e.ctrlKey || e.metaKey) &&
        carousel &&
        carousel.scrollWidth > carousel.clientWidth
      ) {
        return;
      }

      e.preventDefault();

      const scale =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
      const rawDx = e.deltaX * scale;
      const rawDy = e.deltaY * scale;

      if (e.ctrlKey || e.metaKey) {
        const prevZoom = zoomRef.current;
        const prevPan = panRef.current;
        const factor = Math.exp(-rawDy * 0.0025);
        const nextZoom = Math.min(1.35, Math.max(0.55, prevZoom * factor));
        if (nextZoom === prevZoom) return;

        const rect = el.getBoundingClientRect();
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        const nextPan = {
          x: cursorX - ((cursorX - prevPan.x) / prevZoom) * nextZoom,
          y: cursorY - ((cursorY - prevPan.y) / prevZoom) * nextZoom,
        };
        zoomRef.current = nextZoom;
        panRef.current = nextPan;
        setZoom(nextZoom);
        setPan(nextPan);
      } else {
        const dx = e.shiftKey && rawDx === 0 ? rawDy : rawDx;
        const dy = e.shiftKey && rawDx === 0 ? 0 : rawDy;
        setPan((p) => {
          const next = { x: p.x - dx, y: p.y - dy };
          panRef.current = next;
          return next;
        });
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const toStageCoords = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const r = stage.getBoundingClientRect();
    return {
      x: (clientX - r.left) / zoom,
      y: (clientY - r.top) / zoom,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      target.closest("[data-flow-node]") ||
      target.closest("[data-flow-ui]") ||
      target.closest("[data-port-out]") ||
      target.closest("[data-edge-hit]")
    ) {
      return;
    }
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
    nodeId: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    const target = e.target as HTMLElement;
    if (
      target.closest("[data-port-out]") ||
      target.closest("[data-flow-carousel]") ||
      target.closest("input, textarea, button")
    ) {
      return;
    }
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const node = graph.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    dragRef.current = {
      kind: "node",
      nodeId,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
      moved: false,
      before: graph,
    };
  };

  const startWireDrag = (
    sourceNodeId: string,
    sourcePortId: string,
    e: React.PointerEvent
  ) => {
    e.stopPropagation();
    const key = `${sourceNodeId}:${sourcePortId}`;
    const anchor = portCoords.out[key];
    const pt = anchor || toStageCoords(e.clientX, e.clientY);
    setWireDraft({
      sourceNodeId,
      sourcePortId,
      sx: pt.x,
      sy: pt.y,
      cx: pt.x,
      cy: pt.y,
    });
    viewportRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (wireDraft) {
      const pt = toStageCoords(e.clientX, e.clientY);
      setWireDraft((w) => (w ? { ...w, cx: pt.x, cy: pt.y } : null));
      return;
    }
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;

    if (d.kind === "pan") {
      setPan({ x: d.origX + dx, y: d.origY + dy });
    } else {
      setGraph((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) =>
          n.id === d.nodeId
            ? {
                ...n,
                x: Math.round(d.origX + dx / zoom),
                y: Math.round(d.origY + dy / zoom),
              }
            : n
        ),
      }));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (wireDraft) {
      const el = document.elementFromPoint(
        e.clientX,
        e.clientY
      ) as HTMLElement | null;
      const targetNodeEl = el?.closest("[data-flow-node]") as HTMLElement | null;
      const targetId = targetNodeEl?.dataset.flowNode;
      if (targetId && targetId !== wireDraft.sourceNodeId) {
        const targetObj = graph.nodes.find((n) => n.id === targetId);
        if (targetObj && targetObj.kind !== "trigger" && targetObj.kind !== "note") {
          commit((prev) => ({
            ...prev,
            edges: [
              ...prev.edges.filter(
                (ed) =>
                  !(
                    ed.sourceNodeId === wireDraft.sourceNodeId &&
                    ed.sourcePortId === wireDraft.sourcePortId
                  )
              ),
              {
                id: nextId("edge"),
                sourceNodeId: wireDraft.sourceNodeId,
                sourcePortId: wireDraft.sourcePortId,
                targetNodeId: targetId,
              },
            ],
          }));
        }
      } else if (!targetId) {
        // Dragging an already-connected wire off onto empty canvas unplugs it
        const dist = Math.hypot(
          wireDraft.cx - wireDraft.sx,
          wireDraft.cy - wireDraft.sy
        );
        if (dist > 16) {
          const hadEdge = graph.edges.some(
            (ed) =>
              ed.sourceNodeId === wireDraft.sourceNodeId &&
              ed.sourcePortId === wireDraft.sourcePortId
          );
          if (hadEdge) {
            commit((prev) => ({
              ...prev,
              edges: prev.edges.filter(
                (ed) =>
                  !(
                    ed.sourceNodeId === wireDraft.sourceNodeId &&
                    ed.sourcePortId === wireDraft.sourcePortId
                  )
              ),
            }));
          }
        }
      }
      setWireDraft(null);
      try {
        viewportRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }

    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    if (d.kind === "node") {
      if (d.moved) {
        setPast((p) => [...p.slice(-24), d.before]);
        setFuture([]);
      } else {
        setSelectedNodeId(d.nodeId);
        setSelectedEdgeId(null);
        setEditingBtnId(null);
        setSidebarOpen(true);
      }
    } else if (!d.moved) {
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setEditingBtnId(null);
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const addNode = (kind: FlowNodeKind) => {
    const id = nextId(kind);
    const offset = (graph.nodes.length % 5) * 28;
    const baseX = Math.round((-pan.x + 360) / zoom) + offset;
    const baseY = Math.round((-pan.y + 180) / zoom) + offset;
    const newNode: GraphNode =
      kind === "privateReply"
        ? {
            id,
            kind,
            x: baseX,
            y: baseY,
            title: "Send Message",
            text: "Hey! Ready for the link? Tap below!",
            buttons: [
              {
                id: nextId("btn"),
                title: "Send it!",
                url: "",
                action: "NEXT_STEP",
              },
            ],
          }
        : kind === "condition"
          ? {
              id,
              kind,
              x: baseX,
              y: baseY,
              title: "Follows you?",
              text: "Please follow first so I can unlock the link!",
            }
          : kind === "aiAgent"
            ? {
                id,
                kind,
                x: baseX,
                y: baseY,
                title: "AI Agent (BYOK)",
                text: "Answer follower questions warmly and ask for their best email so we can send the link.",
                aiCollectField: "EMAIL",
                aiMaxTurns: 3,
              }
            : kind === "note"
            ? {
                id,
                kind,
                x: baseX,
                y: baseY,
                title: "Note",
                text: "Double-click to add a note for your team.",
              }
            : {
                id,
                kind: "message",
                x: baseX,
                y: baseY,
                title: "Send Message",
                text: "Here's your link!",
                buttons: [
                  {
                    id: nextId("btn"),
                    title: "Open Link",
                    url: "https://cylrc.com",
                    action: "OPEN_URL",
                  },
                ],
                delayEnabled: false,
                delayHours: 23,
                followUpText: "Checking in — did you grab it?",
              };

    commit((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
    setSelectedNodeId(id);
    if (kind !== "note") setSidebarOpen(true);
    setShowAddMenu(false);
  };

  const deleteNode = (id: string) => {
    commit((prev) => ({
      nodes: prev.nodes.filter((n) => n.id !== id),
      edges: prev.edges.filter(
        (ed) => ed.sourceNodeId !== id && ed.targetNodeId !== id
      ),
    }));
    if (selectedNodeId === id) {
      setSelectedNodeId(null);
      setEditingBtnId(null);
    }
  };

  const patchNode = (id: string, patch: Partial<GraphNode>) => {
    commit((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
  };

  const autoArrange = () => {
    setZoom(0.92);
    setPan({ x: 0, y: 0 });
    commit((prev) => {
      const arranged = prev.nodes.map((n) => {
        if (n.kind === "trigger") return { ...n, x: 72, y: 230 };
        if (n.kind === "privateReply") return { ...n, x: 392, y: 92 };
        if (n.kind === "condition") return { ...n, x: 740, y: 56 };
        if (n.kind === "aiAgent") return { ...n, x: 740, y: 260 };
        if (n.kind === "note") return { ...n, x: 392, y: 356 };
        if (n.id === "msg-main")
          return {
            ...n,
            x: prev.nodes.some((x) => x.kind === "condition") ? 1055 : 785,
            y: 120,
          };
        return n;
      });
      return { ...prev, nodes: arranged };
    });
  };

  const selectedNode =
    graph.nodes.find((n) => n.id === selectedNodeId) || null;
  const activeButton =
    selectedNode?.buttons?.find((b) => b.id === editingBtnId) || null;

  const kwList = useMemo(
    () =>
      keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
    [keywords]
  );

  const disconnectEdge = useCallback(
    (edgeId: string) => {
      commit((prev) => ({
        ...prev,
        edges: prev.edges.filter((ed) => ed.id !== edgeId),
      }));
      setSelectedEdgeId((curr) => (curr === edgeId ? null : curr));
      setHoveredEdgeId((curr) => (curr === edgeId ? null : curr));
    },
    [commit]
  );

  const startRenameNode = (node: GraphNode) => {
    setRenameDraft(node.title);
    setIsRenamingNode(true);
  };

  const commitRenameNode = () => {
    if (selectedNode) {
      const trimmed = renameDraft.trim();
      if (trimmed && trimmed !== selectedNode.title) {
        patchNode(selectedNode.id, { title: trimmed });
      }
    }
    setIsRenamingNode(false);
  };

  const triggerTitle =
    triggerChannel === "LIVE"
      ? `Viewer comments on ${mediaId === "ALL" ? "any IG Live" : "selected IG Live"}`
      : triggerChannel === "STORY" || triggerType === "STORY_REPLY"
        ? `User replies to ${mediaId === "ALL" ? "any Story" : "selected Story"}`
        : triggerType === "STORY_MENTION"
          ? "User mentions you in a Story"
          : triggerChannel === "DM" || triggerType === "DM"
            ? "User sends a Direct Message"
            : `User comments on ${mediaId === "ALL" ? "any Post or Reel" : "selected Post"}`;

  const triggerSubtitle =
    triggerChannel === "LIVE"
      ? "Instagram Live Comments"
      : triggerChannel === "STORY" || triggerType === "STORY_REPLY"
        ? "Story Reply"
        : triggerType === "STORY_MENTION"
          ? "Story Mention"
          : triggerChannel === "DM" || triggerType === "DM"
            ? "Direct Message"
            : "Post or Reel Comments";

  const pickablePosts = useMemo(() => {
    return media.filter((item) => {
      const product = (item.media_product_type || "").toUpperCase();
      if (triggerChannel === "STORY") return product === "STORY";
      if (triggerChannel === "LIVE") return product === "LIVE";
      return product !== "STORY" && product !== "LIVE";
    });
  }, [media, triggerChannel]);

  const validCards = carouselCards.filter((c) => c.title.trim());

  const connectedPorts = useMemo(() => {
    const set = new Set<string>();
    graph.edges.forEach((e) => set.add(`${e.sourceNodeId}:${e.sourcePortId}`));
    return set;
  }, [graph.edges]);

  const updateButton = (
    nodeId: string,
    btnId: string,
    patch: Partial<FlowButtonItem>
  ) => {
    const node = graph.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    patchNode(nodeId, {
      buttons: (node.buttons || []).map((b) =>
        b.id === btnId ? { ...b, ...patch } : b
      ),
    });
  };

  const deleteButton = (nodeId: string, btnId: string) => {
    const node = graph.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    commit((prev) => ({
      nodes: prev.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, buttons: (n.buttons || []).filter((b) => b.id !== btnId) }
          : n
      ),
      edges: prev.edges.filter(
        (ed) => !(ed.sourceNodeId === nodeId && ed.sourcePortId === btnId)
      ),
    }));
    setEditingBtnId(null);
  };

  return (
    <div className="relative isolate flex h-full min-h-0 flex-1 overflow-hidden bg-[#0f0f0f]">
      {/* LEFT-RAIL INSPECTOR DRAWER (slide-over overlay on mobile/iPad portrait, docked rail on lg+) */}
      {sidebarOpen && selectedNode && selectedNode.kind !== "note" && (
        <aside
          data-flow-ui="sidebar"
          className="absolute inset-x-2.5 bottom-16 top-2.5 z-30 flex max-w-[360px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#161618] text-white shadow-2xl sm:left-3 sm:right-auto sm:w-[320px] lg:relative lg:inset-auto lg:z-20 lg:h-full lg:max-h-full lg:min-h-0 lg:w-[308px] lg:max-w-none lg:shrink-0 lg:overflow-visible lg:rounded-none lg:border-y-0 lg:border-l-0 lg:border-r lg:border-white/12 lg:shadow-none"
        >
          <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/12 bg-[#0f0f0f] px-3.5">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#fff100]" aria-hidden="true" />
              {isRenamingNode ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitRenameNode();
                  }}
                  className="flex min-w-0 flex-1 items-center gap-1"
                >
                  <input
                    autoFocus
                    aria-label="Rename step"
                    maxLength={40}
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={commitRenameNode}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        setIsRenamingNode(false);
                      }
                    }}
                    className="h-7 min-w-0 flex-1 rounded-md border border-[#fff100] bg-[#1c1c1f] px-2 font-display text-xs font-bold text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Save step name"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#fff100] text-[#0f0f0f]"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => startRenameNode(selectedNode)}
                  title="Click to rename step"
                  className="group flex min-w-0 items-center gap-1.5 rounded-md px-1 py-1 text-left hover:bg-white/10"
                >
                  <span className="truncate font-display text-sm font-bold text-white">
                    {selectedNode.title}
                  </span>
                  <Pencil
                    className="h-3.5 w-3.5 shrink-0 text-white/55 transition-colors group-hover:text-[#fff100]"
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {selectedNode.kind !== "trigger" && (
                <button
                  type="button"
                  onClick={() => deleteNode(selectedNode.id)}
                  aria-label="Delete step"
                  title="Delete step"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white/55 hover:bg-white/10 hover:text-[#f87171]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Collapse step inspector"
                title="Collapse inspector"
                className="hidden h-8 w-8 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white lg:flex"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close step inspector"
                title="Close inspector"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 text-xs">
            {/* TRIGGER (Post, Story, Live, DM) */}
            {selectedNode.kind === "trigger" && (
              <div className="space-y-3.5">
                <JellyTabs<"POST" | "STORY" | "LIVE" | "DM">
                  ariaLabel="Flow trigger channel"
                  value={triggerChannel}
                  onChange={(ch) => {
                    setTriggerChannel(ch);
                    if (ch === "STORY") {
                      setTriggerType("STORY_REPLY");
                      setMediaId("ALL");
                      setPublicReplyEnabled(false);
                    } else if (ch === "DM") {
                      setTriggerType("DM");
                      setMediaId("ALL");
                      setPublicReplyEnabled(false);
                    } else if (ch === "LIVE") {
                      setTriggerType("COMMENT");
                      const firstLive = media.find(
                        (m) =>
                          (m.media_product_type || "").toUpperCase() === "LIVE"
                      );
                      setMediaId(firstLive ? firstLive.id : "ALL");
                    } else {
                      setTriggerType("COMMENT");
                      setMediaId("ALL");
                    }
                  }}
                  fullWidth
                  size="sm"
                  variant="dark"
                  items={[
                    { value: "POST", label: "Post" },
                    { value: "STORY", label: "Story" },
                    { value: "LIVE", label: "Live" },
                    { value: "DM", label: "DM" },
                  ]}
                />

                {triggerChannel === "DM" ? (
                  <div className="rounded-xl border border-white/10 bg-[#202024] p-3 text-[11px] leading-relaxed text-white/75">
                    <p className="font-semibold text-white">
                      Instagram Direct Message
                    </p>
                    <p className="mt-0.5 text-white/60">
                      Triggers automatically whenever someone sends a message to
                      your inbox matching your keyword rules below.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#202024] p-2.5">
                    <JellyTabs<"ALL" | "SPECIFIC">
                      ariaLabel="Target media scope"
                      value={mediaId === "ALL" ? "ALL" : "SPECIFIC"}
                      onChange={(scope) => {
                        if (scope === "ALL") {
                          setMediaId("ALL");
                        } else if (pickablePosts[0]) {
                          setMediaId(pickablePosts[0].id);
                        }
                      }}
                      fullWidth
                      size="sm"
                      variant="dark"
                      items={[
                        {
                          value: "ALL",
                          label:
                            triggerChannel === "STORY"
                              ? "All Stories"
                              : triggerChannel === "LIVE"
                                ? "Any IG Live"
                                : "Any Post / Reel",
                        },
                        {
                          value: "SPECIFIC",
                          label:
                            triggerChannel === "STORY"
                              ? "Specific Story"
                              : triggerChannel === "LIVE"
                                ? "Specific Live"
                                : "Specific Post",
                        },
                      ]}
                    />

                    {pickablePosts.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        {pickablePosts.slice(0, 6).map((item) => {
                          const thumb = item.thumbnail_url || item.media_url;
                          const isSelected = mediaId === item.id;
                          const kindBadge =
                            triggerChannel === "LIVE"
                              ? "LIVE"
                              : triggerChannel === "STORY"
                                ? "STORY"
                                : (item.media_product_type || "").toUpperCase() ===
                                    "REELS"
                                  ? "REEL"
                                  : "POST";
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setMediaId(item.id)}
                              title={item.caption || item.id}
                              aria-pressed={isSelected}
                              className={`group relative flex min-h-[76px] flex-col justify-between overflow-hidden rounded-xl border p-2 text-left transition ${
                                isSelected
                                  ? "border-[#79ff72] bg-[#162719] ring-1 ring-[#79ff72]"
                                  : "border-white/10 bg-[#18181b] hover:border-white/25"
                              }`}
                            >
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className="absolute inset-0 h-full w-full object-cover opacity-45 transition group-hover:opacity-60"
                                />
                              ) : null}
                              <div className="relative z-10 flex items-center justify-between gap-1">
                                <span
                                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                                    isSelected
                                      ? "bg-[#79ff72] text-[#0f0f0f]"
                                      : "bg-white/12 text-white/80"
                                  }`}
                                >
                                  {triggerChannel === "LIVE" ? (
                                    <Radio className="h-2.5 w-2.5" />
                                  ) : (
                                    <Film className="h-2.5 w-2.5" />
                                  )}
                                  {kindBadge}
                                </span>
                              </div>
                              <p className="relative z-10 mt-2 line-clamp-2 text-[10.5px] font-medium leading-snug text-white/90">
                                {item.caption || "Instagram media"}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="px-1 py-2 text-[11px] leading-relaxed text-white/60">
                        {triggerChannel === "STORY"
                          ? "Active 24h Stories will match automatically whenever viewers reply with your keyword."
                          : triggerChannel === "LIVE"
                            ? "Starts automatically whenever you go Live on Instagram and viewers comment your keyword."
                            : "All published Posts and Reels will match automatically."}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-white/70">
                    Match mode
                  </label>
                  <JellySelect
                    ariaLabel="Keyword match mode"
                    variant="dark"
                    value={matchMode}
                    onChange={(v) => setMatchMode(v as MatchMode)}
                    options={[
                      { value: "CONTAINS", label: "Contains keyword" },
                      { value: "FUZZY", label: "Fuzzy (typo-safe)" },
                      { value: "EXACT", label: "Exact match" },
                      { value: "ANY", label: "Any comment / reply" },
                    ]}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-white/70">
                    Keywords (comma-separated)
                  </label>
                  <input
                    disabled={matchMode === "ANY"}
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="link, kit, send"
                    className="h-10 w-full rounded-full border border-white/15 bg-[#232326] px-4 text-xs text-white placeholder:text-white/40 focus:border-[#fff100] focus:outline-none disabled:opacity-50"
                  />
                </div>

                {(triggerChannel === "POST" || triggerChannel === "LIVE") && (
                  <div className="space-y-2 border-t border-white/10 pt-3">
                    <JellySwitch
                      size="sm"
                      variant="dark"
                      labelPosition="left"
                      checked={publicReplyEnabled}
                      onChange={setPublicReplyEnabled}
                      label="Public comment replies"
                    />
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
                          className="h-9 w-full rounded-xl border border-white/12 bg-[#232326] px-3 text-xs text-white placeholder:text-white/40 focus:border-[#fff100] focus:outline-none"
                        />
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* PRIVATE REPLY OR 24H SEND MESSAGE */}
            {(selectedNode.kind === "privateReply" ||
              selectedNode.kind === "message") && (
              <div className="space-y-3.5">
                <p className="text-[12px] text-white/80">
                  Send{" "}
                  <span className="border-b border-dashed border-white/50 pb-0.5 font-semibold text-white">
                    {selectedNode.kind === "privateReply"
                      ? "as Private Reply"
                      : "within 24 hour window"}
                  </span>
                </p>

                {selectedNode.id === "msg-main" &&
                messageFormat === "CAROUSEL" ? (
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
                            setCarouselCards((p) =>
                              p.map((c, idx) =>
                                idx === i ? { ...c, title: e.target.value } : c
                              )
                            )
                          }
                          placeholder="Title"
                          className="h-8 w-full rounded border border-white/10 bg-[#181818] px-2 text-xs text-white"
                        />
                        <input
                          value={card.subtitle}
                          onChange={(e) =>
                            setCarouselCards((p) =>
                              p.map((c, idx) =>
                                idx === i
                                  ? { ...c, subtitle: e.target.value }
                                  : c
                              )
                            )
                          }
                          placeholder="Subtitle"
                          className="h-8 w-full rounded border border-white/10 bg-[#181818] px-2 text-xs text-white"
                        />
                        <input
                          value={card.buttonTitle}
                          onChange={(e) =>
                            setCarouselCards((p) =>
                              p.map((c, idx) =>
                                idx === i
                                  ? { ...c, buttonTitle: e.target.value }
                                  : c
                              )
                            )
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
                ) : (
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-[#232323]">
                    <textarea
                      rows={4}
                      maxLength={
                        (selectedNode.buttons?.length || 0) > 0 ? 640 : 1000
                      }
                      value={selectedNode.text}
                      onChange={(e) =>
                        patchNode(selectedNode.id, { text: e.target.value })
                      }
                      className="w-full resize-none bg-transparent p-3 text-xs leading-relaxed text-white focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2 px-3 pb-2 text-[10px] text-white/45">
                      <button
                        type="button"
                        onClick={() =>
                          patchNode(selectedNode.id, {
                            text: `${selectedNode.text} {username}`.trim(),
                          })
                        }
                        className="rounded px-1 font-mono text-white/70 hover:bg-white/10"
                        title="Insert username"
                      >
                        {"{}"}
                      </button>
                      <span className="font-mono tabular-nums">
                        {((selectedNode.buttons?.length || 0) > 0 ? 640 : 1000) -
                          selectedNode.text.length}
                      </span>
                    </div>

                    {(selectedNode.buttons || []).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() =>
                          setEditingBtnId(
                            editingBtnId === btn.id ? null : btn.id
                          )
                        }
                        className={`flex w-full items-center justify-between border-t border-white/10 px-3 py-2.5 text-xs font-medium transition hover:bg-white/5 ${
                          editingBtnId === btn.id
                            ? "text-[#4ade80]"
                            : "text-[#4da6ff]"
                        }`}
                      >
                        <span className="truncate">{btn.title}</span>
                        {btn.action === "OPEN_URL" ? (
                          <Link2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-75" />
                        )}
                      </button>
                    ))}

                    {(selectedNode.buttons?.length || 0) < 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nb: FlowButtonItem = {
                            id: nextId("btn"),
                            title:
                              selectedNode.kind === "privateReply"
                                ? "See More"
                                : "Open Link",
                            url:
                              selectedNode.kind === "privateReply"
                                ? ""
                                : "https://cylrc.com",
                            action:
                              selectedNode.kind === "privateReply"
                                ? "NEXT_STEP"
                                : "OPEN_URL",
                          };
                          patchNode(selectedNode.id, {
                            buttons: [...(selectedNode.buttons || []), nb],
                          });
                          setEditingBtnId(nb.id);
                        }}
                        className="w-full border-t border-dashed border-white/15 py-2 text-center text-[11px] font-medium text-white/55 hover:bg-white/5 hover:text-white"
                      >
                        + Add Button
                      </button>
                    )}
                  </div>
                )}

                {selectedNode.kind === "privateReply" && (
                  <div className="rounded-lg border border-dashed border-white/10 px-3 py-2 text-center text-[11px] text-white/30">
                    + Add Quick Reply (disabled on Private Reply)
                  </div>
                )}

                {selectedNode.kind === "message" && (
                  <>
                    {selectedNode.delayEnabled && (
                      <>
                        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#232323] px-3 py-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs text-white/80">
                            <Clock className="h-3.5 w-3.5 text-[#a78bfa]" />
                            Waiting
                            <input
                              type="number"
                              min={1}
                              max={23}
                              value={selectedNode.delayHours || 23}
                              onChange={(e) =>
                                patchNode(selectedNode.id, {
                                  delayHours: Math.min(
                                    23,
                                    Math.max(1, Number(e.target.value) || 1)
                                  ),
                                })
                              }
                              className="mx-1 h-6 w-11 rounded border border-white/15 bg-[#181818] text-center font-mono text-[11px] text-white"
                            />
                            hr
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              patchNode(selectedNode.id, {
                                delayEnabled: false,
                              })
                            }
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
                            value={selectedNode.followUpText || ""}
                            onChange={(e) =>
                              patchNode(selectedNode.id, {
                                followUpText: e.target.value,
                              })
                            }
                            className="w-full resize-none bg-transparent text-xs text-white focus:outline-none"
                          />
                        </div>
                      </>
                    )}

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
                          active={Boolean(selectedNode.delayEnabled)}
                          onClick={() =>
                            patchNode(selectedNode.id, {
                              delayEnabled: !selectedNode.delayEnabled,
                            })
                          }
                        />
                        <PaletteBtn
                          icon={<UserPlus className="h-3.5 w-3.5" />}
                          label="Follow Gate"
                          active={graph.nodes.some(
                            (n) => n.kind === "condition"
                          )}
                          onClick={() => addNode("condition")}
                        />
                        <PaletteBtn
                          icon={<Sparkles className="h-3.5 w-3.5 text-[#fa0cf7]" />}
                          label="AI Agent"
                          active={graph.nodes.some(
                            (n) => n.kind === "aiAgent"
                          )}
                          onClick={() => addNode("aiAgent")}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* AI AGENT (BYOK) INSPECTOR */}
            {selectedNode.kind === "aiAgent" && (
              <div className="space-y-3.5">
                <div className="rounded-xl border border-[#fa0cf7]/35 bg-[#fa0cf7]/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#fa0cf7]">
                      <Sparkles className="h-3 w-3" />
                      BYOK AI Agent Step
                    </span>
                    <Link
                      href="/dashboard/setup?tab=ai"
                      className="font-mono text-[10px] font-bold text-[#fff100] underline-offset-2 hover:underline"
                    >
                      API Key Setup →
                    </Link>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-white/75">
                    Uses your encrypted OpenAI, Gemini, Claude, Groq, or OpenRouter key to chat naturally before advancing to <strong>Next Step</strong>.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-white/70">
                    Step Goal & Qualification Prompt
                  </label>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={selectedNode.text}
                    onChange={(e) =>
                      patchNode(selectedNode.id, { text: e.target.value })
                    }
                    placeholder="Answer product questions and ask for their email..."
                    className="w-full rounded-lg border border-white/12 bg-[#232326] p-2.5 text-xs leading-relaxed text-white focus:border-[#fa0cf7] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-white/70">
                    Advance Once Captured
                  </label>
                  <JellySelect
                    variant="dark"
                    ariaLabel="Lead field to collect"
                    value={selectedNode.aiCollectField || "EMAIL"}
                    onChange={(v) =>
                      patchNode(selectedNode.id, {
                        aiCollectField: v as "NONE" | "EMAIL" | "PHONE",
                      })
                    }
                    options={[
                      { value: "EMAIL", label: "Capture Email Address" },
                      { value: "PHONE", label: "Capture Phone / WhatsApp" },
                      { value: "NONE", label: "Q&A Only (No Required Field)" },
                    ]}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-white/70">
                    Max AI Replies Before Advancing (1–5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={selectedNode.aiMaxTurns || 3}
                    onChange={(e) =>
                      patchNode(selectedNode.id, {
                        aiMaxTurns: Math.min(
                          5,
                          Math.max(1, Number(e.target.value) || 3)
                        ),
                      })
                    }
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#232326] px-3 font-mono text-xs text-white focus:border-[#fa0cf7] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* CONDITION (FOLLOW GATE) */}
            {selectedNode.kind === "condition" && (
              <div className="space-y-3">
                <p className="text-[11px] leading-relaxed text-white/60">
                  Checks Meta API whether the user follows your account. Drag
                  from the green <strong>Following</strong> dot to your reward
                  DM and the amber <strong>Not following</strong> dot to a
                  reminder DM.
                </p>
                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Reminder text (when not following)
                  </label>
                  <textarea
                    rows={4}
                    maxLength={640}
                    value={selectedNode.text}
                    onChange={(e) =>
                      patchNode(selectedNode.id, { text: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#232323] p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* FLOATING EDIT BUTTON POPOVER */}
          {activeButton && (
            <div
              data-flow-ui="btn-popover"
              className="absolute inset-x-3 top-14 z-30 rounded-xl border border-white/15 bg-[#1a1a1c] p-4 text-white shadow-[0_24px_56px_rgba(0,0,0,0.75)] lg:inset-x-auto lg:left-[316px] lg:w-[264px]"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">Edit Button</h3>
                <button
                  type="button"
                  onClick={() => setEditingBtnId(null)}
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
                      value={activeButton.title}
                      onChange={(e) =>
                        updateButton(selectedNode.id, activeButton.id, {
                          title: e.target.value,
                        })
                      }
                      className="h-9 w-full rounded-lg border border-[#0084ff] bg-[#141416] pl-3 pr-10 text-xs text-white focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-white/45">
                      {20 - activeButton.title.length}
                    </span>
                  </div>
                </div>

                <div className="flex gap-1 rounded-lg bg-[#232325] p-1 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() =>
                      updateButton(selectedNode.id, activeButton.id, {
                        action: "NEXT_STEP",
                      })
                    }
                    className={`flex-1 rounded py-1 ${
                      activeButton.action === "NEXT_STEP"
                        ? "bg-[#3a3a3c] text-white"
                        : "text-white/55"
                    }`}
                  >
                    Next Step
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateButton(selectedNode.id, activeButton.id, {
                        action: "OPEN_URL",
                      })
                    }
                    className={`flex-1 rounded py-1 ${
                      activeButton.action === "OPEN_URL"
                        ? "bg-[#3a3a3c] text-white"
                        : "text-white/55"
                    }`}
                  >
                    Open URL
                  </button>
                </div>

                {activeButton.action === "OPEN_URL" && (
                  <div>
                    <label className="mb-1 block text-[11px] text-white/60">
                      Website URL
                    </label>
                    <input
                      type="url"
                      value={activeButton.url}
                      onChange={(e) =>
                        updateButton(selectedNode.id, activeButton.id, {
                          url: e.target.value,
                        })
                      }
                      placeholder="https://cylrc.com"
                      className="h-9 w-full rounded-lg border border-white/10 bg-[#141416] px-3 text-xs text-white focus:border-[#0084ff] focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => deleteButton(selectedNode.id, activeButton.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#f87171] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBtnId(null)}
                    className="lg-prominent rounded-full px-4 py-1.5 text-xs font-semibold"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}

        </aside>
      )}

      {/* MAIN OBSIDIAN BLUEPRINT-GRID CANVAS */}
      <div
        ref={viewportRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="bg-blueprint-grid-dark relative h-full min-h-0 flex-1 touch-none overscroll-none select-none cursor-grab overflow-hidden bg-[#0f0f0f] active:cursor-grabbing"
      >
        {!sidebarOpen && selectedNode && selectedNode.kind !== "note" && (
          <button
            data-flow-ui="open-drawer"
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open step inspector"
            className="absolute left-3 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#18181b] text-white/85 shadow-lg hover:bg-[#26262a] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {/* Top-center floating helper pill (with 1-click Disconnect button when wire is selected) */}
        <div
          data-flow-ui="helper-pill"
          className="absolute left-1/2 top-3.5 z-20 flex max-w-[calc(100%-9rem)] -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/15 bg-[#18181b]/95 px-3.5 py-1.5 font-mono text-[11px] font-medium text-[#fff100] shadow-lg sm:px-4"
        >
          {wireDraft ? (
            <span className="min-w-0 truncate">
              Release on a step to connect · Drop on canvas to unplug
            </span>
          ) : selectedEdgeId ? (
            <>
              <span className="min-w-0 truncate">Wire selected</span>
              <button
                type="button"
                onClick={() => disconnectEdge(selectedEdgeId)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ef4444] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white transition hover:bg-[#dc2626]"
              >
                <Unlink className="h-3 w-3" aria-hidden="true" />
                Disconnect
              </button>
            </>
          ) : selectedNode && selectedNode.kind !== "note" ? (
            <span className="pointer-events-none min-w-0 truncate">
              Scroll to pan · Ctrl+scroll to zoom · Click wire to disconnect
            </span>
          ) : (
            <span className="pointer-events-none min-w-0 truncate">
              Tap step to edit · Scroll to pan · Ctrl+scroll to zoom
            </span>
          )}
        </div>

        <div
          ref={stageRef}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "0 0",
          }}
          className="relative h-[900px] w-[1600px]"
        >
          {/* Dynamic DOM-Measured Cubic Bézier Wires */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
          >
            {graph.edges.map((ed) => {
              const src = portCoords.out[`${ed.sourceNodeId}:${ed.sourcePortId}`];
              const dst = portCoords.in[ed.targetNodeId];
              if (!src || !dst) return null;
              const d = makeCurve(src.x, src.y, dst.x, dst.y);
              const selected = selectedEdgeId === ed.id;
              const hovered = hoveredEdgeId === ed.id;
              const color =
                selected || hovered
                  ? "#f04438"
                  : ed.sourcePortId === "yes"
                    ? "#22c55e"
                    : ed.sourcePortId === "no"
                      ? "#f59e0b"
                      : "#a1a1aa";
              return (
                <g
                  key={ed.id}
                  onMouseEnter={() => setHoveredEdgeId(ed.id)}
                  onMouseLeave={() =>
                    setHoveredEdgeId((curr) => (curr === ed.id ? null : curr))
                  }
                >
                  {/* Wide clickable / double-clickable wire hit target */}
                  <path
                    data-edge-hit={ed.id}
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={20}
                    className="pointer-events-auto cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEdgeId(ed.id);
                      setSelectedNodeId(null);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      disconnectEdge(ed.id);
                    }}
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={color}
                    strokeWidth={selected || hovered ? 2.75 : 1.9}
                    strokeDasharray={ed.sourcePortId === "no" ? "5 4" : undefined}
                  />
                  <path
                    d={`M ${dst.x - 6} ${dst.y - 4} L ${dst.x} ${dst.y} L ${dst.x - 6} ${dst.y + 4} Z`}
                    fill={color}
                  />
                </g>
              );
            })}

            {/* Live dashed wire while dragging from any port */}
            {wireDraft && (
              <path
                d={makeCurve(
                  wireDraft.sx,
                  wireDraft.sy,
                  wireDraft.cx,
                  wireDraft.cy
                )}
                fill="none"
                stroke="#fff100"
                strokeWidth={2.2}
                strokeDasharray="6 4"
              />
            )}
          </svg>

          {/* Midpoint 1-Click Wire Disconnect Buttons (shown on hover or selection) */}
          {graph.edges.map((ed) => {
            const src = portCoords.out[`${ed.sourceNodeId}:${ed.sourcePortId}`];
            const dst = portCoords.in[ed.targetNodeId];
            if (!src || !dst) return null;
            const showBtn = selectedEdgeId === ed.id || hoveredEdgeId === ed.id;
            if (!showBtn) return null;
            const mx = (src.x + dst.x) / 2;
            const my = (src.y + dst.y) / 2;
            return (
              <button
                key={`disconnect-${ed.id}`}
                type="button"
                data-flow-ui="edge-disconnect"
                aria-label="Disconnect wire"
                title="Disconnect wire"
                onMouseEnter={() => setHoveredEdgeId(ed.id)}
                onMouseLeave={() =>
                  setHoveredEdgeId((curr) => (curr === ed.id ? null : curr))
                }
                onClick={(e) => {
                  e.stopPropagation();
                  disconnectEdge(ed.id);
                }}
                style={{ left: mx, top: my }}
                className=" absolute z-30 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#0f0f0f] bg-[#ef4444] text-white shadow-lg transition-transform hover:scale-110"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            );
          })}

          {/* Render All Graph Nodes */}
          {graph.nodes.map((node) => {
            const isSelected = selectedNodeId === node.id;

            if (node.kind === "note") {
              if (!showNotes) return null;
              const noteRows = Math.max(
                4,
                Math.ceil((node.text?.length || 1) / 34)
              );
              return (
                <div
                  key={node.id}
                  data-flow-node={node.id}
                  onPointerDown={(e) => handleNodePointerDown(node.id, e)}
                  style={{ left: node.x, top: node.y }}
                  className="group absolute z-10 w-[260px] cursor-move rounded-xl bg-[#fdf0dc] p-3.5 text-[#1c1917] shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => deleteNode(node.id)}
                    aria-label="Delete note"
                    className="absolute right-2 top-2 rounded p-0.5 text-[#78716c] opacity-0 transition hover:bg-black/10 group-hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <textarea
                    rows={noteRows}
                    value={node.text}
                    onChange={(e) =>
                      patchNode(node.id, { text: e.target.value })
                    }
                    className="no-scrollbar w-full touch-pan-y resize-none overflow-hidden bg-transparent pr-4 text-[11px] leading-relaxed text-[#1c1917] focus:outline-none"
                  />
                </div>
              );
            }

            if (node.kind === "trigger") {
              return (
                <div
                  key={node.id}
                  data-flow-node={node.id}
                  onPointerDown={(e) => handleNodePointerDown(node.id, e)}
                  style={{ left: node.x, top: node.y }}
                  className={`absolute z-10 w-[264px] cursor-move select-none rounded-2xl bg-[#e9eaec] p-3 text-[#18181b] shadow-xl ${
                    isSelected
                      ? "ring-[2.5px] ring-[#79ff72]"
                      : "ring-1 ring-black/10"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{node.title}</span>
                  </div>
                  <div className="mt-2.5 rounded-xl bg-white p-2.5">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white">
                        <Instagram className="h-3 w-3" />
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
                            className="rounded bg-[#f4f4f5] px-1.5 py-0.5 font-mono text-[9px] font-semibold"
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
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className="mt-2 h-12 w-full rounded-md object-cover"
                      />
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNodeId(node.id);
                      setSidebarOpen(true);
                    }}
                    className="mt-2 w-full rounded-xl border border-dashed border-[#b4b4bb] py-1.5 text-center text-[11px] font-semibold text-[#0084ff] hover:bg-white/60"
                  >
                    + New Trigger
                  </button>

                  <div className="relative mt-2.5 flex items-center justify-end pr-2 text-[10px] font-semibold text-[#71717a]">
                    Then
                    <PortDot
                      portKey={`${node.id}:then`}
                      connected={connectedPorts.has(`${node.id}:then`)}
                      onPointerDown={(e) => startWireDrag(node.id, "then", e)}
                      className="absolute -right-[17px]"
                    />
                  </div>
                </div>
              );
            }

            if (node.kind === "condition") {
              return (
                <div
                  key={node.id}
                  data-flow-node={node.id}
                  onPointerDown={(e) => handleNodePointerDown(node.id, e)}
                  style={{ left: node.x, top: node.y }}
                  className={`absolute z-10 w-[240px] cursor-move select-none rounded-2xl bg-[#e9eaec] p-3 text-[#18181b] shadow-xl ${
                    isSelected
                      ? "ring-[2.5px] ring-[#79ff72]"
                      : "ring-1 ring-black/10"
                  }`}
                >
                  <span
                    data-port-in={node.id}
                    className="pointer-events-none absolute -left-1 top-10 h-2 w-2 rounded-full bg-transparent"
                  />
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d4ed8]">
                    <GitBranch className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{node.title}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 rounded-xl bg-white p-2.5 text-[10px] leading-snug text-[#52525b]">
                    Checks Instagram API before unlocking the next message.
                  </p>
                  <div className="mt-2.5 space-y-2 text-[10px] font-semibold">
                    <div className="relative flex items-center justify-end pr-2 text-[#16a34a]">
                      Following
                      <PortDot
                        portKey={`${node.id}:yes`}
                        connected={connectedPorts.has(`${node.id}:yes`)}
                        color="#22c55e"
                        onPointerDown={(e) => startWireDrag(node.id, "yes", e)}
                        className="absolute -right-[17px]"
                      />
                    </div>
                    <div className="relative flex items-center justify-end pr-2 text-[#d97706]">
                      Not following
                      <PortDot
                        portKey={`${node.id}:no`}
                        connected={connectedPorts.has(`${node.id}:no`)}
                        color="#f59e0b"
                        onPointerDown={(e) => startWireDrag(node.id, "no", e)}
                        className="absolute -right-[17px]"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            if (node.kind === "aiAgent") {
              const collectLabel =
                node.aiCollectField === "PHONE"
                  ? "Phone"
                  : node.aiCollectField === "NONE"
                    ? "Q&A"
                    : "Email";
              return (
                <div
                  key={node.id}
                  data-flow-node={node.id}
                  onPointerDown={(e) => handleNodePointerDown(node.id, e)}
                  style={{ left: node.x, top: node.y }}
                  className={`absolute z-10 w-[262px] cursor-move select-none rounded-2xl bg-[#18181b] p-3 text-white shadow-xl ${
                    isSelected
                      ? "ring-[2.5px] ring-[#79ff72]"
                      : "ring-1 ring-[#fa0cf7]/45"
                  }`}
                >
                  <span
                    data-port-in={node.id}
                    className="pointer-events-none absolute -left-1 top-10 h-2 w-2 rounded-full bg-transparent"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#fa0cf7] text-[#0f0f0f]">
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <p className="font-mono text-[9px] font-bold uppercase text-[#fa0cf7]">
                          BYOK AI Agent
                        </p>
                        <p className="truncate text-xs font-semibold text-white">
                          {node.title}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[9px] font-bold text-[#fff100]">
                      {collectLabel} · {node.aiMaxTurns || 3}x
                    </span>
                  </div>

                  <div className="mt-2.5 rounded-xl border border-white/10 bg-[#232326] p-2.5 text-[11px] leading-snug text-white/85">
                    <p className="line-clamp-3">{node.text}</p>
                  </div>

                  <div className="relative mt-2.5 flex items-center justify-end pr-2 text-[10px] font-semibold text-white/75">
                    Next Step
                    <PortDot
                      portKey={`${node.id}:next`}
                      connected={connectedPorts.has(`${node.id}:next`)}
                      color="#fa0cf7"
                      onPointerDown={(e) => startWireDrag(node.id, "next", e)}
                      className="absolute -right-[17px]"
                    />
                  </div>
                </div>
              );
            }

            // privateReply OR message
            const isMainCarousel =
              node.id === "msg-main" &&
              messageFormat === "CAROUSEL" &&
              validCards.length > 0;

            return (
              <div
                key={node.id}
                data-flow-node={node.id}
                onPointerDown={(e) => handleNodePointerDown(node.id, e)}
                style={{ left: node.x, top: node.y }}
                className="absolute flex cursor-move select-none items-start gap-3"
              >
                <div
                  className={`relative z-10 w-[262px] rounded-2xl bg-[#e9eaec] p-3 text-[#18181b] shadow-xl ${
                    isSelected
                      ? "ring-[2.5px] ring-[#79ff72]"
                      : "ring-1 ring-black/10"
                  }`}
                >
                  <span
                    data-port-in={node.id}
                    className="pointer-events-none absolute -left-1 top-10 h-2 w-2 rounded-full bg-transparent"
                  />

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white">
                        <Instagram className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <p className="text-[10px] text-[#71717a]">Instagram</p>
                        <p className="truncate text-xs font-semibold">
                          {node.title}
                        </p>
                      </div>
                    </div>
                    {node.kind === "privateReply" && (
                      <MessageSquare
                        className="h-4 w-4 text-[#0084ff]"
                        aria-label="Private Reply mode"
                      />
                    )}
                  </div>

                  {isMainCarousel ? (
                    <div className="mt-2.5 space-y-1.5 overflow-hidden">
                      <div className="flex items-center justify-between px-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#52525b]">
                          <Layers className="h-3 w-3" aria-hidden="true" />
                          Carousel
                        </span>
                        <span className="rounded-full bg-[#18181b]/10 px-2 py-0.5 font-mono text-[9px] font-bold text-[#3f3f46]">
                          {validCards.length}{" "}
                          {validCards.length === 1 ? "card" : "cards"}
                        </span>
                      </div>
                      <div
                        data-flow-carousel
                        className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain touch-pan-x pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                      >
                        {validCards.map((card, i) => (
                          <div
                            key={i}
                            className={`shrink-0 snap-start overflow-hidden rounded-xl border border-black/5 bg-white shadow-sm ${
                              validCards.length > 1 ? "w-[196px]" : "w-full"
                            }`}
                          >
                            {card.imageUrl ? (
                              <img
                                src={card.imageUrl}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                draggable={false}
                                className="h-20 w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-20 flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#18181b] via-[#27272a] to-[#3f3f46] text-white/75">
                                <ImageIcon className="h-4 w-4 text-[#fff100]" aria-hidden="true" />
                                <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-white/70">
                                  Card #{i + 1}
                                </span>
                              </div>
                            )}
                            <div className="p-2">
                              <p className="truncate text-[11px] font-semibold text-[#18181b]">
                                {card.title}
                              </p>
                              {card.subtitle && (
                                <p className="mt-0.5 line-clamp-1 text-[10px] text-[#71717a]">
                                  {card.subtitle}
                                </p>
                              )}
                              {card.buttonTitle && (
                                <div className="mt-1.5 truncate rounded-md border border-[#e4e4e7] bg-[#fafafa] px-2 py-1 text-center text-[10px] font-semibold text-[#1d4ed8]">
                                  {card.buttonTitle}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2.5 rounded-xl bg-white p-2.5 text-[11px] leading-snug text-[#27272a]">
                      <p className="line-clamp-4">{node.text}</p>
                      {(node.buttons || []).map((btn) => (
                        <div
                          key={btn.id}
                          className="relative mt-2 flex items-center justify-between rounded-lg border border-[#e4e4e7] bg-[#fafafa] px-2.5 py-1.5 text-[11px] font-semibold"
                        >
                          <span className="truncate">{btn.title}</span>
                          {btn.action === "OPEN_URL" ? (
                            <span className="inline-flex shrink-0 items-center gap-1">
                              <Link2 className="h-3 w-3 text-[#0084ff]" />
                              <span className="h-2 w-2 rounded-full border border-[#f59e0b]" />
                            </span>
                          ) : (
                            <PortDot
                              portKey={`${node.id}:${btn.id}`}
                              connected={connectedPorts.has(
                                `${node.id}:${btn.id}`
                              )}
                              onPointerDown={(e) =>
                                startWireDrag(node.id, btn.id, e)
                              }
                              className="absolute -right-[5px]"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {node.kind === "message" && node.delayEnabled && (
                    <>
                      <div className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-[#ede9fe] py-2 text-[11px] font-semibold text-[#5b21b6]">
                        <Clock className="h-3.5 w-3.5" />
                        Waiting {node.delayHours || 23} hr...
                      </div>
                      <div className="mt-2 rounded-xl bg-white p-2.5 text-[11px] leading-snug text-[#27272a]">
                        <p className="line-clamp-2">{node.followUpText}</p>
                      </div>
                    </>
                  )}

                  <div className="relative mt-2.5 flex items-center justify-end pr-2 text-[10px] font-semibold text-[#71717a]">
                    Next Step
                    <PortDot
                      portKey={`${node.id}:next`}
                      connected={connectedPorts.has(`${node.id}:next`)}
                      onPointerDown={(e) => startWireDrag(node.id, "next", e)}
                      className="absolute -right-[17px]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* TOP-RIGHT: Electric Yellow Circular "+" Add Step FAB */}
        <div data-flow-ui="fab" className="absolute right-4 top-4 z-20">
          <button
            type="button"
            onClick={() => setShowAddMenu((v) => !v)}
            aria-label="Add step"
            className="kinetic-cta flex h-12 w-12 items-center justify-center rounded-full bg-[#fff100] text-[#0f0f0f] shadow-xl transition-colors hover:bg-[#fa0cf7]"
          >
            <Plus className="h-6 w-6" />
          </button>

          {showAddMenu && (
            <div className="absolute right-0 top-14 w-56 space-y-1 rounded-xl border border-white/10 bg-[#262626] p-2 text-xs text-white shadow-2xl">
              <button
                type="button"
                onClick={() => addNode("message")}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#4da6ff]" />
                Send Message (24h DM)
              </button>
              <button
                type="button"
                onClick={() => addNode("privateReply")}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#a78bfa]" />
                Private Reply (Opening DM)
              </button>
              <button
                type="button"
                onClick={() => addNode("condition")}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
              >
                <GitBranch className="h-3.5 w-3.5 text-[#4ade80]" />
                Condition: Follow Gate
              </button>
              <button
                type="button"
                onClick={() => addNode("aiAgent")}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#fa0cf7]" />
                AI Agent (BYOK)
              </button>
              <button
                type="button"
                onClick={() => addNode("note")}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
              >
                <StickyNote className="h-3.5 w-3.5 text-[#fde68a]" />
                Sticky Note
              </button>
            </div>
          )}
        </div>

        {/* MID-RIGHT: Auto Arrange, Zoom In, Zoom Out */}
        <div
          data-flow-ui="zoom"
          className="absolute right-5 top-1/2 z-20 flex -translate-y-1/2 flex-col overflow-hidden rounded-lg border border-white/10 bg-[#2a2a2c] shadow-lg"
        >
          <button
            type="button"
            onClick={autoArrange}
            aria-label="Auto arrange steps"
            title="Auto arrange steps"
            className="flex h-9 w-9 items-center justify-center text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Sparkles className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))
            }
            aria-label="Zoom in"
            className="flex h-9 w-9 items-center justify-center border-t border-white/10 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))
            }
            aria-label="Zoom out"
            className="flex h-9 w-9 items-center justify-center border-t border-white/10 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        {/* BOTTOM-RIGHT: Toggle Sticky Notes */}
        <button
          data-flow-ui="notes-toggle"
          type="button"
          onClick={() => setShowNotes((v) => !v)}
          aria-label="Toggle canvas notes"
          title={showNotes ? "Hide notes" : "Show notes"}
          className={`absolute bottom-5 right-5 z-20 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 shadow-lg transition ${
            showNotes
              ? "bg-[#fdf0dc] text-[#1c1917]"
              : "bg-[#2a2a2c] text-white/75 hover:text-white"
          }`}
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function PortDot({
  portKey,
  connected,
  color = "#9ca3af",
  onPointerDown,
  className = "",
}: {
  portKey: string;
  connected: boolean;
  color?: string;
  onPointerDown: (e: React.PointerEvent) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      data-port-out={portKey}
      onPointerDown={onPointerDown}
      aria-label="Drag to connect step"
      title="Drag to connect step"
      style={{
        backgroundColor: connected ? color : "#e9eaec",
        borderColor: color,
      }}
      className={`z-10 h-3 w-3 cursor-crosshair rounded-full border-2 transition hover:scale-125 ${className}`}
    />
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
