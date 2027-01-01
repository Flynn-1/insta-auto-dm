import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decryptToken } from "@/lib/crypto";
import {
  buildCopilotSystemPrompt,
  buildSimpleGreetingReply,
  callByokProvider,
  computeHumanReplyDelayMs,
  DEFAULT_AI_SYSTEM_PROMPT,
  detectPromptInjection,
  extractIntentFromAiReply,
  isSimpleGreeting,
  SAFE_INJECTION_DEFLECTION,
  safeGetStoredAiConfig,
  sanitizeAiOutboundReply,
  type AiChannelType,
} from "@/lib/aiAgent";
import {
  DEFAULT_AI_COPILOT_PROFILE,
  parseBasicPayload,
  serializeBasicPayload,
  type AiCopilotProfile,
} from "@/lib/basicPayload";
import { validateSafeHttpsUrlAsync } from "@/lib/contacts";
import { demoGetStoredAiConfig, isDemoUser } from "@/lib/demoStore";
import { requireOwnedAccount } from "@/lib/ownership";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const copilotSchema = z.object({
  voiceTone: z.enum([
    "CASUAL_CREATOR",
    "WARM_COACH",
    "DIRECT_CLOSER",
    "FRIENDLY_SUPPORT",
    "WITTY",
    "CUSTOM",
  ]),
  customToneNotes: z.string().max(1000).default(""),
  replyLength: z.enum(["SHORT", "MEDIUM", "DETAILED"]).default("SHORT"),
  emojiLevel: z.enum(["NONE", "LIGHT", "EXPRESSIVE"]).default("LIGHT"),
  language: z.string().trim().max(60).default("Auto-match follower"),
  sampleReplies: z.array(z.string().trim().max(600)).max(6).default([]),
  voiceDna: z.string().max(2000).default(""),
  guardrails: z.string().max(1500).default(""),
  faqs: z
    .array(
      z.object({
        q: z.string().trim().min(1).max(300),
        a: z.string().trim().min(1).max(1000),
      })
    )
    .max(20)
    .default([]),
  approvedLinks: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        url: z
          .string()
          .trim()
          .url()
          .regex(/^https:\/\//i, "Approved links must use https://"),
        note: z.string().trim().max(200).optional(),
      })
    )
    .max(15)
    .default([]),
  channels: z.object({
    dms: z.enum(["OFF", "FALLBACK", "ALL"]).default("FALLBACK"),
    storyReplies: z.boolean().default(false),
    storyMentions: z.boolean().default(false),
    liveComments: z.boolean().default(false),
    postComments: z.boolean().default(false),
  }),
  intentRadar: z.object({
    enabled: z.boolean().default(true),
    autoTagHotLeads: z.boolean().default(true),
    autoPauseOnHotLead: z.boolean().default(false),
    alertWebhookOnHotLead: z.boolean().default(false),
  }),
  humanization: z
    .object({
      delayMode: z.enum(["ADAPTIVE", "INSTANT"]).default("ADAPTIVE"),
      casualImperfections: z.enum(["OFF", "SUBTLE"]).default("SUBTLE"),
    })
    .default({ delayMode: "ADAPTIVE", casualImperfections: "SUBTLE" }),
});

const putSchema = z.object({
  accountId: z.string().min(1).max(100),
  copilot: copilotSchema,
});

const postActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("EXTRACT_VOICE_DNA"),
    accountId: z.string().min(1).max(100),
    sampleReplies: z.array(z.string().max(600)).max(6).default([]),
    scanHistory: z.boolean().optional().default(false),
  }),
  z.object({
    action: z.literal("IMPORT_URL"),
    accountId: z.string().min(1).max(100),
    url: z.string().trim().min(8).max(500),
  }),
  z.object({
    action: z.literal("SIMULATE"),
    accountId: z.string().min(1).max(100),
    channel: z
      .enum(["DM", "STORY_REPLY", "STORY_MENTION", "LIVE_COMMENT", "POST_COMMENT"])
      .default("DM"),
    message: z.string().trim().min(1).max(1000),
    copilot: copilotSchema,
  }),
]);

// Lightweight in-memory demo store for preview accounts without mutating DB
const demoCopilotStore = new Map<string, AiCopilotProfile>();

function buildHeuristicVoiceDna(samples: string[]): string {
  const joined = samples.join(" ");
  const avgLen = Math.round(
    samples.reduce((sum, s) => sum + s.split(/\s+/).length, 0) /
      Math.max(1, samples.length)
  );
  const emojiMatches = joined.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || [];
  const exclamations = (joined.match(/!/g) || []).length;
  const casualHints: string[] = [];
  if (/\b(hey|yo|hiya|heya)\b/i.test(joined)) casualHints.push("warm casual greetings");
  if (/\b(dm|link|drop|grab|tap)\b/i.test(joined)) casualHints.push("direct creator CTA phrasing");
  if (/\b(thanks|appreciate|love|awesome|stoked)\b/i.test(joined)) casualHints.push("upbeat appreciative tone");
  return [
    `Sentence pace: concise (~${Math.max(4, avgLen)} words/reply), punchy Instagram DM style.`,
    `Energy: ${exclamations >= samples.length ? "enthusiastic with exclamation marks" : "relaxed and conversational"}.`,
    `Emoji habit: ${emojiMatches.length === 0 ? "minimal/no emojis" : `uses ~${Math.max(1, Math.round(emojiMatches.length / samples.length))} expressive emoji per reply`}.`,
    casualHints.length > 0 ? `Signature traits: ${casualHints.join(", ")}.` : "Signature traits: clear, natural, human tone without corporate filler.",
  ].join("\n");
}

function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accountId = request.nextUrl.searchParams.get("accountId")?.trim() || "";
  if (!accountId) {
    return NextResponse.json({ error: "accountId is required" }, { status: 400 });
  }

  const demo = isDemoUser(user);
  if (!demo) {
    const owned = await requireOwnedAccount(accountId, user.id);
    if (!owned) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }
  }

  const storedAi = demo
    ? demoGetStoredAiConfig(accountId)
    : await safeGetStoredAiConfig(accountId);

  let copilot: AiCopilotProfile = { ...DEFAULT_AI_COPILOT_PROFILE };
  if (demo) {
    copilot = demoCopilotStore.get(accountId) ?? { ...DEFAULT_AI_COPILOT_PROFILE };
  } else {
    const row = await prisma.accountBasicSettings.findUnique({
      where: { accountId },
      select: { conversationStarters: true },
    });
    const payload = parseBasicPayload(row?.conversationStarters);
    if (payload.aiCopilot) {
      copilot = payload.aiCopilot;
    }
  }

  return NextResponse.json({
    copilot,
    hasByokKey: Boolean(storedAi?.apiKeyEnc),
    provider: storedAi?.provider || "OPENAI",
    model: storedAi?.model || "gpt-4o-mini",
    aiEnabled: Boolean(storedAi?.enabled),
  });
}

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid AI Co-Pilot configuration." },
      { status: 400 }
    );
  }

  const { accountId, copilot } = parsed.data;
  const demo = isDemoUser(user);

  if (demo) {
    demoCopilotStore.set(accountId, copilot);
    return NextResponse.json({ ok: true, copilot });
  }

  const owned = await requireOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const existing = await prisma.accountBasicSettings.findUnique({
    where: { accountId },
    select: { conversationStarters: true },
  });
  const currentPayload = parseBasicPayload(existing?.conversationStarters);
  const serialized = serializeBasicPayload({
    ...currentPayload,
    aiCopilot: copilot,
  });

  await prisma.accountBasicSettings.upsert({
    where: { accountId },
    create: {
      accountId,
      conversationStarters: serialized,
    },
    update: {
      conversationStarters: serialized,
    },
  });

  return NextResponse.json({ ok: true, copilot });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`ai-copilot:user:${user.id}`, 15, 10 * 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSec);
  }
  const ipRl = checkRateLimit(`ai-copilot:ip:${ip}`, 25, 10 * 60_000);
  if (!ipRl.allowed) {
    return rateLimitResponse(ipRl.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = postActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid action request." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const demo = isDemoUser(user);
  if (!demo) {
    const owned = await requireOwnedAccount(d.accountId, user.id);
    if (!owned) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }
  }

  if (d.action === "IMPORT_URL") {
    const check = await validateSafeHttpsUrlAsync(d.url);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    try {
      const res = await fetch(check.url, {
        method: "GET",
        redirect: "manual",
        headers: {
          "User-Agent": "cylrcDM-KnowledgeImporter/1.0",
          Accept: "text/html,text/plain",
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: `Page returned HTTP ${res.status}.` },
          { status: 400 }
        );
      }
      const reader = res.body?.getReader();
      let raw = "";
      if (reader) {
        const decoder = new TextDecoder();
        let bytes = 0;
        while (bytes < 250_000) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          raw += decoder.decode(value, { stream: true });
        }
        await reader.cancel().catch(() => undefined);
      } else {
        raw = (await res.text()).slice(0, 250_000);
      }
      const extractedText = stripHtmlToPlainText(raw);
      if (!extractedText) {
        return NextResponse.json(
          { error: "No readable text found on that URL." },
          { status: 400 }
        );
      }
      return NextResponse.json({ ok: true, text: extractedText });
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error ? err.message : "Failed to fetch URL content.",
        },
        { status: 502 }
      );
    }
  }

  const storedAi = demo
    ? demoGetStoredAiConfig(d.accountId)
    : await safeGetStoredAiConfig(d.accountId);

  let apiKey = "";
  if (storedAi?.apiKeyEnc) {
    try {
      apiKey = decryptToken(storedAi.apiKeyEnc);
    } catch {
      apiKey = "";
    }
  }

  if (d.action === "EXTRACT_VOICE_DNA") {
    let samples = d.sampleReplies.map((s) => s.trim()).filter(Boolean);
    if (d.scanHistory && !demo) {
      const recentJobs = await prisma.dmJob.findMany({
        where: {
          accountId: d.accountId,
          status: "SENT",
          triggerType: { in: ["MANUAL", "DM", "COMMENT", "AI_AGENT"] },
        },
        orderBy: { sentAt: "desc" },
        take: 12,
        select: { dmMessage: true },
      });
      const fromDb = recentJobs
        .map((j) => j.dmMessage.trim())
        .filter((m) => m.length >= 12 && m.length <= 400 && !m.startsWith("["))
        .slice(0, 6);
      samples = Array.from(new Set([...samples, ...fromDb])).slice(0, 6);
    }

    if (samples.length === 0) {
      return NextResponse.json(
        { error: "Add at least 1 sample reply first (or send a few replies)." },
        { status: 400 }
      );
    }

    if (storedAi && apiKey) {
      const aiRes = await callByokProvider({
        provider: storedAi.provider,
        model: storedAi.model,
        apiKey,
        customBaseUrl: storedAi.customBaseUrl,
        agentName: storedAi.agentName,
        systemPrompt:
          "You analyze a social media creator's real replies and output a crisp 4-bullet Voice DNA fingerprint describing their sentence length, greeting/signoff habits, emoji style, vocabulary/slang, and energy. Keep it under 90 words.",
        userMessage: `Analyze these creator replies:\n${samples
          .map((s, i) => `${i + 1}. ${s}`)
          .join("\n")}`,
        temperature: 0.3,
        maxReplyChars: 650,
        timeoutMs: 10_000,
        skipInjectionGuard: true,
      });
      if (aiRes.ok && aiRes.reply) {
        return NextResponse.json({
          ok: true,
          voiceDna: aiRes.reply.trim(),
          samplesUsed: samples.length,
          source: "BYOK",
        });
      }
    }

    return NextResponse.json({
      ok: true,
      voiceDna: buildHeuristicVoiceDna(samples),
      samplesUsed: samples.length,
      source: "HEURISTIC",
    });
  }

  // SIMULATE
  const channel = d.channel as AiChannelType;
  const simulatedDelaySec =
    d.copilot.humanization.delayMode === "INSTANT"
      ? 0
      : Math.round(
          computeHumanReplyDelayMs({
            text: d.message,
            hasRecentBackAndForth: false,
          }) / 1000
        );
  if (storedAi && apiKey) {
    const systemPrompt = buildCopilotSystemPrompt(
      storedAi.systemPrompt || DEFAULT_AI_SYSTEM_PROMPT,
      d.copilot,
      channel
    );
    const aiRes = await callByokProvider({
      provider: storedAi.provider,
      model: storedAi.model,
      apiKey,
      customBaseUrl: storedAi.customBaseUrl,
      agentName: storedAi.agentName,
      systemPrompt,
      knowledgeBase: storedAi.knowledgeBase,
      userMessage: d.message,
      temperature: storedAi.temperature,
      maxReplyChars: storedAi.maxReplyChars,
      timeoutMs: 10_000,
    });
    if (aiRes.ok) {
      const { cleanReply, intent } = extractIntentFromAiReply(aiRes.reply);
      return NextResponse.json({
        ok: true,
        reply: cleanReply,
        intent,
        handoff: aiRes.handoff,
        simulatedDelaySec,
        source: "BYOK",
      });
    }
    return NextResponse.json(
      { error: aiRes.error || "AI simulation failed." },
      { status: 400 }
    );
  }

  // Preview / Demo mode fallback so user can test Voice & Intent immediately
  if (detectPromptInjection(d.message)) {
    return NextResponse.json({
      ok: true,
      reply: SAFE_INJECTION_DEFLECTION,
      intent: "NONE",
      handoff: false,
      simulatedDelaySec,
      source: "GUARDRAIL",
    });
  }
  if (isSimpleGreeting(d.message)) {
    return NextResponse.json({
      ok: true,
      reply: buildSimpleGreetingReply(d.message),
      intent: d.copilot.intentRadar.enabled ? "CURIOUS" : "NONE",
      handoff: false,
      simulatedDelaySec,
      source: "SIMULATED",
    });
  }
  const lower = d.message.toLowerCase();
  const isHot = /\b(price|cost|buy|book|link|sign up|checkout|discount|how much|available)\b/.test(lower);
  const isSupport = /\b(refund|broken|issue|error|cancel|help|human|support)\b/.test(lower);
  const isWarm = /\b(how does|include|details|work|more info|tell me)\b/.test(lower);
  const intent = !d.copilot.intentRadar.enabled
    ? "NONE"
    : isHot
      ? "HOT"
      : isSupport
        ? "SUPPORT"
        : isWarm
          ? "WARM"
          : "CURIOUS";
  const emoji =
    d.copilot.emojiLevel === "NONE"
      ? ""
      : d.copilot.emojiLevel === "EXPRESSIVE"
        ? " ✨🔥"
        : " 🙌";
  const opener =
    channel === "STORY_MENTION"
      ? "Appreciate the Story tag so much!"
      : channel === "STORY_REPLY"
        ? "Love that you caught that Story!"
        : channel === "LIVE_COMMENT"
          ? "Thanks for hanging out on the Live!"
          : "Hey!";
  const firstLink = d.copilot.approvedLinks[0];
  const bodyReply = isHot && firstLink
    ? `${opener} Here's the direct link for ${firstLink.label}: ${firstLink.url}${emoji}`
    : isSupport
      ? `${opener} I'm flagging this for our team so a human can help you directly right away.`
      : `${opener} Happy to help with that, let me know what you're looking to grab and I'll point you straight to it${emoji}`;

  return NextResponse.json({
    ok: true,
    reply: sanitizeAiOutboundReply(bodyReply),
    intent,
    handoff: isSupport,
    simulatedDelaySec,
    source: "SIMULATED",
  });
}
