import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { encryptToken } from "@/lib/crypto";
import { validateSafeHttpsUrl } from "@/lib/contacts";
import {
  AI_PROVIDER_PRESETS,
  DEFAULT_AI_SYSTEM_PROMPT,
  maskApiKeyHint,
  safeGetStoredAiConfig,
  stripSecretFromAiConfig,
} from "@/lib/aiAgent";
import {
  demoClearAiKey,
  demoGetAiConfig,
  demoUpdateAiConfig,
  isDemoUser,
} from "@/lib/demoStore";

export const dynamic = "force-dynamic";

const providerEnum = z.enum([
  "OPENAI",
  "GEMINI",
  "ANTHROPIC",
  "GROQ",
  "OPENROUTER",
]);

const triggerModeEnum = z.enum(["FALLBACK", "ALL_DMS", "FLOW_ONLY"]);

const updateSchema = z.object({
  accountId: z.string().min(1),
  enabled: z.boolean().default(false),
  provider: providerEnum.default("OPENAI"),
  model: z.string().trim().min(1).max(120).default("gpt-4o-mini"),
  apiKey: z.string().trim().max(400).optional(),
  customBaseUrl: z.string().trim().max(500).default(""),
  agentName: z.string().trim().min(1).max(80).default("Studio Assistant"),
  systemPrompt: z
    .string()
    .trim()
    .min(1)
    .max(4000)
    .default(DEFAULT_AI_SYSTEM_PROMPT),
  knowledgeBase: z.string().max(15000).default(""),
  temperature: z.number().min(0).max(1.2).default(0.4),
  maxReplyChars: z.number().int().min(120).max(950).default(600),
  triggerMode: triggerModeEnum.default("FALLBACK"),
  maxTurnsPerContact: z.number().int().min(1).max(50).default(8),
  dailyRequestCap: z.number().int().min(5).max(10000).default(250),
  handoffKeywords: z
    .string()
    .max(500)
    .default("human, agent, support, refund, manager"),
});

async function verifyOwnedAccount(accountId: string, userId: string) {
  return prisma.instagramAccount.findFirst({
    where: {
      id: accountId,
      OR: [{ userId }, { userId: null }],
    },
    select: { id: true },
  });
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accountId = new URL(request.url).searchParams.get("accountId");
  if (!accountId) {
    return NextResponse.json(
      { error: "accountId is required" },
      { status: 400 }
    );
  }

  if (isDemoUser(user)) {
    return NextResponse.json({
      config: demoGetAiConfig(accountId),
      presets: AI_PROVIDER_PRESETS,
    });
  }

  const owned = await verifyOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const stored = await safeGetStoredAiConfig(accountId);
  return NextResponse.json({
    config: stripSecretFromAiConfig(stored, accountId),
    presets: AI_PROVIDER_PRESETS,
  });
}

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;
  let validatedBaseUrl = "";
  if (data.provider === "OPENROUTER" && data.customBaseUrl.trim()) {
    const check = validateSafeHttpsUrl(data.customBaseUrl);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    validatedBaseUrl = check.url;
  }

  const rawKey = data.apiKey?.trim() || "";
  const hint = rawKey ? maskApiKeyHint(rawKey) : undefined;

  if (isDemoUser(user)) {
    const current = demoGetAiConfig(data.accountId);
    if (data.enabled && !rawKey && !current.hasApiKey) {
      // Allow Demo Mode preview even without a real key, or save real key if provided
    }
    const updated = demoUpdateAiConfig(data.accountId, {
      enabled: data.enabled,
      provider: data.provider,
      model: data.model,
      customBaseUrl: validatedBaseUrl,
      agentName: data.agentName,
      systemPrompt: data.systemPrompt,
      knowledgeBase: data.knowledgeBase,
      temperature: data.temperature,
      maxReplyChars: data.maxReplyChars,
      triggerMode: data.triggerMode,
      maxTurnsPerContact: data.maxTurnsPerContact,
      dailyRequestCap: data.dailyRequestCap,
      handoffKeywords: data.handoffKeywords,
      ...(rawKey ? { rawApiKey: rawKey, apiKeyHint: hint } : {}),
    });
    return NextResponse.json({ config: updated });
  }

  const owned = await verifyOwnedAccount(data.accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const existing = await safeGetStoredAiConfig(data.accountId);
  const nextKeyEnc = rawKey
    ? encryptToken(rawKey)
    : existing?.apiKeyEnc || null;
  const nextHint = rawKey ? hint! : existing?.apiKeyHint || null;

  if (data.enabled && !nextKeyEnc) {
    return NextResponse.json(
      { error: "Paste and save your provider API key before enabling live AI replies." },
      { status: 400 }
    );
  }

  try {
    const saved = await prisma.aiAgentConfig.upsert({
      where: { accountId: data.accountId },
      update: {
        enabled: data.enabled,
        provider: data.provider,
        model: data.model,
        apiKeyEnc: nextKeyEnc,
        apiKeyHint: nextHint,
        customBaseUrl: validatedBaseUrl || null,
        agentName: data.agentName,
        systemPrompt: data.systemPrompt,
        knowledgeBase: data.knowledgeBase,
        temperature: data.temperature,
        maxReplyChars: data.maxReplyChars,
        triggerMode: data.triggerMode,
        maxTurnsPerContact: data.maxTurnsPerContact,
        dailyRequestCap: data.dailyRequestCap,
        handoffKeywords: data.handoffKeywords,
      },
      create: {
        accountId: data.accountId,
        enabled: data.enabled,
        provider: data.provider,
        model: data.model,
        apiKeyEnc: nextKeyEnc,
        apiKeyHint: nextHint,
        customBaseUrl: validatedBaseUrl || null,
        agentName: data.agentName,
        systemPrompt: data.systemPrompt,
        knowledgeBase: data.knowledgeBase,
        temperature: data.temperature,
        maxReplyChars: data.maxReplyChars,
        triggerMode: data.triggerMode,
        maxTurnsPerContact: data.maxTurnsPerContact,
        dailyRequestCap: data.dailyRequestCap,
        handoffKeywords: data.handoffKeywords,
      },
    });

    return NextResponse.json({
      config: {
        accountId: saved.accountId,
        enabled: saved.enabled,
        provider: saved.provider,
        model: saved.model,
        hasApiKey: Boolean(saved.apiKeyEnc),
        apiKeyHint: saved.apiKeyHint,
        customBaseUrl: saved.customBaseUrl || "",
        agentName: saved.agentName,
        systemPrompt: saved.systemPrompt,
        knowledgeBase: saved.knowledgeBase,
        temperature: saved.temperature,
        maxReplyChars: saved.maxReplyChars,
        triggerMode: saved.triggerMode,
        maxTurnsPerContact: saved.maxTurnsPerContact,
        dailyRequestCap: saved.dailyRequestCap,
        handoffKeywords: saved.handoffKeywords,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        error: msg.includes("does not exist")
          ? "Database table AiAgentConfig is not migrated yet. Run `npx prisma db push`."
          : "Failed to save AI Agent configuration.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accountId = new URL(request.url).searchParams.get("accountId");
  if (!accountId) {
    return NextResponse.json(
      { error: "accountId is required" },
      { status: 400 }
    );
  }

  if (isDemoUser(user)) {
    return NextResponse.json({ config: demoClearAiKey(accountId) });
  }

  const owned = await verifyOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  try {
    await prisma.aiAgentConfig.updateMany({
      where: { accountId },
      data: {
        enabled: false,
        apiKeyEnc: null,
        apiKeyHint: null,
      },
    });
  } catch {
    // Ignore if table not migrated yet
  }

  const stored = await safeGetStoredAiConfig(accountId);
  return NextResponse.json({
    config: stripSecretFromAiConfig(stored, accountId),
  });
}
