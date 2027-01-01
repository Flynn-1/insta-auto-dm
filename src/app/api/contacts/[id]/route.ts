import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";
import {
  demoDeleteContact,
  demoUpdateContact,
  normalizeTags,
  toContactDto,
} from "@/lib/contacts";

export const dynamic = "force-dynamic";

const updateContactSchema = z.object({
  name: z.string().max(160).optional().nullable(),
  username: z.string().max(120).optional().nullable(),
  email: z.string().email().max(254).optional().or(z.literal("")).nullable(),
  phone: z.string().max(40).optional().nullable(),
  tags: z.array(z.string().max(40)).max(50).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
});

function normalizeNullable(value: string | null | undefined) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const patch = {
    name: normalizeNullable(parsed.data.name),
    username: normalizeNullable(parsed.data.username),
    email: normalizeNullable(parsed.data.email)?.toLowerCase() ?? (parsed.data.email === "" || parsed.data.email === null ? null : undefined),
    phone: normalizeNullable(parsed.data.phone),
    tags: parsed.data.tags,
    customFields: parsed.data.customFields,
  };

  if (isDemoUser(user)) {
    const updated = demoUpdateContact(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }
    return NextResponse.json({ contact: updated });
  }

  try {
    const existing = await prisma.contact.findFirst({ where: { id, account: { userId: user.id } }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    const updated = await prisma.contact.update({
      where: { id },
      data: {
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.username !== undefined ? { username: patch.username } : {}),
        ...(patch.email !== undefined ? { email: patch.email } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        ...(patch.tags !== undefined
          ? { tagsJson: JSON.stringify(normalizeTags(patch.tags)) }
          : {}),
        ...(patch.customFields !== undefined
          ? { customFieldsJson: JSON.stringify(patch.customFields) }
          : {}),
      },
      include: {
        account: { select: { id: true, username: true } },
      },
    });

    return NextResponse.json({ contact: toContactDto(updated) });
  } catch (err) {
    console.error("Update contact error:", err);
    return NextResponse.json(
      { error: "Failed to update contact" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (isDemoUser(user)) {
    const removed = demoDeleteContact(id);
    if (!removed) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  }

  try {
    const existing = await prisma.contact.findFirst({
      where: { id, account: { userId: user.id } },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    await prisma.contact.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("Delete contact error:", err);
    return NextResponse.json(
      { error: "Failed to delete contact" },
      { status: 500 }
    );
  }
}
