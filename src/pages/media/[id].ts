import type { APIRoute } from "astro";
import { isValidSha256Hex } from "@/lib/media/policy";
import { openProjectStore } from "@/lib/storage/blobs";
import { resolveAuthorizedMediaAsset } from "@/lib/storage/repository";

export const prerender = false;

function noStoreError(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
      "Netlify-CDN-Cache-Control": "no-store",
    },
  });
}

export const GET: APIRoute = async ({ params, url, locals }) => {
  const mediaId = params.id?.trim() ?? "";
  const v = url.searchParams.get("v")?.trim() ?? "";
  if (!mediaId || !v || !isValidSha256Hex(v)) {
    return noStoreError(
      400,
      "Paramètre de version ?v=<sha256> obligatoire et valide.",
    );
  }

  const includeDraft =
    url.searchParams.get("preview") === "1" && Boolean(locals.adminSession);
  const asset = await resolveAuthorizedMediaAsset(mediaId, v, includeDraft);
  if (!asset) {
    return noStoreError(404, "Média introuvable ou empreinte non autorisée.");
  }

  const mediaStore = openProjectStore("shop-media", { consistency: "strong" });
  const raw = await mediaStore.get(asset.blobKey, {
    type: "arrayBuffer",
    consistency: "strong",
  });
  if (!(raw instanceof ArrayBuffer)) {
    return noStoreError(404, "Objet média binaire introuvable.");
  }

  const headers = new Headers({
    "Content-Type": asset.mimeType,
    "X-Content-Type-Options": "nosniff",
  });

  if (includeDraft) {
    headers.set("Cache-Control", "private, no-store, max-age=0");
    headers.set("Netlify-CDN-Cache-Control", "no-store");
  } else {
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set(
      "Netlify-CDN-Cache-Control",
      "public, max-age=31536000, immutable",
    );
  }

  return new Response(raw, { status: 200, headers });
};
