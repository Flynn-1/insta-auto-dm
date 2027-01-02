import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";
import { parseCustomFieldsJson } from "@/lib/contacts";
import {
  listDemoInboxThreads,
  listRealInboxThreads,
  sendManualInboxReply,
  updateInboxThreadState,
} from "@/lib/inbox";

export const dynamic = "force-dynamic";

const sendReplySchema = z.object({
  contactId: z.string().min(1).max(128),
  text: z.string().min(1).max(1000),
  pauseBotMinutes: z.number().int().min(0).max(1440).optional(),
});

const patchThreadSchema = z.object({
  contactId: z.string().min(1).max(128),
  unread: z.boolean().optional(),
  resolved: z.boolean().optional(),
  pauseBotMinutes: z.number().int().min(0).max(1440).nullable().optional(),
  note: z.string().max(1000).optional(),
  tags: z.array(z.string().max(40)).max(50).optional(),
});

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get("accountId")?.trim() || null;

  if (isDemoUser(user)) {
    return NextResponse.json({ threads: listDemoInboxThreads(accountId) });
  }

  try {
    const threads = await listRealInboxThreads(accountId, user.id);
    return NextResponse.json({ threads });
  } catch (err) {
    console.error("Inbox GET error:", err);
    return NextResponse.json(
      { error: "Failed to load inbox conversations." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

  const parsed = sendReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid message (up to 1,000 characters)." },
      { status: 400 }
    );
  }

  try {
    const result = await sendManualInboxReply({
      isDemo: isDemoUser(user),
      contactId: parsed.data.contactId,
      text: parsed.data.text,
      pauseBotMinutes: parsed.data.pauseBotMinutes ?? 30,
      userId: user.id,
    });
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Could not send message." },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send Instagram DM.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function PATCH(request: NextRequest) {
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

  const parsed = patchThreadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  await updateInboxThreadState({
    isDemo: isDemoUser(user),
    ...parsed.data,
    userId: user.id,
  });

  return NextResponse.json({ ok: true });
}

const deleteThreadSchema = z.object({
  contactId: z.string().min(1).max(128),
  messageId: z.string().min(1).max(256).optional(),
});

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (isDemoUser(user)) {
    return NextResponse.json(
      { error: "Demo workspace chats cannot be deleted." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = deleteThreadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid contactId" }, { status: 400 });
  }

  try {
    const contact = await prisma.contact.findFirst({
      where: {
        id: parsed.data.contactId,
        account: { userId: user.id },
      },
      select: {
        id: true,
        accountId: true,
        igUserId: true,
        customFieldsJson: true,
      },
    });
    if (!contact) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    if (parsed.data.messageId) {
      const nextFields = parseCustomFieldsJson(contact.customFieldsJson);
      const existingDeleted = Array.isArray(nextFields._deletedMessageIds)
        ? (nextFields._deletedMessageIds as string[])
        : [];
      if (!existingDeleted.includes(parsed.data.messageId)) {
        nextFields._deletedMessageIds = [
          ...existingDeleted.slice(-499),
          parsed.data.messageId,
        ];
      }
      await prisma.contact.update({
        where: { id: contact.id },
        data: { customFieldsJson: JSON.stringify(nextFields) },
      });
      return NextResponse.json({ ok: true, deletedMessageId: parsed.data.messageId });
    }

    await prisma.$transaction([
      prisma.dmJob.deleteMany({
        where: {
          accountId: contact.accountId,
          recipientId: contact.igUserId,
        },
      }),
      prisma.contact.delete({
        where: { id: contact.id },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Inbox DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to delete chat." },
      { status: 500 }
    );
  }
}
