import { createHash, randomBytes } from "node:crypto";
import { unzipSync, zipSync } from "fflate";
import { purgeProjectCache } from "@/lib/cache/cdn";
import { inspectImageBinary } from "@/lib/media/inspector";
import {
  BackupManifestSchema,
  MediaAssetSchema,
  StoreSnapshotDataSchema,
} from "@/lib/validation/schemas";
import type {
  BackupManifest,
  MediaAsset,
  RestoreCommitReceipt,
  RestoreJobState,
  RootStateManifest,
  StoreSnapshotData,
} from "@/lib/types/storage";
import {
  DEFAULT_BLOBS_REGION,
  openProjectStore,
  type ProjectBlobStore,
} from "./blobs";
import {
  collectReferencedMediaBlobKeys,
  computeJsonSha256,
  ensureInitialized,
  generateVersionId,
  getCurrentEnvPrefix,
  MAX_RETAINED_SNAPSHOTS,
  preserveActiveReceipts,
  RepositoryConflictError,
  ROOT_MANIFEST_KEY,
} from "./repository";

export const MAX_BACKUP_PARTS = 40;
export const MAX_PART_BYTES = 3 * 1024 * 1024;
export const MAX_RESTORE_FILES = 500;
export const MAX_RESTORE_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;
export const MAX_COMPRESSION_RATIO = 100;
export const MAX_PRE_RESTORE_BACKUPS = 5;
export const CDN_SUCCESS_CLEANUP_DELAY_MS = 5 * 60 * 1000;
export const CDN_FAILURE_RETENTION_WINDOW_MS = 75 * 60 * 1000;
export const RECEIPT_RETAIN_DURATION_MS = 24 * 60 * 60 * 1000;

export class RestoreValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RestoreValidationError";
  }
}

export function jobBlobKey(jobId: string): string {
  return `tmp/restore/${jobId}/job.json`;
}

export function jobPartKey(jobId: string, partIndex: number): string {
  return `tmp/restore/${jobId}/part-${partIndex}`;
}

export function isUnsafeArchiveEntryPath(entryPath: string): boolean {
  if (!entryPath || entryPath.includes("\0")) return true;
  if (entryPath.startsWith("/") || entryPath.startsWith("\\")) return true;
  if (entryPath.includes("\\")) return true;
  if (/^[a-zA-Z]:/.test(entryPath)) return true;
  const segments = entryPath.split("/");
  return segments.some((seg) => seg === ".." || seg === ".");
}

function sha256Hex(data: Uint8Array | string): string {
  return createHash("sha256").update(data).digest("hex");
}

export async function buildBackupArchive(options?: {
  contentStore?: ProjectBlobStore;
  mediaStore?: ProjectBlobStore;
}): Promise<{
  archiveBytes: Uint8Array;
  archiveSha256: string;
  manifest: BackupManifest;
}> {
  const contentStore =
    options?.contentStore ??
    openProjectStore("shop-content", { consistency: "strong" });
  const mediaStore =
    options?.mediaStore ??
    openProjectStore("shop-media", { consistency: "strong" });

  const { manifest: rootManifest } = await ensureInitialized(contentStore);
  const rawDraft = await contentStore.get(
    `drafts/${rootManifest.activeDraftVersionId}.json`,
    { type: "json", consistency: "strong" },
  );
  const draft = StoreSnapshotDataSchema.parse(rawDraft);

  const snapshots: Record<string, StoreSnapshotData> = {};
  for (const snapId of rootManifest.retainedSnapshotIds) {
    const rawSnap = await contentStore.get(`snapshots/${snapId}.json`, {
      type: "json",
      consistency: "strong",
    });
    if (rawSnap) {
      snapshots[snapId] = StoreSnapshotDataSchema.parse(rawSnap);
    }
  }

  const assetByBlobKey = new Map<string, MediaAsset>();
  for (const asset of draft.mediaRegistry) {
    assetByBlobKey.set(asset.blobKey, asset);
  }
  for (const snap of Object.values(snapshots)) {
    for (const asset of snap.mediaRegistry) {
      assetByBlobKey.set(asset.blobKey, asset);
    }
  }

  const filesForZip: Record<string, Uint8Array> = {};
  const entries: BackupManifest["entries"] = [];

  const rootBytes = Buffer.from(JSON.stringify(rootManifest, null, 2), "utf8");
  filesForZip["root-manifest.json"] = rootBytes;
  entries.push({
    path: "root-manifest.json",
    sha256: sha256Hex(rootBytes),
    sizeBytes: rootBytes.byteLength,
  });

  const draftBytes = Buffer.from(JSON.stringify(draft, null, 2), "utf8");
  filesForZip["draft.json"] = draftBytes;
  entries.push({
    path: "draft.json",
    sha256: sha256Hex(draftBytes),
    sizeBytes: draftBytes.byteLength,
  });

  for (const [snapId, snapData] of Object.entries(snapshots)) {
    const path = `snapshots/${snapId}.json`;
    const bytes = Buffer.from(JSON.stringify(snapData, null, 2), "utf8");
    filesForZip[path] = bytes;
    entries.push({
      path,
      sha256: sha256Hex(bytes),
      sizeBytes: bytes.byteLength,
    });
  }

  const mediaAssets: MediaAsset[] = [];
  for (const asset of assetByBlobKey.values()) {
    const rawBin = await mediaStore.get(asset.blobKey, {
      type: "arrayBuffer",
      consistency: "strong",
    });
    if (rawBin instanceof ArrayBuffer) {
      const bin = new Uint8Array(rawBin);
      const path = `media/${asset.blobKey}`;
      filesForZip[path] = bin;
      mediaAssets.push(asset);
      entries.push({
        path,
        sha256: sha256Hex(bin),
        sizeBytes: bin.byteLength,
      });
    }
  }

  const backupManifest: BackupManifest = {
    schemaVersion: 1,
    format: "spn-backup-v1",
    exportedAt: new Date().toISOString(),
    sourceEnvironment: getCurrentEnvPrefix(),
    blobsRegion: process.env.BLOBS_REGION ?? DEFAULT_BLOBS_REGION,
    rootManifest,
    draft,
    snapshots,
    mediaAssets,
    entries,
  };

  filesForZip["manifest.json"] = Buffer.from(
    JSON.stringify(backupManifest, null, 2),
    "utf8",
  );

  const archiveBytes = zipSync(filesForZip, { level: 6 });
  return {
    archiveBytes,
    archiveSha256: sha256Hex(archiveBytes),
    manifest: backupManifest,
  };
}

async function createPreRestoreEmergencyBackup(
  contentStore: ProjectBlobStore,
): Promise<string> {
  const { manifest } = await ensureInitialized(contentStore);
  const rawDraft = await contentStore.get(
    `drafts/${manifest.activeDraftVersionId}.json`,
    { type: "json", consistency: "strong" },
  );
  const rawPublished = await contentStore.get(
    `snapshots/${manifest.publishedVersionId}.json`,
    { type: "json", consistency: "strong" },
  );

  const backupKey = `backups/pre-restore-${Date.now()}-${randomBytes(3).toString("hex")}.json`;
  await contentStore.setJSON(
    backupKey,
    {
      schemaVersion: 1,
      createdAt: new Date().toISOString(),
      rootManifest: manifest,
      draft: rawDraft,
      published: rawPublished,
    },
    { onlyIfNew: true },
  );

  // Enforce max 5 retained pre-restore backups
  const listed = await contentStore.list({ prefix: "backups/pre-restore-" });
  const sortedKeys = listed.blobs.map((b) => b.key).sort();
  while (sortedKeys.length > MAX_PRE_RESTORE_BACKUPS) {
    const oldest = sortedKeys.shift();
    if (oldest) {
      await contentStore.delete(oldest);
    }
  }

  return backupKey;
}

export async function initRestoreJob(params: {
  expectedParts: number;
  totalBytes: number;
  contentStore?: ProjectBlobStore;
}): Promise<RestoreJobState> {
  if (
    !Number.isInteger(params.expectedParts) ||
    params.expectedParts < 1 ||
    params.expectedParts > MAX_BACKUP_PARTS
  ) {
    throw new RestoreValidationError(
      `Nombre de parties invalide (1 à ${MAX_BACKUP_PARTS} autorisées).`,
    );
  }
  if (
    !Number.isInteger(params.totalBytes) ||
    params.totalBytes < 1 ||
    params.totalBytes > MAX_RESTORE_UNCOMPRESSED_BYTES
  ) {
    throw new RestoreValidationError(
      `Taille totale d'archive refusée (maximum ${MAX_RESTORE_UNCOMPRESSED_BYTES} octets).`,
    );
  }

  const contentStore =
    params.contentStore ??
    openProjectStore("shop-content", { consistency: "strong" });

  const { etag } = await ensureInitialized(contentStore);
  const preRestoreBackupKey =
    await createPreRestoreEmergencyBackup(contentStore);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
  const jobId = `job-${now.getTime()}-${randomBytes(4).toString("hex")}`;

  const job: RestoreJobState = {
    schemaVersion: 1,
    jobId,
    status: "initialized",
    sourceEnvironment: getCurrentEnvPrefix(),
    manifestSwitched: false,
    cdnPurgeStatus: "pending",
    tempCleanupStatus: "pending",
    legacyCleanupStatus: "deferred",
    legacyCleanupAuthorizationReason: "none",
    expectedRootEtag: etag,
    targetCdnTags: ["site-global", "theme", "products", "pages"],
    preRestoreBackupKey,
    expectedParts: params.expectedParts,
    totalBytes: params.totalBytes,
    receivedParts: [],
    processedEntriesCount: 0,
    totalEntries: 0,
    cursor: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt,
  };

  await contentStore.setJSON(jobBlobKey(jobId), job, { onlyIfNew: true });
  return job;
}

export async function uploadRestorePart(params: {
  jobId: string;
  partIndex: number;
  bytes: Uint8Array;
  expectedSha256: string;
  contentStore?: ProjectBlobStore;
}): Promise<RestoreJobState> {
  const contentStore =
    params.contentStore ??
    openProjectStore("shop-content", { consistency: "strong" });
  const rawJob = await contentStore.get(jobBlobKey(params.jobId), {
    type: "json",
    consistency: "strong",
  });
  if (!rawJob) {
    throw new RestoreValidationError("Tâche de restauration introuvable.");
  }
  const job = rawJob as RestoreJobState;

  if (
    !Number.isInteger(params.partIndex) ||
    params.partIndex < 0 ||
    params.partIndex >= job.expectedParts
  ) {
    throw new RestoreValidationError("Indice de partie invalide.");
  }
  if (
    params.bytes.byteLength === 0 ||
    params.bytes.byteLength > MAX_PART_BYTES
  ) {
    throw new RestoreValidationError(
      `Partie hors limite (1 octet à ${MAX_PART_BYTES} octets).`,
    );
  }

  const actualSha = sha256Hex(params.bytes);
  if (actualSha !== params.expectedSha256.toLowerCase()) {
    throw new RestoreValidationError(
      "Empreinte SHA-256 de la partie non conforme.",
    );
  }

  const already = job.receivedParts.find(
    (p) => p.partIndex === params.partIndex && p.sha256 === actualSha,
  );
  if (already) {
    return job;
  }

  const pKey = jobPartKey(params.jobId, params.partIndex);
  await contentStore.set(pKey, params.bytes);

  const nextParts = [
    ...job.receivedParts.filter((p) => p.partIndex !== params.partIndex),
    {
      partIndex: params.partIndex,
      sha256: actualSha,
      sizeBytes: params.bytes.byteLength,
      blobKey: pKey,
    },
  ].sort((a, b) => a.partIndex - b.partIndex);

  const nextJob: RestoreJobState = {
    ...job,
    status: "uploading",
    receivedParts: nextParts,
    updatedAt: new Date().toISOString(),
  };
  await contentStore.setJSON(jobBlobKey(params.jobId), nextJob);
  return nextJob;
}

export function unpackAndValidateRestoreArchive(zipBytes: Uint8Array): {
  manifest: BackupManifest;
  unzipped: Record<string, Uint8Array>;
} {
  let totalDecompressed = 0;
  let fileCount = 0;
  const unzipped = unzipSync(zipBytes, {
    filter(file) {
      fileCount += 1;
      if (fileCount > MAX_RESTORE_FILES) {
        throw new RestoreValidationError(
          `Nombre de fichiers excessif dans l'archive (> ${MAX_RESTORE_FILES}).`,
        );
      }
      if (isUnsafeArchiveEntryPath(file.name)) {
        throw new RestoreValidationError(
          `Chemin d'archive dangereux détecté (Zip Slip) : ${file.name}`,
        );
      }
      if (file.originalSize > MAX_RESTORE_UNCOMPRESSED_BYTES) {
        throw new RestoreValidationError(
          `Entrée trop volumineuse dans l'archive (Zip Bomb) : ${file.name}`,
        );
      }
      totalDecompressed += file.originalSize;
      if (totalDecompressed > MAX_RESTORE_UNCOMPRESSED_BYTES) {
        throw new RestoreValidationError(
          "Plafond global de décompression dépassé (Zip Bomb).",
        );
      }
      if (
        file.size > 0 &&
        file.originalSize / file.size > MAX_COMPRESSION_RATIO
      ) {
        throw new RestoreValidationError(
          `Ratio de compression suspect sur ${file.name} (> ${MAX_COMPRESSION_RATIO}:1).`,
        );
      }
      return true;
    },
  });

  let actualTotal = 0;
  for (const [entryPath, bytes] of Object.entries(unzipped)) {
    if (isUnsafeArchiveEntryPath(entryPath)) {
      throw new RestoreValidationError(
        `Chemin non sûr après extraction : ${entryPath}`,
      );
    }
    actualTotal += bytes.byteLength;
    if (actualTotal > MAX_RESTORE_UNCOMPRESSED_BYTES) {
      throw new RestoreValidationError(
        "Taille réelle décompressée supérieure au plafond de 50 Mo.",
      );
    }
  }

  const rawManifestBytes = unzipped["manifest.json"];
  if (!rawManifestBytes) {
    throw new RestoreValidationError(
      "Le fichier manifest.json est absent de l'archive.",
    );
  }
  const manifest = BackupManifestSchema.parse(
    JSON.parse(Buffer.from(rawManifestBytes).toString("utf8")),
  );

  for (const entry of manifest.entries) {
    const fileBytes = unzipped[entry.path];
    if (!fileBytes) {
      throw new RestoreValidationError(
        `Fichier manquant dans l'archive : ${entry.path}`,
      );
    }
    if (sha256Hex(fileBytes) !== entry.sha256) {
      throw new RestoreValidationError(
        `Empreinte SHA-256 invalide pour ${entry.path}.`,
      );
    }
  }

  return { manifest, unzipped };
}

export async function processRestoreStep(params: {
  jobId: string;
  batchSize?: number;
  contentStore?: ProjectBlobStore;
  mediaStore?: ProjectBlobStore;
}): Promise<RestoreJobState> {
  const contentStore =
    params.contentStore ??
    openProjectStore("shop-content", { consistency: "strong" });
  const mediaStore =
    params.mediaStore ??
    openProjectStore("shop-media", { consistency: "strong" });

  const rawJob = await contentStore.get(jobBlobKey(params.jobId), {
    type: "json",
    consistency: "strong",
  });
  if (!rawJob) {
    throw new RestoreValidationError("Tâche de restauration introuvable.");
  }
  const job = rawJob as RestoreJobState;
  if (job.status === "prepared" || job.manifestSwitched) {
    return job;
  }

  if (job.receivedParts.length !== job.expectedParts) {
    throw new RestoreValidationError(
      `Parties incomplètes (${job.receivedParts.length}/${job.expectedParts}).`,
    );
  }

  const buffers: Uint8Array[] = [];
  for (let i = 0; i < job.expectedParts; i += 1) {
    const partData = await contentStore.get(jobPartKey(params.jobId, i), {
      type: "arrayBuffer",
      consistency: "strong",
    });
    if (!(partData instanceof ArrayBuffer)) {
      throw new RestoreValidationError(`Partie ${i} introuvable dans Blobs.`);
    }
    buffers.push(new Uint8Array(partData));
  }

  const combined = Buffer.concat(buffers);
  const { manifest, unzipped } = unpackAndValidateRestoreArchive(combined);

  const batchSize = Math.max(1, Math.min(params.batchSize ?? 25, 100));
  const assets = manifest.mediaAssets;
  const totalEntries =
    assets.length + Object.keys(manifest.snapshots).length + 1;
  const sliceEnd = Math.min(assets.length, job.cursor + batchSize);

  for (let i = job.cursor; i < sliceEnd; i += 1) {
    const asset = MediaAssetSchema.parse(assets[i]);
    const zipEntryPath = `media/${asset.blobKey}`;
    const bytes = unzipped[zipEntryPath];
    if (!bytes) {
      throw new RestoreValidationError(
        `Image manquante dans l'archive : ${zipEntryPath}`,
      );
    }
    const inspected = inspectImageBinary(bytes, asset.id);
    if (
      inspected.sha256 !== asset.sha256 ||
      inspected.extension !== asset.extension ||
      inspected.mimeType !== asset.mimeType
    ) {
      throw new RestoreValidationError(
        `Métadonnées média incohérentes pour ${asset.id}.`,
      );
    }
    // Écriture strictement immuable sans jamais écraser un média actif
    await mediaStore.set(asset.blobKey, bytes, { onlyIfNew: true });
  }

  const allMediaDone = sliceEnd >= assets.length;
  let stagedDraftVersionId = job.stagedDraftVersionId;
  let stagedPublishedVersionId = job.stagedPublishedVersionId;
  let stagedRetainedSnapshotIds = job.stagedRetainedSnapshotIds;

  if (allMediaDone) {
    stagedDraftVersionId = generateVersionId("draft-restore");
    const draftData: StoreSnapshotData = StoreSnapshotDataSchema.parse({
      ...manifest.draft,
      versionId: stagedDraftVersionId,
      updatedAt: new Date().toISOString(),
    });
    await contentStore.setJSON(
      `drafts/${stagedDraftVersionId}.json`,
      draftData,
      { onlyIfNew: true },
    );

    const newRetainedIds: string[] = [];
    for (const [oldSnapId, snapData] of Object.entries(manifest.snapshots)) {
      const stagedSnapId = generateVersionId("snap-restore");
      const snapToSave: StoreSnapshotData = StoreSnapshotDataSchema.parse({
        ...snapData,
        versionId: stagedSnapId,
      });
      await contentStore.setJSON(`snapshots/${stagedSnapId}.json`, snapToSave, {
        onlyIfNew: true,
      });
      newRetainedIds.push(stagedSnapId);
      if (oldSnapId === manifest.rootManifest.publishedVersionId) {
        stagedPublishedVersionId = stagedSnapId;
      }
    }

    if (!stagedPublishedVersionId) {
      stagedPublishedVersionId = generateVersionId("snap-restore");
      const fallbackSnap: StoreSnapshotData = StoreSnapshotDataSchema.parse({
        ...manifest.draft,
        versionId: stagedPublishedVersionId,
      });
      await contentStore.setJSON(
        `snapshots/${stagedPublishedVersionId}.json`,
        fallbackSnap,
        { onlyIfNew: true },
      );
      newRetainedIds.unshift(stagedPublishedVersionId);
    }

    stagedRetainedSnapshotIds = newRetainedIds.slice(0, MAX_RETAINED_SNAPSHOTS);
  }

  const nextJob: RestoreJobState = {
    ...job,
    status: allMediaDone ? "prepared" : "staging",
    cursor: sliceEnd,
    processedEntriesCount: allMediaDone ? totalEntries : sliceEnd,
    totalEntries,
    stagedDraftVersionId,
    stagedPublishedVersionId,
    stagedRetainedSnapshotIds,
    updatedAt: new Date().toISOString(),
  };

  await contentStore.setJSON(jobBlobKey(params.jobId), nextJob);
  return nextJob;
}

export type CdnPurgeExecutor = (params: {
  envPrefix: "prod" | "preview" | "dev";
  tags: string[];
  deployAlias?: string;
}) => Promise<{ ok: true } | { ok: false; error: string }>;

export async function commitRestoreJob(params: {
  jobId: string;
  deployAlias?: string;
  now?: Date;
  contentStore?: ProjectBlobStore;
  mediaStore?: ProjectBlobStore;
  purgeExecutor?: CdnPurgeExecutor;
}): Promise<RestoreJobState> {
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();
  const contentStore =
    params.contentStore ??
    openProjectStore("shop-content", { consistency: "strong" });
  const mediaStore =
    params.mediaStore ??
    openProjectStore("shop-media", { consistency: "strong" });
  const purgeExec = params.purgeExecutor ?? purgeProjectCache;

  const rawJob = await contentStore.get(jobBlobKey(params.jobId), {
    type: "json",
    consistency: "strong",
  });
  if (!rawJob) {
    throw new RestoreValidationError("Tâche de restauration introuvable.");
  }
  let job = rawJob as RestoreJobState;

  const { manifest: currentRoot, etag: currentRootEtag } =
    await ensureInitialized(contentStore);

  // Étape A — Preuve durable atomique (RestoreCommitReceipt) dans state/root-manifest.json
  const existingReceipt = currentRoot.restoreCommitReceipts.find(
    (r) => r.jobId === job.jobId,
  );

  if (existingReceipt) {
    // Bascule déjà prouvée acquise : ne jamais retenter expectedRootEtag ni écraser les versions ultérieures
    job = {
      ...job,
      manifestSwitched: true,
      switchedAt: existingReceipt.switchedAt,
      status:
        job.status === "completed" ||
        job.status === "completed_with_cdn_purge_failure"
          ? job.status
          : "manifest_switched",
      updatedAt: nowIso,
    };
  } else {
    if (
      job.status !== "prepared" &&
      job.status !== "manifest_switched" &&
      job.status !== "awaiting_final_cleanup"
    ) {
      throw new RestoreValidationError(
        `La tâche ${job.jobId} n'est pas prête pour le commit (statut=${job.status}).`,
      );
    }
    if (!job.stagedDraftVersionId || !job.stagedPublishedVersionId) {
      throw new RestoreValidationError(
        "Versions préparées manquantes pour le commit de restauration.",
      );
    }
    if (job.expectedRootEtag && currentRootEtag !== job.expectedRootEtag) {
      throw new RepositoryConflictError(
        "L'état racine a été modifié avant la bascule de restauration (409 Conflict).",
      );
    }

    const rawStagedDraft = await contentStore.get(
      `drafts/${job.stagedDraftVersionId}.json`,
      { type: "json", consistency: "strong" },
    );
    const rawStagedPublished = await contentStore.get(
      `snapshots/${job.stagedPublishedVersionId}.json`,
      { type: "json", consistency: "strong" },
    );
    if (!rawStagedDraft || !rawStagedPublished) {
      throw new RestoreValidationError(
        "Les états préparés sont introuvables dans Blobs.",
      );
    }
    const stagedDraft = StoreSnapshotDataSchema.parse(rawStagedDraft);
    const stagedPublished = StoreSnapshotDataSchema.parse(rawStagedPublished);

    for (const asset of [
      ...stagedDraft.mediaRegistry,
      ...stagedPublished.mediaRegistry,
    ]) {
      const exists = await mediaStore.getWithMetadata(asset.blobKey, {
        type: "arrayBuffer",
        consistency: "strong",
      });
      if (!exists) {
        throw new RestoreValidationError(
          `Média préparé absent lors du commit : ${asset.blobKey}`,
        );
      }
    }

    const newReceipt: RestoreCommitReceipt = {
      jobId: job.jobId,
      stagedDraftVersionId: job.stagedDraftVersionId,
      stagedPublishedVersionId: job.stagedPublishedVersionId,
      stagedRetainedSnapshotIds: job.stagedRetainedSnapshotIds ?? [
        job.stagedPublishedVersionId,
      ],
      switchedAt: nowIso,
      retainUntil: new Date(
        now.getTime() + RECEIPT_RETAIN_DURATION_MS,
      ).toISOString(),
    };

    const nextManifest: RootStateManifest = {
      schemaVersion: 1,
      activeDraftVersionId: job.stagedDraftVersionId,
      publishedVersionId: job.stagedPublishedVersionId,
      retainedSnapshotIds: job.stagedRetainedSnapshotIds ?? [
        job.stagedPublishedVersionId,
      ],
      restoreCommitReceipts: [
        ...preserveActiveReceipts(currentRoot.restoreCommitReceipts, now),
        newReceipt,
      ],
      draftChecksumSha256: computeJsonSha256(stagedDraft),
      publishedChecksumSha256: computeJsonSha256(stagedPublished),
      updatedAt: nowIso,
    };

    const switchRes = await contentStore.setJSON(
      ROOT_MANIFEST_KEY,
      nextManifest,
      {
        onlyIfMatch: currentRootEtag,
      },
    );
    if (!switchRes.modified) {
      throw new RepositoryConflictError(
        "Conflit atomique lors de la bascule de restauration.",
      );
    }

    job = {
      ...job,
      manifestSwitched: true,
      switchedAt: nowIso,
      status: "manifest_switched",
      updatedAt: nowIso,
    };
    await contentStore.setJSON(jobBlobKey(job.jobId), job);
  }

  // Étape B — Purge CDN reprenable
  if (job.cdnPurgeStatus === "pending" || job.cdnPurgeStatus === "failed") {
    const envPrefix = getCurrentEnvPrefix();
    const purgeResult = await purgeExec({
      envPrefix,
      tags: job.targetCdnTags,
      deployAlias: params.deployAlias,
    });
    if (purgeResult.ok) {
      job = {
        ...job,
        cdnPurgeStatus: "succeeded",
        cdnPurgedAt: nowIso,
        cdnPurgeError: undefined,
        legacyCleanupEligibleAfter: new Date(
          now.getTime() + CDN_SUCCESS_CLEANUP_DELAY_MS,
        ).toISOString(),
      };
    } else {
      const switchedMs = Date.parse(job.switchedAt ?? nowIso);
      job = {
        ...job,
        cdnPurgeStatus: "failed",
        cdnPurgeError: purgeResult.error,
        legacyCleanupEligibleAfter: new Date(
          switchedMs + CDN_FAILURE_RETENTION_WINDOW_MS,
        ).toISOString(),
      };
    }
    await contentStore.setJSON(jobBlobKey(job.jobId), job);
  }

  // Étape C.1 — Nettoyage des morceaux temporaires (indépendant du CDN une fois manifestSwitched === true)
  if (job.manifestSwitched && job.tempCleanupStatus !== "succeeded") {
    try {
      for (const part of job.receivedParts) {
        await contentStore.delete(part.blobKey);
      }
      job = { ...job, tempCleanupStatus: "succeeded" };
    } catch (err) {
      job = {
        ...job,
        tempCleanupStatus: "failed",
        cleanupError:
          err instanceof Error ? err.message : "Échec suppression parties tmp.",
      };
    }
  }

  // Étape C.2 — Nettoyage strictement encadré des anciennes versions non référencées
  let authReason: RestoreJobState["legacyCleanupAuthorizationReason"] = "none";
  const eligibleAfterMs = job.legacyCleanupEligibleAfter
    ? Date.parse(job.legacyCleanupEligibleAfter)
    : Number.POSITIVE_INFINITY;

  if (job.cdnPurgeStatus === "not_required") {
    authReason = "cdn_purge_not_required";
  } else if (
    job.cdnPurgeStatus === "succeeded" &&
    now.getTime() >= eligibleAfterMs
  ) {
    authReason = "cdn_purge_succeeded";
  } else if (
    job.cdnPurgeStatus === "failed" &&
    now.getTime() >= eligibleAfterMs
  ) {
    authReason = "retention_window_expired";
  }

  if (authReason === "none") {
    job = {
      ...job,
      legacyCleanupStatus: "deferred",
      legacyCleanupAuthorizationReason: "none",
      status: "awaiting_final_cleanup",
      updatedAt: nowIso,
    };
    await contentStore.setJSON(jobBlobKey(job.jobId), job);
    return job;
  }

  // Réinspection obligatoire de l'état courant de state/root-manifest.json avant toute suppression
  const latestRootState = await ensureInitialized(contentStore);
  const latestManifest = latestRootState.manifest;
  const protectedContentKeys = new Set<string>([
    `drafts/${latestManifest.activeDraftVersionId}.json`,
    `snapshots/${latestManifest.publishedVersionId}.json`,
    ...latestManifest.retainedSnapshotIds.map((id) => `snapshots/${id}.json`),
  ]);

  const allDrafts = await contentStore.list({ prefix: "drafts/" });
  for (const item of allDrafts.blobs) {
    if (!protectedContentKeys.has(item.key)) {
      await contentStore.delete(item.key);
    }
  }

  const allSnaps = await contentStore.list({ prefix: "snapshots/" });
  for (const item of allSnaps.blobs) {
    if (!protectedContentKeys.has(item.key)) {
      await contentStore.delete(item.key);
    }
  }

  const referencedMediaKeys = await collectReferencedMediaBlobKeys(
    contentStore,
    latestManifest,
  );
  const allMedia = await mediaStore.list({ prefix: "images/" });
  for (const item of allMedia.blobs) {
    if (!referencedMediaKeys.has(item.key)) {
      await mediaStore.delete(item.key);
    }
  }

  const finalStatus: RestoreJobState["status"] =
    job.cdnPurgeStatus === "failed"
      ? "completed_with_cdn_purge_failure"
      : "completed";

  job = {
    ...job,
    legacyCleanupStatus: "succeeded",
    legacyCleanupAuthorizationReason: authReason,
    legacyCleanupAuthorizedAt: nowIso,
    status: finalStatus,
    updatedAt: nowIso,
  };
  await contentStore.setJSON(jobBlobKey(job.jobId), job);

  // Mise à jour finale du RestoreCommitReceipt dans state/root-manifest.json
  const refreshed = await ensureInitialized(contentStore);
  const updatedReceipts = refreshed.manifest.restoreCommitReceipts.map((r) =>
    r.jobId === job.jobId
      ? {
          ...r,
          finalStatus:
            finalStatus === "completed_with_cdn_purge_failure"
              ? ("completed_with_cdn_purge_failure" as const)
              : ("completed" as const),
          cdnPurgeStatusAtFinalization: job.cdnPurgeStatus,
          legacyCleanupAuthorizationReason: authReason,
          legacyCleanupAuthorizedAt: nowIso,
          finalizedAt: nowIso,
          retainUntil: new Date(
            now.getTime() + RECEIPT_RETAIN_DURATION_MS,
          ).toISOString(),
        }
      : r,
  );

  await contentStore.setJSON(
    ROOT_MANIFEST_KEY,
    {
      ...refreshed.manifest,
      restoreCommitReceipts: updatedReceipts,
      updatedAt: nowIso,
    },
    { onlyIfMatch: refreshed.etag },
  );

  return job;
}
