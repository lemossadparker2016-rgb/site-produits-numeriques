import { purgeCache } from "@netlify/cache";
import type { BlobsEnvPrefix } from "@/lib/storage/blobs";

export function formatCacheTags(
  envPrefix: BlobsEnvPrefix,
  tags: string[],
): string[] {
  return tags.map((tag) => `${envPrefix}:${tag}`);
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
