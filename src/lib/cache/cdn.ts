import { purgeCache } from "@netlify/cache";
import {
  resolveBlobsEnvPrefix,
  resolveRuntimeBlobsEnvScope,
  resolveRuntimeBuildDeployContext,
  type BlobsEnvPrefix,
} from "@/lib/storage/blobs";

export function formatCacheTags(
  envPrefix: BlobsEnvPrefix,
  tags: string[],
): string[] {
  return tags.map((tag) => `${envPrefix}:${tag}`);
}

export function applyPublicCacheHeaders(
  headers: Headers,
  tags: string[],
  options?: { maxAgeSeconds?: number; swrSeconds?: number },
): void {
  const buildContext = resolveRuntimeBuildDeployContext();
  const envScope = resolveRuntimeBlobsEnvScope(undefined, buildContext);
  const envPrefix = resolveBlobsEnvPrefix(buildContext, envScope);
  const maxAge = options?.maxAgeSeconds ?? 3600;
  const swr = options?.swrSeconds ?? 60;

  headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  headers.set(
    "Netlify-CDN-Cache-Control",
    `public, max-age=${maxAge}, stale-while-revalidate=${swr}`,
  );
  headers.set("Netlify-Cache-Tag", formatCacheTags(envPrefix, tags).join(","));
}

export async function purgeProjectCache(params: {
  envPrefix: BlobsEnvPrefix;
  tags: string[];
  deployAlias?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const prefixedTags = formatCacheTags(params.envPrefix, params.tags);
  if (params.envPrefix !== "prod" && !params.deployAlias) {
    throw new Error(
      "deployAlias est obligatoire pour toute purge CDN hors contexte production.",
    );
  }

  try {
    await purgeCache({
      tags: prefixedTags,
      ...(params.envPrefix !== "prod" && params.deployAlias
        ? { deployAlias: params.deployAlias }
        : {}),
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Erreur inconnue de purge CDN",
    };
  }
}
