import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  inspectImageBinary,
  MediaValidationError,
} from "@/lib/media/inspector";
import { openProjectStore } from "@/lib/storage/blobs";
import {
  getDraftState,
  publishDraft,
  resolveAuthorizedMediaAsset,
  saveDraft,
} from "@/lib/storage/repository";

function makeMinimalPng(width = 16, height = 16): Uint8Array {
  const buf = new Uint8Array(32);
  // PNG signature
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(buf.buffer);
  view.setUint32(8, 13, false); // IHDR length
  buf.set([0x49, 0x48, 0x44, 0x52], 12); // IHDR
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return buf;
}

describe("Contrat strict des médias /media/[id]?v=<sha256> V1.9", () => {
  let tempBlobsDir = "";

  beforeEach(() => {
    tempBlobsDir = mkdtempSync(join(tmpdir(), "spn-media-test-"));
    process.env.SPN_LOCAL_BLOBS_DIR = tempBlobsDir;
    process.env.BLOBS_ENV_SCOPE = "dev";
    process.env.BLOBS_REGION = "eu-central-1";
  });

  afterEach(() => {
    delete process.env.SPN_LOCAL_BLOBS_DIR;
    rmSync(tempBlobsDir, { recursive: true, force: true });
  });

  it("valide le binaire PNG réel, rejette SVG/scripts et dimensions > 2560", () => {
    const png = makeMinimalPng(320, 240);
    const inspected = inspectImageBinary(png, "med-hero");
    expect(inspected.extension).toBe("png");
    expect(inspected.mimeType).toBe("image/png");
    expect(inspected.width).toBe(320);
    expect(inspected.height).toBe(240);
    expect(inspected.blobKey).toBe(`images/med-hero/${inspected.sha256}.png`);

    const svgBytes = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    expect(() => inspectImageBinary(svgBytes, "med-svg")).toThrow(
      MediaValidationError,
    );

    const hugePng = makeMinimalPng(3000, 100);
    expect(() => inspectImageBinary(hugePng, "med-big")).toThrow(
      MediaValidationError,
    );
  });

  it("résout uniquement le couple exact (id, sha256) sans jamais substituer une ancienne version", async () => {
    const pngV1 = makeMinimalPng(100, 100);
    const pngV2 = makeMinimalPng(200, 200);
    const info1 = inspectImageBinary(pngV1, "logo-01");
    const info2 = inspectImageBinary(pngV2, "logo-01");

    const mediaStore = openProjectStore("shop-media", {
      consistency: "strong",
    });
    await mediaStore.set(info1.blobKey!, pngV1, { onlyIfNew: true });
    await mediaStore.set(info2.blobKey!, pngV2, { onlyIfNew: true });

    const state1 = await getDraftState();
    const asset1 = {
      id: "logo-01",
      blobKey: info1.blobKey!,
      sha256: info1.sha256,
      filename: "logo-v1.png",
      extension: info1.extension,
      mimeType: info1.mimeType,
      width: info1.width,
      height: info1.height,
      sizeBytes: info1.sizeBytes,
      alt: "Logo v1",
      createdAt: new Date().toISOString(),
    };
    const saved1 = await saveDraft(
      { ...state1.draft, mediaRegistry: [asset1] },
      state1.etag,
    );
    const pub1 = await publishDraft(saved1.etag, "dev-alias");

    // Remplacement en brouillon par v2 (non publié)
    const asset2 = {
      id: "logo-01",
      blobKey: info2.blobKey!,
      sha256: info2.sha256,
      filename: "logo-v2.png",
      extension: info2.extension,
      mimeType: info2.mimeType,
      width: info2.width,
      height: info2.height,
      sizeBytes: info2.sizeBytes,
      alt: "Logo v2",
      createdAt: new Date().toISOString(),
    };
    await saveDraft({ ...saved1.draft, mediaRegistry: [asset2] }, pub1.etag);

    // Public (includeDraft=false) : v1 reste exacte, v2 (brouillon non publié) est refusée
    const resolvedV1 = await resolveAuthorizedMediaAsset(
      "logo-01",
      info1.sha256,
      false,
    );
    expect(resolvedV1?.sha256).toBe(info1.sha256);

    const resolvedV2Public = await resolveAuthorizedMediaAsset(
      "logo-01",
      info2.sha256,
      false,
    );
    expect(resolvedV2Public).toBeNull();

    // Aperçu admin (includeDraft=true) : v2 autorisée
    const resolvedV2Admin = await resolveAuthorizedMediaAsset(
      "logo-01",
      info2.sha256,
      true,
    );
    expect(resolvedV2Admin?.sha256).toBe(info2.sha256);

    // Empreinte inconnue toujours refusée
    expect(
      await resolveAuthorizedMediaAsset("logo-01", "f".repeat(64), true),
    ).toBeNull();
  });
});
