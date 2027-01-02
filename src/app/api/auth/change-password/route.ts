import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  hashPasswordAsync,
  verifyPasswordAsync,
} from "@/lib/auth";
import { isDemoUser } from "@/lib/demoStore";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(128),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(128),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (isDemoUser(user)) {
    return NextResponse.json(
      { error: "Demo workspace password cannot be changed." },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`change-pw:${user.id}:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    const msg =
      errors.currentPassword?.[0] ||
      errors.newPassword?.[0] ||
      "Invalid password details.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const { currentPassword, newPassword } = parsed.data;
  if (currentPassword === newPassword) {
    return NextResponse.json(
      { error: "New password must be different from your current password." },
      { status: 400 }
    );
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true },
    });
    if (!dbUser) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const valid = dbUser.passwordHash
      ? await verifyPasswordAsync(currentPassword, dbUser.passwordHash)
      : false;
    if (!valid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const nextHash = await hashPasswordAsync(newPassword);
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { passwordHash: nextHash },
    });

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully.",
    });
  } catch (err) {
    console.error("Change password error:", err);
    return NextResponse.json(
      { error: "Unable to update password right now. Please try again." },
      { status: 500 }
    );
  }
}
