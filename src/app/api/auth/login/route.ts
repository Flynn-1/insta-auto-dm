import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAdminUser } from "@/lib/adminAuth";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  hashPassword,
  secureSessionCookieOptions,
  verifyPasswordAsync,
} from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rateLimit";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

const LOGIN_RATE_LIMIT = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const INVALID_CREDENTIALS_ERROR = "Invalid email or password";

// Precomputed v2 hash equalizes scrypt work when an email does not exist.
const DUMMY_PASSWORD_HASH = hashPassword("autodm-timing-equalizer-placeholder");

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      const limit = checkRateLimit(
        `login:invalid:${ip}`,
        LOGIN_RATE_LIMIT,
        LOGIN_WINDOW_MS
      );
      if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
      return NextResponse.json(
        { error: "Enter your email and password" },
        { status: 400 }
      );
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const limit = checkRateLimit(
        `login:invalid:${ip}`,
        LOGIN_RATE_LIMIT,
        LOGIN_WINDOW_MS
      );
      if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ||
        "Enter your email and password";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const limit = checkRateLimit(
      `login:${ip}:${email}`,
      LOGIN_RATE_LIMIT,
      LOGIN_WINDOW_MS
    );
    if (!limit.allowed) {
      return rateLimitResponse(limit.retryAfterSec);
    }

    const record = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        passwordHash: true,
      },
    });

    const passwordValid = await verifyPasswordAsync(
      password,
      record?.passwordHash ?? DUMMY_PASSWORD_HASH
    );

    if (!record || !passwordValid) {
      console.warn(
        `[login-diag] host=${request.headers.get("host") || ""} hasUser=${Boolean(record)} hashPrefix=${record?.passwordHash?.slice(0, 3) || "none"} pwLen=${password.length} pepperLen=${process.env.PASSWORD_PEPPER?.length ?? -1} sigLen=${process.env.SIG_K1?.length ?? -1} valid=${passwordValid}`
      );
      return NextResponse.json(
        { error: INVALID_CREDENTIALS_ERROR },
        { status: 401 }
      );
    }

    if (
      (process.env.APP_MODE || "").trim().toLowerCase() === "admin" &&
      !isAdminUser(record)
    ) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    const token = createSessionToken({
      userId: record.id,
      email: record.email,
      name: record.name,
    });

    const response = NextResponse.json({
      user: {
        id: record.id,
        name: record.name,
        email: record.email,
        role: record.role,
      },
    });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      secureSessionCookieOptions()
    );
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Unable to sign in right now. Check database settings." },
      { status: 500 }
    );
  }
}
