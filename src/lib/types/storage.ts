import type {
  AllowedMediaExtension,
  AllowedMediaMimeType,
} from "@/lib/media/policy";
import type { Category, Product } from "./catalog";
import type {
  EditorialPage,
  EditorialPageSlug,
  SiteSettings,
} from "./editorial";
import type { PageLayout, ThemeConfig } from "./theme";

export interface MediaAsset {
  id: string;
  blobKey: string;
  sha256: string;
  filename: string;
  extension: AllowedMediaExtension;
  mimeType: AllowedMediaMimeType;
  width: number;
  height: number;
  sizeBytes: number;
  alt: string;
  createdAt: string;
}

export interface StoreSnapshotData {
  schemaVersion: 1;
  versionId: string;
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  pages: Record<EditorialPageSlug, EditorialPage>;
  theme: ThemeConfig;
  homeLayout: PageLayout;
  mediaRegistry: MediaAsset[];
  createdAt: string;
  updatedAt: string;
}

export interface RestoreCommitReceipt {
  jobId: string;
  stagedDraftVersionId: string;
  stagedPublishedVersionId?: string;
  stagedRetainedSnapshotIds: string[];
  switchedAt: string;
  finalStatus?: "completed" | "completed_with_cdn_purge_failure";
  cdnPurgeStatusAtFinalization?: "not_required" | "succeeded" | "failed";
  legacyCleanupAuthorizationReason?:
    | "cdn_purge_succeeded"
    | "cdn_purge_not_required"
    | "retention_window_expired";
  legacyCleanupAuthorizedAt?: string;
  finalizedAt?: string;
  retainUntil: string;
}

export interface RootStateManifest {
  schemaVersion: 1;
  activeDraftVersionId: string;
  publishedVersionId: string;
  retainedSnapshotIds: string[];
  restoreCommitReceipts: RestoreCommitReceipt[];
  draftChecksumSha256: string;
  publishedChecksumSha256: string;
  updatedAt: string;
}

export interface RestoreJobState {
  schemaVersion: 1;
  jobId: string;
  status:
    | "initialized"
    | "uploading"
    | "staging"
    | "prepared"
    | "manifest_switched"
    | "awaiting_final_cleanup"
    | "completed"
    | "completed_with_cdn_purge_failure"
    | "failed";
  sourceEnvironment: "prod" | "preview" | "dev";
  manifestSwitched: boolean;
  switchedAt?: string;
  cdnPurgeStatus: "not_required" | "pending" | "succeeded" | "failed";
  cdnPurgedAt?: string;
  cdnPurgeError?: string;
  tempCleanupStatus: "pending" | "succeeded" | "failed";
  legacyCleanupStatus: "deferred" | "pending" | "succeeded" | "failed";
  legacyCleanupAuthorizationReason:
    | "none"
    | "cdn_purge_succeeded"
    | "cdn_purge_not_required"
    | "retention_window_expired";
  legacyCleanupAuthorizedAt?: string;
  legacyCleanupEligibleAfter?: string;
  cleanupError?: string;
  stagedDraftVersionId?: string;
  stagedPublishedVersionId?: string;
  stagedRetainedSnapshotIds?: string[];
  expectedRootEtag?: string;
  targetCdnTags: string[];
  preRestoreBackupKey?: string;
  expectedParts: number;
  totalBytes: number;
  receivedParts: Array<{
    partIndex: number;
    sha256: string;
    sizeBytes: number;
    blobKey: string;
  }>;
  processedEntriesCount: number;
  totalEntries: number;
  cursor: number;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

export interface BackupManifest {
  schemaVersion: 1;
  format: "spn-backup-v1";
  exportedAt: string;
  sourceEnvironment: "prod" | "preview" | "dev";
  blobsRegion: string;
  rootManifest: RootStateManifest;
  draft: StoreSnapshotData;
  snapshots: Record<string, StoreSnapshotData>;
  mediaAssets: MediaAsset[];
  entries: Array<{
    path: string;
    sha256: string;
    sizeBytes: number;
  }>;
}
