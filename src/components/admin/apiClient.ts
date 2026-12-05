import type { ChariowConfigStatus } from "@/lib/chariow/types";
import type { RootStateManifest, StoreSnapshotData } from "@/lib/types/storage";

export interface DraftResponsePayload {
  manifest: RootStateManifest;
  etag: string;
  draft: StoreSnapshotData;
  published: StoreSnapshotData;
  chariowStatus?: ChariowConfigStatus;
}

export class AdminApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: string[];

  constructor(
    status: number,
    code: string,
    message: string,
    details?: string[],
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function adminFetchJson<T>(
  path: string,
  options?: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    csrfToken?: string;
    body?: unknown;
  },
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options?.csrfToken) {
    headers["X-CSRF-Token"] = options.csrfToken;
  }

  let payload: BodyInit | undefined;
  if (options?.body instanceof FormData) {
    payload = options.body;
  } else if (options?.body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(options.body);
  }

  const response = await fetch(path, {
    method: options?.method ?? "GET",
    headers,
    body: payload,
    credentials: "same-origin",
  });

  if (response.status === 401) {
    window.location.assign("/admin/login");
    throw new AdminApiError(401, "unauthorized", "Session expirée.");
  }

  const data = (await response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;
  if (!response.ok) {
    throw new AdminApiError(
      response.status,
      String(data.error ?? "error"),
      String(data.message ?? `Erreur HTTP ${response.status}`),
      Array.isArray(data.details)
        ? data.details.map((item) => String(item))
        : undefined,
    );
  }
  return data as T;
}
