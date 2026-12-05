import { createHash, randomBytes } from "node:crypto";
import { purgeProjectCache } from "@/lib/cache/cdn";
import {
  getAllowedChariowDomains,
  getEnabledChariowCurrencies,
} from "@/lib/chariow/links";
import {
  MediaAssetSchema,
  RootStateManifestSchema,
  StoreSnapshotDataSchema,
  validateProductRuntime,
} from "@/lib/validation/schemas";
import type {
  MediaAsset,
  RestoreCommitReceipt,
  RootStateManifest,
  StoreSnapshotData,
} from "@/lib/types/storage";
import {
  openProjectStore,
  resolveBlobsEnvPrefix,
  resolveRuntimeBlobsEnvScope,
  resolveRuntimeBuildDeployContext,
  type BlobsEnvPrefix,
  type ProjectBlobStore,
} from "./blobs";
import { createDefaultSnapshotData } from "./defaults";

export const ROOT_MANIFEST_KEY = "state/root-manifest.json";
export const MAX_RETAINED_SNAPSHOTS = 10;

export class RepositoryConflictError extends Error {
  constructor(
    message = "Conflit de version détecté. Rechargez le brouillon avant de réessayer.",
  ) {
    super(message);
    this.name = "RepositoryConflictError";
  }
}

export class PublishValidationError extends Error {
  readonly details: string[];

  constructor(details: string[]) {
    super(details[0] ?? "Validation de publication échouée.");
    this.name = "PublishValidationError";
    this.details = details;
  }
}

export function computeJsonSha256(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

export function generateVersionId(prefix: string): string {
  return `${prefix}-${Date.now()}-${randomBytes(4).toString("hex")}`;
}

export function preserveActiveReceipts(
  receipts: readonly RestoreCommitReceipt[],
  now = new Date(),
): RestoreCommitReceipt[] {
  const nowMs = now.getTime();
  return receipts.filter((receipt) => {
    if (!receipt.finalizedAt) return true;
    const retainUntilMs = Date.parse(receipt.retainUntil);
    return Number.isNaN(retainUntilMs) || nowMs <= retainUntilMs;
  });
}

export function getCurrentEnvPrefix(): BlobsEnvPrefix {
  const buildContext = resolveRuntimeBuildDeployContext();
  const envScope = resolveRuntimeBlobsEnvScope(undefined, buildContext);
  return resolveBlobsEnvPrefix(buildContext, envScope);
}

export async function ensureInitialized(
  contentStore: ProjectBlobStore = openProjectStore("shop-content", {
    consistency: "strong",
  }),
): Promise<{ manifest: RootStateManifest; etag: string }> {
  const existing = await contentStore.getWithMetadata(ROOT_MANIFEST_KEY, {
    type: "json",
    consistency: "strong",
  });
  if (existing && existing.data) {
    return {
      manifest: RootStateManifestSchema.parse(existing.data),
      etag: existing.etag,
    };
  }

  const draftVersionId = "draft-init-0001";
  const publishedVersionId = "snap-init-0001";
  const initialDraft = createDefaultSnapshotData(draftVersionId);
  const initialPublished = createDefaultSnapshotData(publishedVersionId);

  await contentStore.setJSON(`drafts/${draftVersionId}.json`, initialDraft, {
    onlyIfNew: true,
  });
  await contentStore.setJSON(
    `snapshots/${publishedVersionId}.json`,
    initialPublished,
    { onlyIfNew: true },
  );

  const initialManifest: RootStateManifest = {
    schemaVersion: 1,
    activeDraftVersionId: draftVersionId,
    publishedVersionId,
    retainedSnapshotIds: [publishedVersionId],
    restoreCommitReceipts: [],
    draftChecksumSha256: computeJsonSha256(initialDraft),
    publishedChecksumSha256: computeJsonSha256(initialPublished),
    updatedAt: new Date().toISOString(),
  };

  const writeRes = await contentStore.setJSON(
    ROOT_MANIFEST_KEY,
    initialManifest,
    { onlyIfNew: true },
  );
  if (writeRes.modified) {
    return { manifest: initialManifest, etag: writeRes.etag };
  }

  const concurrent = await contentStore.getWithMetadata(ROOT_MANIFEST_KEY, {
    type: "json",
    consistency: "strong",
  });
  if (!concurrent || !concurrent.data) {
    throw new Error("Impossible d'initialiser state/root-manifest.json.");
  }
  return {
    manifest: RootStateManifestSchema.parse(concurrent.data),
    etag: concurrent.etag,
  };
}

export async function getPublishedState(): Promise<{
  manifest: RootStateManifest;
  snapshot: StoreSnapshotData;
}> {
  const contentStore = openProjectStore("shop-content", {
    consistency: "strong",
  });
  const { manifest } = await ensureInitialized(contentStore);
  const raw = await contentStore.get(
    `snapshots/${manifest.publishedVersionId}.json`,
    { type: "json", consistency: "strong" },
  );
  if (!raw) {
    throw new Error(
      `Instantané publié introuvable : snapshots/${manifest.publishedVersionId}.json`,
    );
  }
  return {
    manifest,
    snapshot: StoreSnapshotDataSchema.parse(raw),
  };
}

export async function getDraftState(): Promise<{
  manifest: RootStateManifest;
  etag: string;
  draft: StoreSnapshotData;
  published: StoreSnapshotData;
}> {
  const contentStore = openProjectStore("shop-content", {
    consistency: "strong",
  });
  const { manifest, etag } = await ensureInitialized(contentStore);
  const [rawDraft, rawPublished] = await Promise.all([
    contentStore.get(`drafts/${manifest.activeDraftVersionId}.json`, {
      type: "json",
      consistency: "strong",
    }),
    contentStore.get(`snapshots/${manifest.publishedVersionId}.json`, {
      type: "json",
      consistency: "strong",
    }),
  ]);
  if (!rawDraft) {
    throw new Error(
      `Brouillon actif introuvable : drafts/${manifest.activeDraftVersionId}.json`,
    );
  }
  if (!rawPublished) {
    throw new Error(
      `Instantané publié introuvable : snapshots/${manifest.publishedVersionId}.json`,
    );
  }

  return {
    manifest,
    etag,
    draft: StoreSnapshotDataSchema.parse(rawDraft),
    published: StoreSnapshotDataSchema.parse(rawPublished),
  };
}

export async function saveDraft(
  nextSnapshot: Omit<StoreSnapshotData, "versionId" | "updatedAt"> & {
    versionId?: string;
    updatedAt?: string;
  },
  expectedRootEtag: string,
): Promise<{
  manifest: RootStateManifest;
  etag: string;
  draft: StoreSnapshotData;
}> {
  const contentStore = openProjectStore("shop-content", {
    consistency: "strong",
  });
  const current = await ensureInitialized(contentStore);
  if (current.etag !== expectedRootEtag) {
    throw new RepositoryConflictError();
  }

  const now = new Date().toISOString();
  const newDraftVersionId = generateVersionId("draft");
  const draftToSave: StoreSnapshotData = StoreSnapshotDataSchema.parse({
    ...nextSnapshot,
    versionId: newDraftVersionId,
    updatedAt: now,
  });

  const draftWrite = await contentStore.setJSON(
    `drafts/${newDraftVersionId}.json`,
    draftToSave,
    { onlyIfNew: true },
  );
  if (!draftWrite.modified) {
    throw new Error("Collision d'identifiant lors de l'écriture du brouillon.");
  }

  const nextManifest: RootStateManifest = {
    ...current.manifest,
    activeDraftVersionId: newDraftVersionId,
    draftChecksumSha256: computeJsonSha256(draftToSave),
    restoreCommitReceipts: preserveActiveReceipts(
      current.manifest.restoreCommitReceipts,
    ),
    updatedAt: now,
  };

  const manifestWrite = await contentStore.setJSON(
    ROOT_MANIFEST_KEY,
    nextManifest,
    { onlyIfMatch: expectedRootEtag },
  );
  if (!manifestWrite.modified) {
    throw new RepositoryConflictError();
  }

  return {
    manifest: nextManifest,
    etag: manifestWrite.etag,
    draft: draftToSave,
  };
}

export function extractMediaIdsFromSnapshot(
  snapshot: StoreSnapshotData,
): string[] {
  const ids = new Set<string>();
  if (snapshot.settings.logoMediaId) ids.add(snapshot.settings.logoMediaId);
  if (snapshot.settings.faviconMediaId)
    ids.add(snapshot.settings.faviconMediaId);
  if (snapshot.settings.defaultSeo.ogImageMediaId) {
    ids.add(snapshot.settings.defaultSeo.ogImageMediaId);
  }
  for (const product of snapshot.products) {
    for (const img of product.images) {
      ids.add(img.mediaId);
    }
    if (product.seo.ogImageMediaId) ids.add(product.seo.ogImageMediaId);
  }
  for (const section of snapshot.homeLayout.sections) {
    if (
      (section.type === "hero" || section.type === "text_image") &&
      section.settings.imageMediaId
    ) {
      ids.add(section.settings.imageMediaId);
    }
  }
  return [...ids];
}

export async function publishDraft(
  expectedRootEtag: string,
  deployAlias?: string,
): Promise<{
  manifest: RootStateManifest;
  etag: string;
  published: StoreSnapshotData;
  cdnPurge: { ok: true } | { ok: false; error: string };
}> {
  const contentStore = openProjectStore("shop-content", {
    consistency: "strong",
  });
  const mediaStore = openProjectStore("shop-media", {
    consistency: "strong",
  });

  const current = await ensureInitialized(contentStore);
  if (current.etag !== expectedRootEtag) {
    throw new RepositoryConflictError();
  }

  const rawDraft = await contentStore.get(
    `drafts/${current.manifest.activeDraftVersionId}.json`,
    { type: "json", consistency: "strong" },
  );
  if (!rawDraft) {
    throw new Error("Brouillon actif introuvable.");
  }
  const draft = StoreSnapshotDataSchema.parse(rawDraft);

  const errors: string[] = [];
  const activeCategoryIds = draft.categories
    .filter((cat) => cat.isActive)
    .map((cat) => cat.id);
  const enabledCurrencies = getEnabledChariowCurrencies().currencies;
  const allowedDomains = getAllowedChariowDomains();

  for (const product of draft.products) {
    const res = validateProductRuntime(product, {
      enabledCurrencies,
      allowedDomains,
      requireActiveCategoryIn:
        product.status === "published" ? activeCategoryIds : undefined,
    });
    if (!res.ok) {
      errors.push(...res.errors);
    }
  }

  const referencedMediaIds = extractMediaIdsFromSnapshot(draft);
  const registryById = new Map(
    draft.mediaRegistry.map((asset) => [asset.id, asset]),
  );
  for (const mediaId of referencedMediaIds) {
    const asset = registryById.get(mediaId);
    if (!asset) {
      errors.push(`Média référencé introuvable dans le registre : ${mediaId}`);
      continue;
    }
    const existingBlob = await mediaStore.getWithMetadata(asset.blobKey, {
      type: "arrayBuffer",
      consistency: "strong",
    });
    if (!existingBlob) {
      errors.push(
        `Objet binaire manquant dans Blobs pour le média ${mediaId} (${asset.blobKey}).`,
      );
    }
  }

  if (errors.length > 0) {
    throw new PublishValidationError(errors);
  }

  const now = new Date().toISOString();
  const newSnapVersionId = generateVersionId("snap");
  const snapshotToSave: StoreSnapshotData = StoreSnapshotDataSchema.parse({
    ...draft,
    versionId: newSnapVersionId,
    updatedAt: now,
  });

  const snapWrite = await contentStore.setJSON(
    `snapshots/${newSnapVersionId}.json`,
    snapshotToSave,
    { onlyIfNew: true },
  );
  if (!snapWrite.modified) {
    throw new Error("Collision d'identifiant lors de la création du snapshot.");
  }

  const retainedSnapshotIds = [
    newSnapVersionId,
    ...current.manifest.retainedSnapshotIds.filter(
      (id) => id !== newSnapVersionId,
    ),
  ].slice(0, MAX_RETAINED_SNAPSHOTS);

  const nextManifest: RootStateManifest = {
    ...current.manifest,
    publishedVersionId: newSnapVersionId,
    retainedSnapshotIds,
    restoreCommitReceipts: preserveActiveReceipts(
      current.manifest.restoreCommitReceipts,
    ),
    publishedChecksumSha256: computeJsonSha256(snapshotToSave),
    updatedAt: now,
  };

  const manifestWrite = await contentStore.setJSON(
    ROOT_MANIFEST_KEY,
    nextManifest,
    { onlyIfMatch: expectedRootEtag },
  );
  if (!manifestWrite.modified) {
    throw new RepositoryConflictError();
  }

  const envPrefix = getCurrentEnvPrefix();
  const productTags = draft.products
    .filter((p) => p.status === "published")
    .map((p) => `product-${p.slug}`);
  const cdnPurge = await purgeProjectCache({
    envPrefix,
    tags: ["site-global", "theme", "products", "pages", ...productTags],
    deployAlias,
  });

  return {
    manifest: nextManifest,
    etag: manifestWrite.etag,
    published: snapshotToSave,
    cdnPurge,
  };
}

export async function rollbackToSnapshot(
  snapshotId: string,
  expectedRootEtag: string,
  deployAlias?: string,
): Promise<{
  manifest: RootStateManifest;
  etag: string;
  published: StoreSnapshotData;
  cdnPurge: { ok: true } | { ok: false; error: string };
}> {
  const contentStore = openProjectStore("shop-content", {
    consistency: "strong",
  });
  const current = await ensureInitialized(contentStore);
  if (current.etag !== expectedRootEtag) {
    throw new RepositoryConflictError();
  }
  if (!current.manifest.retainedSnapshotIds.includes(snapshotId)) {
    throw new Error(
      `L'instantané "${snapshotId}" ne figure pas dans les instantanés conservés.`,
    );
  }
  const rawSnap = await contentStore.get(`snapshots/${snapshotId}.json`, {
    type: "json",
    consistency: "strong",
  });
  if (!rawSnap) {
    throw new Error(`Instantané introuvable : snapshots/${snapshotId}.json`);
  }
  const snapshot = StoreSnapshotDataSchema.parse(rawSnap);

  const now = new Date().toISOString();
  const nextManifest: RootStateManifest = {
    ...current.manifest,
    publishedVersionId: snapshotId,
    restoreCommitReceipts: preserveActiveReceipts(
      current.manifest.restoreCommitReceipts,
    ),
    publishedChecksumSha256: computeJsonSha256(snapshot),
    updatedAt: now,
  };

  const manifestWrite = await contentStore.setJSON(
    ROOT_MANIFEST_KEY,
    nextManifest,
    { onlyIfMatch: expectedRootEtag },
  );
  if (!manifestWrite.modified) {
    throw new RepositoryConflictError();
  }

  const envPrefix = getCurrentEnvPrefix();
  const cdnPurge = await purgeProjectCache({
    envPrefix,
    tags: ["site-global", "theme", "products", "pages"],
    deployAlias,
  });

  return {
    manifest: nextManifest,
    etag: manifestWrite.etag,
    published: snapshot,
    cdnPurge,
  };
}

export async function collectReferencedMediaBlobKeys(
  contentStore: ProjectBlobStore = openProjectStore("shop-content", {
    consistency: "strong",
  }),
  manifestOverride?: RootStateManifest,
): Promise<Set<string>> {
  const manifest =
    manifestOverride ?? (await ensureInitialized(contentStore)).manifest;
  const keysToLoad = new Set<string>([
    `drafts/${manifest.activeDraftVersionId}.json`,
    `snapshots/${manifest.publishedVersionId}.json`,
    ...manifest.retainedSnapshotIds.map((id) => `snapshots/${id}.json`),
  ]);

  const referenced = new Set<string>();
  for (const stateKey of keysToLoad) {
    const raw = await contentStore.get(stateKey, {
      type: "json",
      consistency: "strong",
    });
    if (!raw) continue;
    const parsed = StoreSnapshotDataSchema.safeParse(raw);
    if (!parsed.success) continue;
    for (const asset of parsed.data.mediaRegistry) {
      referenced.add(asset.blobKey);
    }
  }
  return referenced;
}

export async function resolveAuthorizedMediaAsset(
  mediaId: string,
  sha256: string,
  includeDraft: boolean,
): Promise<MediaAsset | null> {
  const contentStore = openProjectStore("shop-content", {
    consistency: "strong",
  });
  const { manifest } = await ensureInitialized(contentStore);
  const candidateKeys: string[] = [
    `snapshots/${manifest.publishedVersionId}.json`,
    ...manifest.retainedSnapshotIds
      .filter((id) => id !== manifest.publishedVersionId)
      .map((id) => `snapshots/${id}.json`),
  ];
  if (includeDraft) {
    candidateKeys.unshift(`drafts/${manifest.activeDraftVersionId}.json`);
  }

  for (const stateKey of candidateKeys) {
    const raw = await contentStore.get(stateKey, {
      type: "json",
      consistency: "strong",
    });
    if (!raw) continue;
    const parsed = StoreSnapshotDataSchema.safeParse(raw);
    if (!parsed.success) continue;
    const match = parsed.data.mediaRegistry.find(
      (asset) => asset.id === mediaId && asset.sha256 === sha256,
    );
    if (match) {
      return MediaAssetSchema.parse(match);
    }
  }
  return null;
}
