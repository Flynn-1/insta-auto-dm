import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  demoGetBasicSettings,
  demoUpdateBasicSettings,
  isDemoUser,
} from "@/lib/demoStore";

export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  accountId: z.string().min(1),
  conversationStarters: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        reply: z.string().trim().min(1).max(1000),
      })
    )
    .max(4)
    .default([]),
  optOutEnabled: z.boolean().default(true),
  optOutKeywords: z.string().max(400).default("stop, unsubscribe"),
  optOutMessage: z
    .string()
    .max(640)
    .default(
      "You've been unsubscribed from automated DMs. Send START anytime to opt back in."
    ),
});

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
    return NextResponse.json({ settings: demoGetBasicSettings(accountId) });
  }

  const row = await prisma.accountBasicSettings.findUnique({
    where: { accountId },
  });

  if (!row) {
    return NextResponse.json({
      settings: {
        accountId,
        conversationStarters: [],
        optOutEnabled: true,
        optOutKeywords: "stop, unsubscribe",
        optOutMessage:
          "You've been unsubscribed from automated DMs. Send START anytime to opt back in.",
      },
    });
  }

  let starters: Array<{ title: string; reply: string }> = [];
  try {
    starters = JSON.parse(row.conversationStarters);
  } catch {
    starters = [];
  }

  return NextResponse.json({
    settings: {
      accountId: row.accountId,
      conversationStarters: starters,
      optOutEnabled: row.optOutEnabled,
      optOutKeywords: row.optOutKeywords,
      optOutMessage: row.optOutMessage,
    },
  });
}

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { accountId, conversationStarters, optOutEnabled, optOutKeywords, optOutMessage } =
    parsed.data;

  if (isDemoUser(user)) {
    return NextResponse.json({
      settings: demoUpdateBasicSettings(accountId, {
        conversationStarters,
        optOutEnabled,
        optOutKeywords,
        optOutMessage,
      }),
    });
  }

  const saved = await prisma.accountBasicSettings.upsert({
    where: { accountId },
    update: {
      conversationStarters: JSON.stringify(conversationStarters),
      optOutEnabled,
      optOutKeywords,
      optOutMessage,
    },
    create: {
      accountId,
      conversationStarters: JSON.stringify(conversationStarters),
      optOutEnabled,
      optOutKeywords,
      optOutMessage,
    },
  });

  return NextResponse.json({
    settings: {
      accountId: saved.accountId,
      conversationStarters,
      optOutEnabled: saved.optOutEnabled,
      optOutKeywords: saved.optOutKeywords,
      optOutMessage: saved.optOutMessage,
    },
  });
}
