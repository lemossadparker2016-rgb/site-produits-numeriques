import { randomBytes } from "node:crypto";
import type { APIRoute } from "astro";
import { z } from "zod";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { inspectImageBinary } from "@/lib/media/inspector";
import { openProjectStore } from "@/lib/storage/blobs";
import {
  collectReferencedMediaBlobKeys,
  getDraftState,
  saveDraft,
} from "@/lib/storage/repository";
import type { MediaAsset } from "@/lib/types/storage";

export const prerender = false;

const DeleteMediaBodySchema = z.object({
  expectedRootEtag: z.string().min(1),
  mediaId: z.string().min(1),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});

export const GET: APIRoute = async () => {
  try {
    const { draft, etag } = await getDraftState();
    return jsonResponse({ mediaRegistry: draft.mediaRegistry, etag });
  } catch (error) {
    return handleAdminApiError(error);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const alt = String(formData.get("alt") ?? "").trim();
    const expectedRootEtag = String(
      formData.get("expectedRootEtag") ?? "",
    ).trim();
    const requestedMediaId = String(formData.get("mediaId") ?? "").trim();

    if (!(file instanceof File)) {
      return jsonResponse(
        { error: "missing_file", message: "Aucun fichier image reçu." },
        400,
      );
    }
    if (!alt) {
      return jsonResponse(
        {
          error: "missing_alt",
          message: "Le texte alternatif (alt) est obligatoire.",
        },
        400,
      );
    }
    if (!expectedRootEtag) {
      return jsonResponse(
        { error: "missing_etag", message: "expectedRootEtag manquant." },
        400,
      );
    }

    const mediaId =
      requestedMediaId || `med-${Date.now()}-${randomBytes(3).toString("hex")}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const inspected = inspectImageBinary(bytes, mediaId);
    if (!inspected.blobKey) {
      throw new Error("Impossible de construire la clé immuable.");
    }

    const mediaStore = openProjectStore("shop-media", {
      consistency: "strong",
    });
    // Écriture strictement immuable : never overwrite an existing key
    await mediaStore.set(inspected.blobKey, bytes, { onlyIfNew: true });

    const asset: MediaAsset = {
      id: mediaId,
      blobKey: inspected.blobKey,
      sha256: inspected.sha256,
      filename: file.name || `${mediaId}.${inspected.extension}`,
      extension: inspected.extension,
      mimeType: inspected.mimeType,
      width: inspected.width,
      height: inspected.height,
      sizeBytes: inspected.sizeBytes,
      alt,
      createdAt: new Date().toISOString(),
    };

    const { draft } = await getDraftState();
    const nextRegistry = [
      ...draft.mediaRegistry.filter((m) => m.id !== mediaId),
      asset,
    ];
    const saved = await saveDraft(
      { ...draft, mediaRegistry: nextRegistry },
      expectedRootEtag,
    );

    return jsonResponse({ asset, ...saved }, 201);
  } catch (error) {
    return handleAdminApiError(error);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  try {
    const raw = await request.json();
    const { expectedRootEtag, mediaId, sha256 } =
      DeleteMediaBodySchema.parse(raw);
    const { draft, manifest } = await getDraftState();

    const target = draft.mediaRegistry.find(
      (m) => m.id === mediaId && m.sha256 === sha256,
    );
    if (!target) {
      return jsonResponse(
        { error: "not_found", message: "Média introuvable dans le brouillon." },
        404,
      );
    }

    const nextRegistry = draft.mediaRegistry.filter(
      (m) => !(m.id === mediaId && m.sha256 === sha256),
    );
    const saved = await saveDraft(
      { ...draft, mediaRegistry: nextRegistry },
      expectedRootEtag,
    );

    // Vérifier toutes les références dans brouillon actif + snapshot publié + 10 snapshots conservés
    const stillReferenced = await collectReferencedMediaBlobKeys(
      undefined,
      saved.manifest,
    );
    const wasInPublishedOrRetained =
      manifest.retainedSnapshotIds.length > 0 &&
      stillReferenced.has(target.blobKey);

    let blobDeleted = false;
    if (!wasInPublishedOrRetained && !stillReferenced.has(target.blobKey)) {
      const mediaStore = openProjectStore("shop-media", {
        consistency: "strong",
      });
      await mediaStore.delete(target.blobKey);
      blobDeleted = true;
    }

    return jsonResponse({
      ...saved,
      blobDeleted,
      retainedForSnapshots: !blobDeleted,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
};
