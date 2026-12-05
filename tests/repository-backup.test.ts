import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { inspectImageBinary } from "@/lib/media/inspector";
import {
  buildBackupArchive,
  CDN_FAILURE_RETENTION_WINDOW_MS,
  CDN_SUCCESS_CLEANUP_DELAY_MS,
  commitRestoreJob,
  initRestoreJob,
  jobBlobKey,
  MAX_PRE_RESTORE_BACKUPS,
  processRestoreStep,
  RestoreValidationError,
  unpackAndValidateRestoreArchive,
  uploadRestorePart,
} from "@/lib/storage/backup";
import { openProjectStore } from "@/lib/storage/blobs";
import {
  ensureInitialized,
  getDraftState,
  publishDraft,
  RepositoryConflictError,
  ROOT_MANIFEST_KEY,
  saveDraft,
} from "@/lib/storage/repository";
import type { RestoreJobState } from "@/lib/types/storage";

function makeMinimalPng(width = 32, height = 32): Uint8Array {
  const buf = new Uint8Array(32);
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(buf.buffer);
  view.setUint32(8, 13, false);
  buf.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return buf;
}

describe("Repository atomique, Backup & Restore V1.9", () => {
  let tempBlobsDir = "";

  beforeEach(() => {
    tempBlobsDir = mkdtempSync(join(tmpdir(), "spn-backup-test-"));
    process.env.SPN_LOCAL_BLOBS_DIR = tempBlobsDir;
    process.env.BLOBS_ENV_SCOPE = "dev";
    process.env.BLOBS_REGION = "eu-central-1";
  });

  afterEach(() => {
    delete process.env.SPN_LOCAL_BLOBS_DIR;
    rmSync(tempBlobsDir, { recursive: true, force: true });
  });

  it("gère les conflits 409 sur root-manifest et l'export/restauration avec preuve durable et reprise", async () => {
    const initial = await getDraftState();
    const pngBytes = makeMinimalPng(64, 64);
    const info = inspectImageBinary(pngBytes, "hero-img");
    const mediaStore = openProjectStore("shop-media", {
      consistency: "strong",
    });
    await mediaStore.set(info.blobKey!, pngBytes, { onlyIfNew: true });

    const saved = await saveDraft(
      {
        ...initial.draft,
        mediaRegistry: [
          {
            id: "hero-img",
            blobKey: info.blobKey!,
            sha256: info.sha256,
            filename: "hero.png",
            extension: info.extension,
            mimeType: info.mimeType,
            width: info.width,
            height: info.height,
            sizeBytes: info.sizeBytes,
            alt: "Hero",
            createdAt: new Date().toISOString(),
          },
        ],
      },
      initial.etag,
    );

    // Conflit 409 si ETag périmé
    await expect(saveDraft(saved.draft, initial.etag)).rejects.toThrow(
      RepositoryConflictError,
    );

    const published = await publishDraft(saved.etag, "dev-alias");
    expect(published.manifest.retainedSnapshotIds.length).toBe(2);

    // Export complet
    const { archiveBytes } = await buildBackupArchive();
    const sha = createHash("sha256").update(archiveBytes).digest("hex");

    // Préparation restauration (création pré-sauvegarde bornée <= 5)
    for (let i = 0; i < 6; i += 1) {
      await initRestoreJob({
        expectedParts: 1,
        totalBytes: archiveBytes.byteLength,
      });
    }
    const contentStore = openProjectStore("shop-content", {
      consistency: "strong",
    });
    const backups = await contentStore.list({ prefix: "backups/pre-restore-" });
    expect(backups.blobs.length).toBeLessThanOrEqual(MAX_PRE_RESTORE_BACKUPS);

    const job = await initRestoreJob({
      expectedParts: 1,
      totalBytes: archiveBytes.byteLength,
    });
    await uploadRestorePart({
      jobId: job.jobId,
      partIndex: 0,
      bytes: archiveBytes,
      expectedSha256: sha,
    });
    const prepared = await processRestoreStep({ jobId: job.jobId });
    expect(prepared.status).toBe("prepared");

    // Scénario 1 : échec CDN -> conserve cdnPurgeStatus='failed' et diffère le nettoyage
    const t0 = new Date("2026-12-05T14:00:00.000Z");
    const afterCdnFail = await commitRestoreJob({
      jobId: job.jobId,
      deployAlias: "dev-alias",
      now: t0,
      purgeExecutor: async () => ({ ok: false, error: "CDN timeout" }),
    });
    expect(afterCdnFail.manifestSwitched).toBe(true);
    expect(afterCdnFail.cdnPurgeStatus).toBe("failed");
    expect(afterCdnFail.legacyCleanupStatus).toBe("deferred");
    expect(afterCdnFail.status).toBe("awaiting_final_cleanup");

    // Simulation interruption job.json (réinitialisation à status='prepared' / manifestSwitched=false) + publication concurrente qui avance root-manifest
    const corruptedJob: RestoreJobState = {
      ...afterCdnFail,
      manifestSwitched: false,
      status: "prepared",
    };
    await contentStore.setJSON(jobBlobKey(job.jobId), corruptedJob);

    const midState = await getDraftState();
    const afterConcurrentSave = await saveDraft(midState.draft, midState.etag);
    // Le RestoreCommitReceipt doit être préservé dans root-manifest.json
    expect(
      afterConcurrentSave.manifest.restoreCommitReceipts.some(
        (r) => r.jobId === job.jobId,
      ),
    ).toBe(true);

    // Reprise après interruption + échec CDN persistant mais fenêtre de rétention expirée -> completed_with_cdn_purge_failure
    const tExpired = new Date(
      t0.getTime() + CDN_FAILURE_RETENTION_WINDOW_MS + 1000,
    );
    const finalizedWithFailure = await commitRestoreJob({
      jobId: job.jobId,
      deployAlias: "dev-alias",
      now: tExpired,
      purgeExecutor: async () => ({ ok: false, error: "CDN still down" }),
    });
    expect(finalizedWithFailure.cdnPurgeStatus).toBe("failed");
    expect(finalizedWithFailure.legacyCleanupAuthorizationReason).toBe(
      "retention_window_expired",
    );
    expect(finalizedWithFailure.status).toBe(
      "completed_with_cdn_purge_failure",
    );

    // Vérifier que l'image encore référencée par le snapshot publié n'a PAS été supprimée
    const stillThere = await mediaStore.getWithMetadata(info.blobKey!, {
      type: "arrayBuffer",
      consistency: "strong",
    });
    expect(stillThere).not.toBeNull();

    // Scénario 2 : purge CDN réussie + attente fenêtre -> status='completed'
    const job2 = await initRestoreJob({
      expectedParts: 1,
      totalBytes: archiveBytes.byteLength,
    });
    await uploadRestorePart({
      jobId: job2.jobId,
      partIndex: 0,
      bytes: archiveBytes,
      expectedSha256: sha,
    });
    await processRestoreStep({ jobId: job2.jobId });
    const tSuccess0 = new Date("2026-12-05T16:00:00.000Z");
    const stepWait = await commitRestoreJob({
      jobId: job2.jobId,
      deployAlias: "dev-alias",
      now: tSuccess0,
      purgeExecutor: async () => ({ ok: true }),
    });
    expect(stepWait.status).toBe("awaiting_final_cleanup");

    const stepDone = await commitRestoreJob({
      jobId: job2.jobId,
      deployAlias: "dev-alias",
      now: new Date(tSuccess0.getTime() + CDN_SUCCESS_CLEANUP_DELAY_MS + 1000),
      purgeExecutor: async () => ({ ok: true }),
    });
    expect(stepDone.status).toBe("completed");
    expect(stepDone.legacyCleanupAuthorizationReason).toBe(
      "cdn_purge_succeeded",
    );

    const finalRoot = await ensureInitialized(contentStore);
    const receipt2 = finalRoot.manifest.restoreCommitReceipts.find(
      (r) => r.jobId === job2.jobId,
    );
    expect(receipt2?.finalStatus).toBe("completed");
    expect(ROOT_MANIFEST_KEY).toBe("state/root-manifest.json");
  });

  it("rejette les archives Zip Slip", () => {
    const evilZip = zipSync({
      "../escape.txt": Buffer.from("malicious"),
    });
    expect(() => unpackAndValidateRestoreArchive(evilZip)).toThrow(
      RestoreValidationError,
    );
  });
});
