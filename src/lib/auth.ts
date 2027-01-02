import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { prisma } from "./prisma";
import { DEMO_USER, DEMO_USER_ID, isDemoModeEnabled } from "./demoStore";

export const SESSION_COOKIE_NAME =
  process.env.COOKIE_SESSION_NAME?.trim() || "c_8f4a2b9e";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const SCRYPT_VERSION = "v2";
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_SALT_BYTES = 32;
const SCRYPT_KEYLEN = 64;
const SCRYPT_MAXMEM = 64 * 1024 * 1024;
const MAX_VERIFY_MEMORY = 128 * 1024 * 1024;

function isHexString(value: string): boolean {
  return value.length > 0 && value.length % 2 === 0 && /^[0-9a-fA-F]+$/.test(value);
}

function applyPasswordPepper(password: string): string | Buffer {
  const pepper = process.env.PASSWORD_PEPPER;
  if (!pepper) return password;
  return crypto.createHmac("sha256", pepper).update(password, "utf8").digest();
}

function scryptAsync(
  password: crypto.BinaryLike,
  salt: crypto.BinaryLike,
  keylen: number,
  options?: crypto.ScryptOptions
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    if (options) {
      crypto.scrypt(password, salt, keylen, options, (err, derivedKey) => {
        if (err) reject(err);
        else resolve(derivedKey);
      });
      return;
    }
    crypto.scrypt(password, salt, keylen, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

interface ParsedV2Hash {
  N: number;
  r: number;
  p: number;
  salt: Buffer;
  expected: Buffer;
  maxmem: number;
}

function parseV2Hash(stored: string): ParsedV2Hash | null {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== SCRYPT_VERSION) return null;
  const [, nStr, rStr, pStr, saltHex, hashHex] = parts;
  if (!nStr || !rStr || !pStr || !isHexString(saltHex) || !isHexString(hashHex)) {
    return null;
  }

  const N = Number(nStr);
  const r = Number(rStr);
  const p = Number(pStr);
  // Reject non-power-of-two or excessive cost params before allocating scrypt memory.
  if (
    !Number.isInteger(N) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    N < 1024 ||
    N > 131072 ||
    (N & (N - 1)) !== 0 ||
    r < 1 ||
    r > 32 ||
    p < 1 ||
    p > 16
  ) {
    return null;
  }

  const requiredMem = 128 * N * r;
  if (requiredMem > MAX_VERIFY_MEMORY) return null;

  return {
    N,
    r,
    p,
    salt: Buffer.from(saltHex, "hex"),
    expected: Buffer.from(hashHex, "hex"),
    maxmem: Math.max(SCRYPT_MAXMEM, requiredMem * 2),
  };
}

function parseLegacyHash(stored: string): { salt: string; expected: Buffer } | null {
  const parts = stored.split(":");
  if (parts.length !== 2) return null;
  const [salt, hashHex] = parts;
  if (!salt || !isHexString(hashHex)) return null;
  return { salt, expected: Buffer.from(hashHex, "hex") };
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  exp: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

function getSessionSecret(): string {
  const rawSig = process.env.SIG_K1;
  const rawLegacy = process.env.SESSION_SECRET;
  const secret = (rawSig || rawLegacy)?.trim().replace(/^["']|["']$/g, "");
  if (process.env.NODE_ENV === "production" && !secret) {
    throw new Error("SIG_K1 must be set in production");
  }
  return secret || "dev-session-secret";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(SCRYPT_SALT_BYTES);
  const hash = crypto.scryptSync(
    applyPasswordPepper(password),
    salt,
    SCRYPT_KEYLEN,
    { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: SCRYPT_MAXMEM }
  );
  return `${SCRYPT_VERSION}$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function hashPasswordAsync(password: string): Promise<string> {
  const salt = crypto.randomBytes(SCRYPT_SALT_BYTES);
  const hash = await scryptAsync(
    applyPasswordPepper(password),
    salt,
    SCRYPT_KEYLEN,
    { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: SCRYPT_MAXMEM }
  );
  return `${SCRYPT_VERSION}$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (stored.startsWith(`${SCRYPT_VERSION}$`)) {
    const parsed = parseV2Hash(stored);
    if (!parsed) return false;
    const actual = crypto.scryptSync(
      applyPasswordPepper(password),
      parsed.salt,
      parsed.expected.length,
      { N: parsed.N, r: parsed.r, p: parsed.p, maxmem: parsed.maxmem }
    );
    if (parsed.expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(parsed.expected, actual);
  }

  const legacy = parseLegacyHash(stored);
  if (!legacy) return false;
  const actual = crypto.scryptSync(password, legacy.salt, SCRYPT_KEYLEN);
  if (legacy.expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(legacy.expected, actual);
}

export async function verifyPasswordAsync(password: string, stored: string): Promise<boolean> {
  if (stored.startsWith(`${SCRYPT_VERSION}$`)) {
    const parsed = parseV2Hash(stored);
    if (!parsed) return false;
    const actual = await scryptAsync(
      applyPasswordPepper(password),
      parsed.salt,
      parsed.expected.length,
      { N: parsed.N, r: parsed.r, p: parsed.p, maxmem: parsed.maxmem }
    );
    if (parsed.expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(parsed.expected, actual);
  }

  const legacy = parseLegacyHash(stored);
  if (!legacy) return false;
  const actual = await scryptAsync(password, legacy.salt, SCRYPT_KEYLEN);
  if (legacy.expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(legacy.expected, actual);
}

function sign(data: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
}

export function createSessionToken(payload: {
  userId: string;
  email: string;
  name: string;
}): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString(
    "base64url"
  );
  return `${encoded}.${sign(encoded)}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSig = sign(encoded);
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.userId || !parsed.exp || parsed.exp <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export const OAUTH_STATE_COOKIE_NAME =
  process.env.COOKIE_IG_STATE_NAME?.trim() || "c_1d7e5a03";
export const FB_OAUTH_STATE_COOKIE_NAME =
  process.env.COOKIE_FB_STATE_NAME?.trim() || "c_6b2c9f41";

export function createOAuthStateToken(userId: string): string {
  const payload = {
    userId,
    nonce: crypto.randomBytes(8).toString("hex"),
    exp: Date.now() + 10 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  return `${encoded}.${sign(encoded)}`;
}

export function verifyOAuthStateToken(token: string, expectedUserId: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return false;

  const expectedSig = sign(encoded);
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    );
    if (parsed.userId !== expectedUserId || parsed.exp <= Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function secureSessionCookieOptions(maxAge: number = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;

function signPasswordReset(encoded: string, passwordHash: string): string {
  // Binding the signature to passwordHash makes every link single-use automatically.
  return crypto
    .createHmac("sha256", `${getSessionSecret()}:pwreset:${passwordHash}`)
    .update(encoded)
    .digest("base64url");
}

export function createPasswordResetToken(user: {
  id: string;
  passwordHash: string | null;
}): string {
  const payload = {
    uid: user.id,
    exp: Date.now() + PASSWORD_RESET_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  return `${encoded}.${signPasswordReset(encoded, user.passwordHash || "")}`;
}

export function parsePasswordResetTokenUid(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded] = parts;
  if (!encoded) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as { uid?: unknown; exp?: unknown };
    if (
      typeof parsed.uid !== "string" ||
      !parsed.uid ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

export function verifyPasswordResetToken(
  token: string,
  user: { id: string; passwordHash: string | null }
): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return false;

  const expectedSig = signPasswordReset(encoded, user.passwordHash || "");
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  const uid = parsePasswordResetTokenUid(token);
  return uid === user.id;
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, secureSessionCookieOptions());
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", secureSessionCookieOptions(0));
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  // 1. Check Better Auth session first.
  try {
    const { auth: betterAuth } = await import("./betterAuth");
    const session = await betterAuth.api.getSession({
      headers: await headers(),
    });
    if (session?.user?.id) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { id: true, name: true, email: true, role: true },
      });
      if (user) return user;
    }
  } catch {
    // Fallback to legacy session cookie below.
  }

  // 2. Legacy HMAC session cookie fallback (demo workspace / pre-migration sessions).
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  if (isDemoModeEnabled() && payload.userId === DEMO_USER_ID) {
    return DEMO_USER;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, name: true, email: true, role: true },
    });
    return user;
  } catch {
    return null;
  }
}
