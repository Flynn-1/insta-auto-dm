/**
 * Lightweight in-memory stale-while-revalidate JSON cache for dashboard tabs
 * so switching routes renders cached state in 0ms while refreshing silently.
 */
interface CacheEntry {
  data: unknown;
  ts: number;
}

const store = new Map<string, CacheEntry>();

export function peekCachedJson<T>(url: string): T | null {
  const hit = store.get(url);
  return hit ? (hit.data as T) : null;
}

export async function fetchCachedJson<T>(
  url: string,
  ttlMs = 15_000
): Promise<T | null> {
  const now = Date.now();
  const hit = store.get(url);
  if (hit && now - hit.ts < ttlMs) {
    return hit.data as T;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return hit ? (hit.data as T) : null;
    const data = (await res.json()) as T;
    store.set(url, { data, ts: Date.now() });
    return data;
  } catch {
    return hit ? (hit.data as T) : null;
  }
}

export function invalidateCachedJson(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}
