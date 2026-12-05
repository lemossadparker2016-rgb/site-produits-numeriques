import { createHash, randomBytes } from "node:crypto";
import { openProjectStore, type ProjectBlobStore } from "@/lib/storage/blobs";

export const INACTIVITY_TIMEOUT_MS = 2 * 60 * 60 * 1000;
export const ABSOLUTE_TIMEOUT_MS = 12 * 60 * 60 * 1000;
export const ACTIVITY_WRITE_THROTTLE_MS = 5 * 60 * 1000;

export interface AdminSessionRecord {
  sessionIdHash: string;
  email: string;
  createdAt: string;
  lastActivityAt: string;
  absoluteExpiresAt: string;
  csrfToken: string;
  userAgentHash: string;
}

export function getSessionCookieName(requestUrl: URL): string {
  const isHttps = requestUrl.protocol === "https:";
  return isHttps ? "__Host-spn_session" : "spn_session";
}

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function hashUserAgent(userAgent: string | null): string {
  return createHash("sha256")
    .update((userAgent ?? "unknown").slice(0, 256))
    .digest("hex");
}

function sessionKey(sessionIdHash: string): string {
  return `sessions/${sessionIdHash}.json`;
}

export function isSessionExpired(
  session: AdminSessionRecord,
  now = new Date(),
): boolean {
  const nowMs = now.getTime();
  const absMs = Date.parse(session.absoluteExpiresAt);
  const lastMs = Date.parse(session.lastActivityAt);
  if (Number.isNaN(absMs) || Number.isNaN(lastMs)) return true;
  if (nowMs >= absMs) return true;
  if (nowMs - lastMs >= INACTIVITY_TIMEOUT_MS) return true;
  return false;
}

export function parseSessionCookieFromRequest(
  request: Request,
  requestUrl: URL,
): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;
  const expectedName = getSessionCookieName(requestUrl);
  const cookies = cookieHeader.split(";");
  for (const part of cookies) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const name = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (name === expectedName && /^[a-f0-9]{64}$/.test(val)) {
      return val;
    }
  }
  return null;
}

export function buildSessionSetCookieHeader(
  requestUrl: URL,
  token: string,
): string {
  const name = getSessionCookieName(requestUrl);
  const isHttps = requestUrl.protocol === "https:";
  const parts = [
    `${name}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.floor(ABSOLUTE_TIMEOUT_MS / 1000)}`,
  ];
  if (isHttps) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function buildClearSessionCookieHeader(requestUrl: URL): string {
  const name = getSessionCookieName(requestUrl);
  const isHttps = requestUrl.protocol === "https:";
  const parts = [`${name}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (isHttps) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

async function lazyCleanupExpiredSessions(
  store: ProjectBlobStore,
  now: Date,
): Promise<void> {
  try {
    const listed = await store.list({ prefix: "sessions/" });
    const sample = listed.blobs.slice(0, 15);
    for (const item of sample) {
      const raw = await store.get(item.key, {
        type: "json",
        consistency: "strong",
      });
      if (!raw) continue;
      const rec = raw as AdminSessionRecord;
      if (isSessionExpired(rec, now)) {
        await store.delete(item.key);
      }
    }
  } catch {
    // Best-effort lazy cleanup
  }
}

export async function createAdminSession(params: {
  email: string;
  userAgent: string | null;
  now?: Date;
  store?: ProjectBlobStore;
}): Promise<{ token: string; session: AdminSessionRecord }> {
  const now = params.now ?? new Date();
  const store =
    params.store ??
    openProjectStore("admin-sessions", { consistency: "strong" });

  const token = randomBytes(32).toString("hex");
  const sessionIdHash = hashSessionToken(token);
  const csrfToken = randomBytes(32).toString("hex");
  const session: AdminSessionRecord = {
    sessionIdHash,
    email: params.email,
    createdAt: now.toISOString(),
    lastActivityAt: now.toISOString(),
    absoluteExpiresAt: new Date(
      now.getTime() + ABSOLUTE_TIMEOUT_MS,
    ).toISOString(),
    csrfToken,
    userAgentHash: hashUserAgent(params.userAgent),
  };

  await store.setJSON(sessionKey(sessionIdHash), session, { onlyIfNew: true });
  await lazyCleanupExpiredSessions(store, now);
  return { token, session };
}

export async function readAndValidateAdminSession(params: {
  token: string;
  userAgent: string | null;
  now?: Date;
  store?: ProjectBlobStore;
}): Promise<AdminSessionRecord | null> {
  const now = params.now ?? new Date();
  const store =
    params.store ??
    openProjectStore("admin-sessions", { consistency: "strong" });

  const sessionIdHash = hashSessionToken(params.token);
  const key = sessionKey(sessionIdHash);
  const raw = await store.get(key, { type: "json", consistency: "strong" });
  if (!raw) return null;

  const session = raw as AdminSessionRecord;
  if (isSessionExpired(session, now)) {
    await store.delete(key);
    return null;
  }

  const currentUaHash = hashUserAgent(params.userAgent);
  if (session.userAgentHash !== currentUaHash) {
    return null;
  }

  const lastActivityMs = Date.parse(session.lastActivityAt);
  if (now.getTime() - lastActivityMs >= ACTIVITY_WRITE_THROTTLE_MS) {
    const refreshed: AdminSessionRecord = {
      ...session,
      lastActivityAt: now.toISOString(),
    };
    await store.setJSON(key, refreshed);
    return refreshed;
  }

  return session;
}

export async function revokeAdminSession(
  token: string,
  store?: ProjectBlobStore,
): Promise<void> {
  const targetStore =
    store ?? openProjectStore("admin-sessions", { consistency: "strong" });
  const sessionIdHash = hashSessionToken(token);
  await targetStore.delete(sessionKey(sessionIdHash));
}
