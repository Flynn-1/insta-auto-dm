import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

const patchUserSchema = z.object({
  userId: z.string().min(1).max(191),
  action: z.enum(["verify-email", "set-role"]),
  role: z.enum(["OWNER", "SUPER_ADMIN"]).optional(),
});

const deleteUserSchema = z.object({
  userId: z.string().min(1).max(191),
});

export async function PATCH(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { userId, action, role } = parsed.data;
  try {
    if (action === "verify-email") {
      await prisma.user.update({
        where: { id: userId },
        data: { emailVerified: true },
      });
      return NextResponse.json({ ok: true, message: "User email marked verified." });
    }

    if (action === "set-role" && role) {
      if (userId === admin.id && role !== "SUPER_ADMIN") {
        return NextResponse.json(
          { error: "You cannot remove your own admin role." },
          { status: 400 }
        );
      }
      await prisma.user.update({
        where: { id: userId },
        data: { role },
      });
      return NextResponse.json({ ok: true, message: `Updated role to ${role}.` });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    console.error("Admin update user error:", err);
    return NextResponse.json(
      { error: "Unable to update user." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = deleteUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  if (parsed.data.userId === admin.id) {
    return NextResponse.json(
      { error: "You cannot delete the admin account you are signed in with." },
      { status: 400 }
    );
  }

  try {
    await prisma.$transaction([
      prisma.instagramAccount.deleteMany({
        where: { userId: parsed.data.userId },
      }),
      prisma.user.delete({ where: { id: parsed.data.userId } }),
    ]);
    return NextResponse.json({ ok: true, message: "User deleted." });
  } catch (err) {
    console.error("Admin delete user error:", err);
    return NextResponse.json(
      { error: "Unable to delete user." },
      { status: 500 }
    );
  }
}
