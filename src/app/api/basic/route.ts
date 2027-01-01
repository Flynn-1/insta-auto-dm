import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  demoGetBasicSettings,
  demoUpdateBasicSettings,
  isDemoUser,
} from "@/lib/demoStore";
import { requireOwnedAccount } from "@/lib/ownership";
import { parseBasicPayload, serializeBasicPayload } from "@/lib/basicPayload";
import { decryptToken } from "@/lib/crypto";
import {
  syncInstagramIceBreakers,
  syncInstagramPersistentMenu,
} from "@/lib/instagram";

export const dynamic = "force-dynamic";

const menuItemSchema = z.object({
  title: z.string().trim().min(1).max(30),
  type: z.enum(["web_url", "postback"]),
  url: z.string().max(500).optional(),
  payload: z.string().max(1000).optional(),
});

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
  persistentMenu: z.array(menuItemSchema).max(5).optional().default([]),
  syncToMeta: z.boolean().optional().default(false),
  optOutEnabled: z.boolean().default(true),
  optOutKeywords: z.string().max(400).default("stop, unsubscribe"),
  optOutMessage: z
    .string()
    .max(640)
    .default(
      "You've been unsubscribed from automated DMs. Send START anytime to opt back in."
    ),
  moderationEnabled: z.boolean().default(false),
  moderationBlockLinks: z.boolean().default(true),
  moderationKeywords: z
    .string()
    .max(600)
    .default("crypto, whatsapp me, telegram, free money, dm for promo"),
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

  const owned = await requireOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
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
        moderationEnabled: false,
        moderationBlockLinks: true,
        moderationKeywords:
          "crypto, whatsapp me, telegram, free money, dm for promo",
      },
    });
  }

  const { starters, persistentMenu } = parseBasicPayload(
    row.conversationStarters
  );

  return NextResponse.json({
    settings: {
      accountId: row.accountId,
      conversationStarters: starters,
      persistentMenu,
      optOutEnabled: row.optOutEnabled,
      optOutKeywords: row.optOutKeywords,
      optOutMessage: row.optOutMessage,
      moderationEnabled: row.moderationEnabled,
      moderationBlockLinks: row.moderationBlockLinks,
      moderationKeywords: row.moderationKeywords,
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

  const {
    accountId,
    conversationStarters,
    persistentMenu,
    syncToMeta,
    optOutEnabled,
    optOutKeywords,
    optOutMessage,
    moderationEnabled,
    moderationBlockLinks,
    moderationKeywords,
  } = parsed.data;

  if (isDemoUser(user)) {
    return NextResponse.json({
      settings: {
        ...demoUpdateBasicSettings(accountId, {
          conversationStarters,
          optOutEnabled,
          optOutKeywords,
          optOutMessage,
          moderationEnabled,
          moderationBlockLinks,
          moderationKeywords,
        }),
        persistentMenu,
      },
      metaSync: syncToMeta ? { ok: true, simulated: true } : undefined,
    });
  }

  const owned = await requireOwnedAccount(accountId, user.id);
  if (!owned) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const existingForMerge = await prisma.accountBasicSettings.findUnique({
    where: { accountId },
    select: { conversationStarters: true },
  });
  const mergedPayload = parseBasicPayload(existingForMerge?.conversationStarters);
  const serializedStarters = serializeBasicPayload({
    ...mergedPayload,
    starters: conversationStarters,
    persistentMenu,
  });

  const saved = await prisma.accountBasicSettings.upsert({
    where: { accountId },
    update: {
      conversationStarters: serializedStarters,
      optOutEnabled,
      optOutKeywords,
      optOutMessage,
      moderationEnabled,
      moderationBlockLinks,
      moderationKeywords,
    },
    create: {
      accountId,
      conversationStarters: serializedStarters,
      optOutEnabled,
      optOutKeywords,
      optOutMessage,
      moderationEnabled,
      moderationBlockLinks,
      moderationKeywords,
    },
  });

  let metaSync: { ok: boolean; error?: string } | undefined;
  if (syncToMeta) {
    try {
      const fullAccount = await prisma.instagramAccount.findUnique({
        where: { id: accountId },
        select: { platform: true, accessTokenEnc: true },
      });
      if (fullAccount && fullAccount.platform !== "FACEBOOK") {
        const accessToken = decryptToken(fullAccount.accessTokenEnc);
        const ibRes = await syncInstagramIceBreakers({
          accessToken,
          starters: conversationStarters.map((s) => ({
            question: s.title,
            payload: s.reply,
          })),
        });
        const pmRes =
          persistentMenu.length > 0
            ? await syncInstagramPersistentMenu({
                accessToken,
                items: persistentMenu,
              })
            : { ok: true };
        metaSync = {
          ok: ibRes.ok && pmRes.ok,
          error:
            [ibRes.error, pmRes.error].filter(Boolean).join(" | ") || undefined,
        };
      }
    } catch (err) {
      metaSync = {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  return NextResponse.json({
    settings: {
      accountId: saved.accountId,
      conversationStarters,
      persistentMenu,
      optOutEnabled: saved.optOutEnabled,
      optOutKeywords: saved.optOutKeywords,
      optOutMessage: saved.optOutMessage,
      moderationEnabled: saved.moderationEnabled,
      moderationBlockLinks: saved.moderationBlockLinks,
      moderationKeywords: saved.moderationKeywords,
    },
    metaSync,
  });
}
