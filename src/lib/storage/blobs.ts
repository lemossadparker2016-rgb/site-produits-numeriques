import { createHash } from "node:crypto";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { getStore } from "@netlify/blobs";

export const DEFAULT_BLOBS_REGION = "eu-central-1" as const;
export const ALLOWED_BLOBS_REGIONS = ["eu-central-1"] as const;

export type AllowedBlobsRegion = (typeof ALLOWED_BLOBS_REGIONS)[number];
export type BlobsEnvPrefix = "prod" | "preview" | "dev";

/**
 * Note V1 (architecture V1.9 §6.1 & §7.5) :
 * `admin-sessions` et `auth-ratelimit` sont des choix provisoires sur Blobs en V1
 * (mono-administrateur pour les sessions, suivi best-effort pour les compteurs).
 */
export type ProjectStoreKind =
  "shop-content" | "shop-media" | "admin-sessions" | "auth-ratelimit";

export class InvalidBlobsRegionError extends Error {
  constructor(region: string | undefined) {
    super(
      `Région Netlify Blobs invalide ou absente (${String(region)}). Région autorisée : ${ALLOWED_BLOBS_REGIONS.join(", ")}.`,
    );
    this.name = "InvalidBlobsRegionError";
  }
}

export class BlobsScopeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BlobsScopeError";
  }
}

export interface ProjectBlobSetOptions {
  metadata?: Record<string, unknown>;
  onlyIfMatch?: string;
  onlyIfNew?: boolean;
}

export interface ProjectBlobWriteResult {
  etag: string;
  modified: boolean;
}

export interface ProjectBlobStore {
  get(
    key: string,
    options?: {
      type?: "text" | "json" | "arrayBuffer";
      consistency?: "strong" | "eventual";
    },
  ): Promise<unknown>;
  getWithMetadata(
    key: string,
    options?: {
      type?: "text" | "json" | "arrayBuffer";
      consistency?: "strong" | "eventual";
    },
  ): Promise<{
    data: unknown;
    etag: string;
    metadata: Record<string, unknown>;
  } | null>;
  set(
    key: string,
    value: string | ArrayBuffer | Uint8Array | Blob,
    options?: ProjectBlobSetOptions,
  ): Promise<ProjectBlobWriteResult>;
  setJSON(
    key: string,
    value: unknown,
    options?: ProjectBlobSetOptions,
  ): Promise<ProjectBlobWriteResult>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string }): Promise<{
    blobs: Array<{ key: string; etag: string }>;
  }>;
}

export function assertValidBlobsRegion(
  region: string | undefined,
): AllowedBlobsRegion {
  if (region === "eu-central-1") {
    return region;
  }
  throw new InvalidBlobsRegionError(region);
}

/**
 * Résolution fail-closed du préfixe Blobs selon le contexte de build et la portée serveur.
 */
export function resolveBlobsEnvPrefix(
  buildDeployContext: string | undefined,
  blobsEnvScope: string | undefined,
): BlobsEnvPrefix {
  if (!buildDeployContext || !blobsEnvScope) {
    throw new BlobsScopeError(
      "BUILD_DEPLOY_CONTEXT et BLOBS_ENV_SCOPE sont obligatoires pour ouvrir un store Blobs.",
    );
  }

  if (blobsEnvScope === "production") {
    if (buildDeployContext !== "production") {
      throw new BlobsScopeError(
        `Refus d'accès aux stores production hors contexte production (contexte=${buildDeployContext}).`,
      );
    }
    return "prod";
  }

  if (blobsEnvScope === "preview") {
    if (
      buildDeployContext !== "deploy-preview" &&
      buildDeployContext !== "branch-deploy" &&
      buildDeployContext !== "production"
    ) {
      throw new BlobsScopeError(
        `Contexte incompatible avec BLOBS_ENV_SCOPE=preview (${buildDeployContext}).`,
      );
    }
    return "preview";
  }

  if (blobsEnvScope === "dev") {
    if (buildDeployContext !== "dev") {
      throw new BlobsScopeError(
        `BLOBS_ENV_SCOPE=dev est réservé au développement local (contexte=${buildDeployContext}).`,
      );
    }
    return "dev";
  }

  throw new BlobsScopeError(`BLOBS_ENV_SCOPE non reconnu : ${blobsEnvScope}.`);
}

export function getStoreName(
  prefix: BlobsEnvPrefix,
  kind: ProjectStoreKind,
): string {
  return `spn-${prefix}-${kind}`;
}

function hasNetlifyBlobsRuntime(): boolean {
  const g = globalThis as Record<string, unknown>;
  return Boolean(
    g.netlifyBlobsContext ||
    process.env.NETLIFY_BLOBS_CONTEXT ||
    process.env.NETLIFY_LOCAL,
  );
}

function sanitizeKeySegments(key: string): string {
  const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
  const segments = normalized.split("/").filter(Boolean);
  if (
    segments.length === 0 ||
    segments.some((seg) => seg === "." || seg === ".." || seg.includes("\0"))
  ) {
    throw new Error(`Clé Blobs invalide : ${key}`);
  }
  return segments.join("/");
}

class LocalDevFileStore implements ProjectBlobStore {
  private readonly rootDir: string;

  constructor(storeName: string) {
    const baseDir = process.env.SPN_LOCAL_BLOBS_DIR
      ? resolve(process.env.SPN_LOCAL_BLOBS_DIR)
      : resolve(".netlify", "local-blobs");
    this.rootDir = join(baseDir, storeName);
    mkdirSync(this.rootDir, { recursive: true });
  }

  private resolveDataPath(key: string): string {
    const safeKey = sanitizeKeySegments(key);
    return join(this.rootDir, `${safeKey}.blob`);
  }

  private resolveMetaPath(key: string): string {
    const safeKey = sanitizeKeySegments(key);
    return join(this.rootDir, `${safeKey}.meta.json`);
  }

  private readRawEntry(key: string): {
    bytes: Buffer;
    etag: string;
    metadata: Record<string, unknown>;
  } | null {
    const dataPath = this.resolveDataPath(key);
    const metaPath = this.resolveMetaPath(key);
    try {
      const bytes = readFileSync(dataPath);
      let metadata: Record<string, unknown> = {};
      let etag = createHash("sha256").update(bytes).digest("hex");
      try {
        const metaRaw = JSON.parse(readFileSync(metaPath, "utf8")) as {
          etag?: string;
          metadata?: Record<string, unknown>;
        };
        if (metaRaw.etag) etag = metaRaw.etag;
        if (metaRaw.metadata) metadata = metaRaw.metadata;
      } catch {
        // ignore missing meta file
      }
      return { bytes, etag, metadata };
    } catch {
      return null;
    }
  }

  private decodeValue(
    bytes: Buffer,
    type: "text" | "json" | "arrayBuffer" = "text",
  ): unknown {
    if (type === "arrayBuffer") {
      return bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      );
    }
    const text = bytes.toString("utf8");
    if (type === "json") {
      return JSON.parse(text);
    }
    return text;
  }

  async get(
    key: string,
    options?: {
      type?: "text" | "json" | "arrayBuffer";
      consistency?: "strong" | "eventual";
    },
  ): Promise<unknown> {
    const entry = this.readRawEntry(key);
    if (!entry) return null;
    return this.decodeValue(entry.bytes, options?.type ?? "text");
  }

  async getWithMetadata(
    key: string,
    options?: {
      type?: "text" | "json" | "arrayBuffer";
      consistency?: "strong" | "eventual";
    },
  ): Promise<{
    data: unknown;
    etag: string;
    metadata: Record<string, unknown>;
  } | null> {
    const entry = this.readRawEntry(key);
    if (!entry) return null;
    return {
      data: this.decodeValue(entry.bytes, options?.type ?? "text"),
      etag: entry.etag,
      metadata: entry.metadata,
    };
  }

  async set(
    key: string,
    value: string | ArrayBuffer | Uint8Array | Blob,
    options?: ProjectBlobSetOptions,
  ): Promise<ProjectBlobWriteResult> {
    const existing = this.readRawEntry(key);
    if (options?.onlyIfNew && existing) {
      return { etag: existing.etag, modified: false };
    }
    if (
      options?.onlyIfMatch !== undefined &&
      (!existing || existing.etag !== options.onlyIfMatch)
    ) {
      return { etag: existing?.etag ?? "", modified: false };
    }

    let bytes: Buffer;
    if (typeof value === "string") {
      bytes = Buffer.from(value, "utf8");
    } else if (value instanceof Uint8Array) {
      bytes = Buffer.from(value);
    } else if (value instanceof ArrayBuffer) {
      bytes = Buffer.from(value);
    } else {
      bytes = Buffer.from(await value.arrayBuffer());
    }

    const etag = createHash("sha256")
      .update(bytes)
      .update(String(Date.now()))
      .update(String(Math.random()))
      .digest("hex");
    const dataPath = this.resolveDataPath(key);
    const metaPath = this.resolveMetaPath(key);
    mkdirSync(dirname(dataPath), { recursive: true });
    writeFileSync(dataPath, bytes);
    writeFileSync(
      metaPath,
      JSON.stringify({
        etag,
        metadata: options?.metadata ?? {},
      }),
      "utf8",
    );

    return { etag, modified: true };
  }

  async setJSON(
    key: string,
    value: unknown,
    options?: ProjectBlobSetOptions,
  ): Promise<ProjectBlobWriteResult> {
    return this.set(key, JSON.stringify(value), options);
  }

  async delete(key: string): Promise<void> {
    rmSync(this.resolveDataPath(key), { force: true });
    rmSync(this.resolveMetaPath(key), { force: true });
  }

  async list(options?: { prefix?: string }): Promise<{
    blobs: Array<{ key: string; etag: string }>;
  }> {
    const blobs: Array<{ key: string; etag: string }> = [];
    const walk = (dir: string, relBase: string) => {
      let entries;
      try {
        entries = readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const full = join(dir, entry.name);
        const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          walk(full, rel);
        } else if (entry.isFile() && entry.name.endsWith(".blob")) {
          const key = rel.slice(0, -".blob".length);
          if (!options?.prefix || key.startsWith(options.prefix)) {
            const raw = this.readRawEntry(key);
            blobs.push({ key, etag: raw?.etag ?? "" });
          }
        }
      }
    };
    walk(this.rootDir, "");
    return { blobs };
  }
}

export function resolveRuntimeBuildDeployContext(explicit?: string): string {
  return (
    explicit ??
    (typeof __BUILD_DEPLOY_CONTEXT__ !== "undefined"
      ? __BUILD_DEPLOY_CONTEXT__
      : undefined) ??
    process.env.CONTEXT ??
    "dev"
  );
}

export function resolveRuntimeBlobsEnvScope(
  explicit?: string,
  buildDeployContext?: string,
): string | undefined {
  if (explicit) return explicit;
  if (process.env.BLOBS_ENV_SCOPE) return process.env.BLOBS_ENV_SCOPE;
  const ctx = buildDeployContext ?? resolveRuntimeBuildDeployContext();
  if (ctx === "dev") return "dev";
  return undefined;
}

export function openProjectStore(
  kind: ProjectStoreKind,
  options?: {
    buildDeployContext?: string;
    blobsEnvScope?: string;
    region?: string;
    consistency?: "strong" | "eventual";
  },
): ProjectBlobStore {
  const buildContext = resolveRuntimeBuildDeployContext(
    options?.buildDeployContext,
  );
  const envScope = resolveRuntimeBlobsEnvScope(
    options?.blobsEnvScope,
    buildContext,
  );
  const region = assertValidBlobsRegion(
    options?.region ?? process.env.BLOBS_REGION ?? DEFAULT_BLOBS_REGION,
  );
  const prefix = resolveBlobsEnvPrefix(buildContext, envScope);
  const name = getStoreName(prefix, kind);

  if (prefix === "dev" && !hasNetlifyBlobsRuntime()) {
    return new LocalDevFileStore(name);
  }

  return getStore({
    name,
    region,
    consistency: options?.consistency ?? "strong",
  }) as unknown as ProjectBlobStore;
}
