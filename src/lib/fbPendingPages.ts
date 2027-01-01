import type { FbPageCandidate } from "./facebook";

export const FB_PENDING_COOKIE_NAME =
  process.env.COOKIE_FB_PENDING_NAME?.trim() || "c_3e8d4a72";

const PENDING_TTL_MS = 10 * 60 * 1000;

interface PendingFbPagesEntry {
  userId: string;
  pages: FbPageCandidate[];
  expiresAt: number;
}

const globalForFbPending = globalThis as unknown as {
  __autodmFbPendingPages?: Map<string, PendingFbPagesEntry>;
};

function getStore(): Map<string, PendingFbPagesEntry> {
  if (!globalForFbPending.__autodmFbPendingPages) {
    globalForFbPending.__autodmFbPendingPages = new Map();
  }
  return globalForFbPending.__autodmFbPendingPages;
}

function pruneExpired(store: Map<string, PendingFbPagesEntry>): void {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(key);
    }
  }
}

export function savePendingFbPages(
  key: string,
  userId: string,
  pages: FbPageCandidate[]
): void {
  const store = getStore();
  pruneExpired(store);
  store.set(key, {
    userId,
    pages,
    expiresAt: Date.now() + PENDING_TTL_MS,
  });
}

export function getPendingFbPages(
  key: string,
  userId: string
): FbPageCandidate[] | null {
  const store = getStore();
  pruneExpired(store);
  const entry = store.get(key);
  if (!entry || entry.userId !== userId) {
    return null;
  }
  return entry.pages;
}

export function deletePendingFbPages(key: string, userId: string): void {
  const store = getStore();
  const entry = store.get(key);
  if (entry && entry.userId === userId) {
    store.delete(key);
  }
}
