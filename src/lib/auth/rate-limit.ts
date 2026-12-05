import { createHash } from "node:crypto";
import { openProjectStore, type ProjectBlobStore } from "@/lib/storage/blobs";

export const MAX_LOGIN_FAILURES = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_ETAG_RETRIES = 3;

interface RateLimitRecord {
  failures: number;
  windowStartAt: string;
  lockedUntil?: string;
}

function makeRateLimitKey(ip: string, email: string): string {
  const digest = createHash("sha256")
    .update(`${ip.trim()}|${email.trim().toLowerCase()}`)
    .digest("hex");
  return `login/${digest}.json`;
}

export function extractClientIp(request: Request): string {
  const nfIp = request.headers.get("x-nf-client-connection-ip");
  if (nfIp) return nfIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "127.0.0.1";
}

export async function checkLoginRateLimit(params: {
  ip: string;
  email: string;
  now?: Date;
  store?: ProjectBlobStore;
}): Promise<{ allowed: true } | { allowed: false; retryAfterSeconds: number }> {
  const now = params.now ?? new Date();
  const store =
    params.store ??
    openProjectStore("auth-ratelimit", { consistency: "strong" });
  const key = makeRateLimitKey(params.ip, params.email);
  const existing = await store.getWithMetadata(key, {
    type: "json",
    consistency: "strong",
  });
  if (!existing || !existing.data) {
    return { allowed: true };
  }

  const record = existing.data as RateLimitRecord;
  const windowStartMs = Date.parse(record.windowStartAt);
  if (
    Number.isNaN(windowStartMs) ||
    now.getTime() - windowStartMs >= LOGIN_WINDOW_MS
  ) {
    await store.delete(key);
    return { allowed: true };
  }

  if (record.failures >= MAX_LOGIN_FAILURES) {
    const unlockAt = windowStartMs + LOGIN_WINDOW_MS;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((unlockAt - now.getTime()) / 1000),
    );
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true };
}

export async function recordLoginFailure(params: {
  ip: string;
  email: string;
  now?: Date;
  store?: ProjectBlobStore;
}): Promise<{ failures: number; locked: boolean }> {
  const now = params.now ?? new Date();
  const store =
    params.store ??
    openProjectStore("auth-ratelimit", { consistency: "strong" });
  const key = makeRateLimitKey(params.ip, params.email);

  for (let attempt = 0; attempt < MAX_ETAG_RETRIES; attempt += 1) {
    const existing = await store.getWithMetadata(key, {
      type: "json",
      consistency: "strong",
    });

    if (!existing || !existing.data) {
      const fresh: RateLimitRecord = {
        failures: 1,
        windowStartAt: now.toISOString(),
      };
      const res = await store.setJSON(key, fresh, { onlyIfNew: true });
      if (res.modified) {
        return { failures: 1, locked: false };
      }
      continue;
    }

    const current = existing.data as RateLimitRecord;
    const windowStartMs = Date.parse(current.windowStartAt);
    const expired =
      Number.isNaN(windowStartMs) ||
      now.getTime() - windowStartMs >= LOGIN_WINDOW_MS;

    const next: RateLimitRecord = expired
      ? { failures: 1, windowStartAt: now.toISOString() }
      : {
          failures: current.failures + 1,
          windowStartAt: current.windowStartAt,
          ...(current.failures + 1 >= MAX_LOGIN_FAILURES
            ? {
                lockedUntil: new Date(
                  windowStartMs + LOGIN_WINDOW_MS,
                ).toISOString(),
              }
            : {}),
        };

    const res = await store.setJSON(key, next, {
      onlyIfMatch: existing.etag,
    });
    if (res.modified) {
      return {
        failures: next.failures,
        locked: next.failures >= MAX_LOGIN_FAILURES,
      };
    }
  }

  // Fallback best-effort après épuisement des tentatives optimistes
  return { failures: MAX_LOGIN_FAILURES, locked: true };
}

export async function resetLoginRateLimit(params: {
  ip: string;
  email: string;
  store?: ProjectBlobStore;
}): Promise<void> {
  const store =
    params.store ??
    openProjectStore("auth-ratelimit", { consistency: "strong" });
  await store.delete(makeRateLimitKey(params.ip, params.email));
}
