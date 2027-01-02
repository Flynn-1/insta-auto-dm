import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  clearSessionCookie,
  getCurrentUser,
  verifyPasswordAsync,
} from "@/lib/auth";
import { verifyPassword as verifyBetterAuthPassword } from "better-auth/crypto";
import { isDemoUser } from "@/lib/demoStore";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your current password to confirm.").max(128),
});

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (isDemoUser(user)) {
    return NextResponse.json(
      { error: "The shared Demo workspace account cannot be deleted." },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const userRl = checkRateLimit(`del-acc:user:${user.id}`, 5, 15 * 60_000);
  if (!userRl.allowed) return rateLimitResponse(userRl.retryAfterSec);
  const ipRl = checkRateLimit(`del-acc:ip:${ip}`, 10, 15 * 60_000);
  if (!ipRl.allowed) return rateLimitResponse(ipRl.retryAfterSec);

  const body = await request.json().catch(() => ({}));
  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter your current password to confirm account deletion." },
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

    let valid = false;
    if (dbUser.passwordHash) {
      valid = await verifyPasswordAsync(parsed.data.password, dbUser.passwordHash);
    } else {
      const credAccount = await prisma.account.findFirst({
        where: { userId: dbUser.id, providerId: "credential" },
        select: { password: true },
      });
      if (credAccount?.password) {
        valid = await verifyBetterAuthPassword({
          hash: credAccount.password,
          password: parsed.data.password,
        });
      }
    }
    if (!valid) {
      return NextResponse.json(
        { error: "Incorrect password. Account was not deleted." },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.instagramAccount.deleteMany({ where: { userId: dbUser.id } }),
      prisma.user.delete({ where: { id: dbUser.id } }),
    ]);

    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete account error:", err);
    return NextResponse.json(
      { error: "Unable to delete account right now. Please try again." },
      { status: 500 }
    );
  }
}
