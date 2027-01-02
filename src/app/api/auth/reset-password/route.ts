import { NextRequest, NextResponse } from "next/server";
import { hashPassword as hashBetterAuthPassword } from "better-auth/crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  hashPasswordAsync,
  parsePasswordResetTokenUid,
  verifyPasswordResetToken,
} from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

const resetSchema = z.object({
  token: z.string().min(10).max(500),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

const INVALID_TOKEN_ERROR =
  "This reset link is invalid or has expired. Please request a new one.";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`reset:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: INVALID_TOKEN_ERROR }, { status: 400 });
  }

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    const firstError =
      parsed.error.flatten().fieldErrors.password?.[0] || INVALID_TOKEN_ERROR;
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const { token, password } = parsed.data;
  const uid = parsePasswordResetTokenUid(token);
  if (!uid) {
    return NextResponse.json({ error: INVALID_TOKEN_ERROR }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: uid },
      select: { id: true, passwordHash: true },
    });
    if (!user || !verifyPasswordResetToken(token, user)) {
      return NextResponse.json({ error: INVALID_TOKEN_ERROR }, { status: 400 });
    }

    const nextHash = await hashPasswordAsync(password);
    const betterAuthHash = await hashBetterAuthPassword(password);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: nextHash },
      }),
      prisma.account.updateMany({
        where: { userId: user.id, providerId: "credential" },
        data: { password: betterAuthHash },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: "Your password has been updated. You can now log in.",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "Unable to reset password right now. Please try again." },
      { status: 500 }
    );
  }
}
