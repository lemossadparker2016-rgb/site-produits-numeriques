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

export function openProjectStore(
  kind: ProjectStoreKind,
  options?: {
    buildDeployContext?: string;
    blobsEnvScope?: string;
    region?: string;
    consistency?: "strong" | "eventual";
  },
) {
  const buildContext =
    options?.buildDeployContext ??
    (typeof __BUILD_DEPLOY_CONTEXT__ !== "undefined"
      ? __BUILD_DEPLOY_CONTEXT__
      : process.env.CONTEXT);
  const envScope = options?.blobsEnvScope ?? process.env.BLOBS_ENV_SCOPE;
  const region = assertValidBlobsRegion(
    options?.region ?? process.env.BLOBS_REGION ?? DEFAULT_BLOBS_REGION,
  );
  const prefix = resolveBlobsEnvPrefix(buildContext, envScope);
  const name = getStoreName(prefix, kind);

  return getStore({
    name,
    region,
    consistency: options?.consistency ?? "strong",
  });
}
