import { NextResponse } from "next/server";

interface RateLimitEntry {
  hits: number[];
  expiresAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

const MAX_ENTRIES = 10_000;
const CLEANUP_INTERVAL_MS = 60_000;

const globalStore = globalThis as typeof globalThis & {
  __autodmRateLimitStore?: Map<string, RateLimitEntry>;
  __autodmRateLimitLastCleanup?: number;
};

function getStore(): Map<string, RateLimitEntry> {
  if (!globalStore.__autodmRateLimitStore) {
    globalStore.__autodmRateLimitStore = new Map();
  }
  return globalStore.__autodmRateLimitStore;
}

function cleanupStore(store: Map<string, RateLimitEntry>, now: number): void {
  const lastCleanup = globalStore.__autodmRateLimitLastCleanup ?? 0;
  if (store.size < MAX_ENTRIES && now - lastCleanup < CLEANUP_INTERVAL_MS) {
    return;
  }
  globalStore.__autodmRateLimitLastCleanup = now;

  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) {
      store.delete(key);
    }
  }

  while (store.size >= MAX_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;
  const store = getStore();

  cleanupStore(store, now);

  const existing = store.get(key);
  const hits = existing ? existing.hits.filter((ts) => ts > cutoff) : [];

  if (existing) {
    store.delete(key);
  }

  if (hits.length >= limit) {
    const oldest = hits[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    store.set(key, { hits, expiresAt: oldest + windowMs });
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  hits.push(now);
  store.set(key, { hits, expiresAt: now + windowMs });

  return {
    allowed: true,
    remaining: Math.max(0, limit - hits.length),
    retryAfterSec: 0,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export function rateLimitResponse(retryAfterSec: number): NextResponse {
  const retryAfter = Math.max(1, Math.ceil(retryAfterSec));
  return NextResponse.json(
    { error: "Too many attempts. Please wait and try again." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfter) },
    }
  );
}
