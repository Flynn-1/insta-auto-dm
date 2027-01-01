import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { decryptToken } from "@/lib/crypto";
import {
  buildDemoSimulatedAiReply,
  callByokProvider,
  DEFAULT_AI_SYSTEM_PROMPT,
  loadRecentContactTurns,
  safeGetStoredAiConfig,
  stripSecretFromAiConfig,
  type AiTurn,
} from "@/lib/aiAgent";
import { listDemoInboxThreads } from "@/lib/inbox";
import { demoGetStoredAiConfig, isDemoUser } from "@/lib/demoStore";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const testSchema = z.object({
  accountId: z.string().min(1),
  mode: z.enum(["PING", "SANDBOX", "DRAFT"]).default("SANDBOX"),
  prompt: z.string().max(1500).default(""),
  contactId: z.string().optional(),
  provider: z
    .enum(["OPENAI", "GEMINI", "ANTHROPIC", "GROQ", "OPENROUTER"])
    .optional(),
  model: z.string().trim().max(120).optional(),
  apiKey: z.string().trim().max(400).optional(),
  customBaseUrl: z.string().trim().max(500).optional(),
  agentName: z.string().trim().max(80).optional(),
  systemPrompt: z.string().max(4000).optional(),
  knowledgeBase: z.string().max(15000).optional(),
  temperature: z.number().min(0).max(1.2).optional(),
  maxReplyChars: z.number().int().min(120).max(950).optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const userRl = checkRateLimit(`ai-agent-test:user:${user.id}`, 15, 10 * 60_000);
  if (!userRl.allowed) {
    return rateLimitResponse(userRl.retryAfterSec);
  }
  const ipRl = checkRateLimit(`ai-agent-test:ip:${ip}`, 25, 10 * 60_000);
  if (!ipRl.allowed) {
    return rateLimitResponse(ipRl.retryAfterSec);
  }

  const body = await request.json().catch(() => ({}));
  const parsed = testSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const demo = isDemoUser(user);

  if (!demo) {
    const owned = await prisma.instagramAccount.findFirst({
      where: {
        id: d.accountId,
        userId: user.id,
      },
      select: { id: true },
    });
    if (!owned) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }
  }

  const stored = demo
    ? demoGetStoredAiConfig(d.accountId)
    : await safeGetStoredAiConfig(d.accountId);

  const provider = d.provider || stored?.provider || "OPENAI";
  const model = d.model || stored?.model || "gpt-4o-mini";
  const customBaseUrl = d.customBaseUrl ?? stored?.customBaseUrl ?? "";
  const agentName = d.agentName || stored?.agentName || "Studio Assistant";
  const systemPrompt =
    d.systemPrompt || stored?.systemPrompt || DEFAULT_AI_SYSTEM_PROMPT;
  const knowledgeBase = d.knowledgeBase ?? stored?.knowledgeBase ?? "";
  const temperature = d.temperature ?? stored?.temperature ?? 0.4;
  const maxReplyChars = d.maxReplyChars ?? stored?.maxReplyChars ?? 600;

  let resolvedKey = d.apiKey?.trim() || "";
  if (!resolvedKey && stored?.apiKeyEnc) {
    try {
      resolvedKey = decryptToken(stored.apiKeyEnc);
    } catch {
      resolvedKey = "";
    }
  }

  if (d.mode === "PING") {
    if (!resolvedKey) {
      return NextResponse.json(
        { error: "Enter an API key first to test the connection." },
        { status: 400 }
      );
    }
    const pingRes = await callByokProvider({
      provider,
      model,
      apiKey: resolvedKey,
      customBaseUrl,
      agentName,
      systemPrompt: "Reply with the exact phrase: Connected and ready!",
      userMessage: "Connection check",
      temperature: 0,
      maxReplyChars: 120,
      timeoutMs: 8000,
      skipInjectionGuard: true,
    });
    if (!pingRes.ok) {
      return NextResponse.json(
        { error: pingRes.error || "Connection test failed" },
        { status: 400 }
      );
    }
    return NextResponse.json({
      ok: true,
      reply: pingRes.reply,
      latencyMs: pingRes.latencyMs,
      provider,
      model,
    });
  }

  let history: AiTurn[] = [];
  let userMessage =
    d.prompt.trim() || "Hi! What's included in your Creator Kit and how much is it?";
  let targetUsername: string | null = null;

  if (d.mode === "DRAFT" && d.contactId) {
    if (demo) {
      const thread = listDemoInboxThreads(d.accountId).find(
        (t) => t.contactId === d.contactId
      );
      if (thread) {
        targetUsername = thread.username;
        const threadMsgs = thread.messages.slice(-8);
        history = threadMsgs.slice(0, -1).map((m) => ({
          role: m.direction === "INBOUND" ? "user" : "assistant",
          content: m.text,
        }));
        const lastInbound = [...threadMsgs]
          .reverse()
          .find((m) => m.direction === "INBOUND");
        userMessage =
          lastInbound?.text || d.prompt.trim() || "Following up on our chat";
      }
    } else {
      const contact = await prisma.contact.findUnique({
        where: { id: d.contactId },
      });
      if (contact && contact.accountId === d.accountId) {
        targetUsername = contact.username;
        const turns = await loadRecentContactTurns(
          d.accountId,
          contact.igUserId,
          8
        );
        if (turns.length > 0) {
          history = turns.slice(0, -1);
          const lastUser = [...turns].reverse().find((t) => t.role === "user");
          userMessage =
            lastUser?.content || d.prompt.trim() || "Following up on our chat";
        }
      }
    }
  }

  // In Demo Mode without a real API key, return a realistic demo preview so users can try the UX immediately
  if (!resolvedKey && demo) {
    const publicCfg = stripSecretFromAiConfig(stored, d.accountId);
    const simulated = buildDemoSimulatedAiReply(
      { ...publicCfg, agentName },
      userMessage,
      targetUsername || "alex.follower"
    );
    return NextResponse.json({
      ok: true,
      reply: simulated,
      handoff: false,
      latencyMs: 185,
      demoSimulated: true,
    });
  }

  if (!resolvedKey) {
    return NextResponse.json(
      {
        error:
          "No BYOK API key saved yet. Add your OpenAI, Gemini, Anthropic, Groq, or OpenRouter key in Settings → AI Agent.",
      },
      { status: 400 }
    );
  }

  const res = await callByokProvider({
    provider,
    model,
    apiKey: resolvedKey,
    customBaseUrl,
    agentName,
    systemPrompt,
    knowledgeBase,
    contactContext: targetUsername ? `Username: @${targetUsername}` : undefined,
    history,
    userMessage,
    temperature,
    maxReplyChars,
    timeoutMs: 9000,
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: res.error || "AI generation failed" },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    reply: res.reply,
    handoff: res.handoff,
    latencyMs: res.latencyMs,
    demoSimulated: false,
  });
}
