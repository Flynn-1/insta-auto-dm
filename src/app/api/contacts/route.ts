import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { decryptToken } from "@/lib/crypto";
import { fetchInstagramUserProfile } from "@/lib/instagram";
import { isDemoUser } from "@/lib/demoStore";
import {
  demoQueryContacts,
  demoUpsertContact,
  serializeContactsCsv,
  toContactDto,
  upsertContact,
} from "@/lib/contacts";
import { requireOwnedAccount } from "@/lib/ownership";

export const dynamic = "force-dynamic";

const createContactSchema = z.object({
  accountId: z.string().min(1).max(128),
  igUserId: z.string().min(1).max(128),
  username: z.string().max(120).optional().nullable(),
  name: z.string().max(160).optional().nullable(),
  email: z.string().email().max(254).optional().or(z.literal("")).nullable(),
  phone: z.string().max(40).optional().nullable(),
  addTags: z.array(z.string().max(40)).max(50).optional(),
  tags: z.array(z.string().max(40)).max(50).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get("accountId")?.trim() || null;
  const search = searchParams.get("search")?.trim() || "";
  const tag = searchParams.get("tag")?.trim() || "";
  const format = searchParams.get("format")?.trim().toLowerCase() || "";

  let contacts;
  let availableTags: string[] = [];

  if (isDemoUser(user)) {
    const result = demoQueryContacts({ accountId, search, tag });
    contacts = result.contacts;
    availableTags = result.availableTags;
  } else {
    try {
      const records = await prisma.contact.findMany({
        where: {
          account: { userId: user.id },
          ...(accountId ? { accountId } : {}),
          ...(search
            ? {
                OR: [
                  { username: { contains: search } },
                  { name: { contains: search } },
                  { email: { contains: search } },
                  { phone: { contains: search } },
                  { igUserId: { contains: search } },
                ],
              }
            : {}),
        },
        include: {
          account: {
            select: {
              id: true,
              username: true,
              profilePictureUrl: true,
              accessTokenEnc: true,
              platform: true,
            },
          },
        },
        orderBy: { lastInteractionAt: "desc" },
        take: 1000,
      });

      const tokenByAccountId = new Map<string, string>();
      for (const r of records) {
        if (!tokenByAccountId.has(r.accountId) && r.account.platform !== "FACEBOOK") {
          try {
            tokenByAccountId.set(r.accountId, decryptToken(r.account.accessTokenEnc));
          } catch {
            tokenByAccountId.set(r.accountId, "");
          }
        }
      }

      const avatarMap = new Map<string, string | null>();
      await Promise.all(
        records.slice(0, 60).map(async (r) => {
          const ownMatch =
            r.username &&
            r.account.username &&
            r.username.replace(/^@/, "").toLowerCase() ===
              r.account.username.replace(/^@/, "").toLowerCase();
          if (ownMatch && r.account.profilePictureUrl) {
            avatarMap.set(r.id, r.account.profilePictureUrl);
            return;
          }
          const token = tokenByAccountId.get(r.accountId);
          if (!token) return;
          const profile = await fetchInstagramUserProfile(token, r.igUserId);
          avatarMap.set(r.id, profile.profilePic);
          if ((!r.username && profile.username) || (!r.name && profile.name)) {
            void prisma.contact
              .update({
                where: { id: r.id },
                data: {
                  ...(!r.username && profile.username
                    ? { username: profile.username }
                    : {}),
                  ...(!r.name && profile.name ? { name: profile.name } : {}),
                },
              })
              .catch(() => null);
          }
        })
      );

      const dtos = records.map((r) => ({
        ...toContactDto(r),
        avatarUrl: avatarMap.get(r.id) || null,
      }));
      const tagSet = new Set<string>();
      for (const c of dtos) {
        for (const t of c.tags) tagSet.add(t);
      }
      availableTags = Array.from(tagSet).sort((a, b) => a.localeCompare(b));

      const normalizedTag = tag.toLowerCase();
      contacts = normalizedTag
        ? dtos.filter((c) =>
            c.tags.some((t) => t.toLowerCase() === normalizedTag)
          )
        : dtos;
    } catch (err) {
      console.error("List contacts error:", err);
      return NextResponse.json(
        { error: "Failed to load contacts" },
        { status: 500 }
      );
    }
  }

  if (format === "csv") {
    const csv = serializeContactsCsv(contacts);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="contacts.csv"',
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json({ contacts, availableTags });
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

  try {
    const parsed = createContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const payload = {
      accountId: data.accountId,
      igUserId: data.igUserId.trim(),
      username: data.username,
      name: data.name,
      email: data.email === "" ? null : data.email,
      phone: data.phone,
      addTags: [...(data.addTags ?? []), ...(data.tags ?? [])],
      customFields: data.customFields,
    };

    if (isDemoUser(user)) {
      const contact = demoUpsertContact(payload);
      return NextResponse.json({ contact }, { status: 201 });
    }

    const account = await requireOwnedAccount(data.accountId, user.id);
    if (!account) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const contact = await upsertContact(payload);
    return NextResponse.json({ contact }, { status: 201 });
  } catch (err) {
    console.error("Create contact error:", err);
    return NextResponse.json(
      { error: "Failed to save contact" },
      { status: 500 }
    );
  }
}
