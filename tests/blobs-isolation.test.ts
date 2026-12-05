import { describe, expect, it } from "vitest";
import { formatCacheTags, purgeProjectCache } from "@/lib/cache/cdn";
import {
  assertValidBlobsRegion,
  BlobsScopeError,
  getStoreName,
  InvalidBlobsRegionError,
  resolveBlobsEnvPrefix,
} from "@/lib/storage/blobs";

describe("Isolation Blobs & Cache CDN V1.9", () => {
  it("accepte uniquement la région eu-central-1", () => {
    expect(assertValidBlobsRegion("eu-central-1")).toBe("eu-central-1");
    expect(() => assertValidBlobsRegion("us-east-2")).toThrow(
      InvalidBlobsRegionError,
    );
    expect(() => assertValidBlobsRegion(undefined)).toThrow(
      InvalidBlobsRegionError,
    );
  });

  it("résout les préfixes Blobs en mode fail-closed", () => {
    expect(resolveBlobsEnvPrefix("production", "production")).toBe("prod");
    expect(resolveBlobsEnvPrefix("deploy-preview", "preview")).toBe("preview");
    expect(resolveBlobsEnvPrefix("branch-deploy", "preview")).toBe("preview");
    expect(resolveBlobsEnvPrefix("dev", "dev")).toBe("dev");

    expect(() => resolveBlobsEnvPrefix("deploy-preview", "production")).toThrow(
      BlobsScopeError,
    );
    expect(() => resolveBlobsEnvPrefix("dev", "production")).toThrow(
      BlobsScopeError,
    );
    expect(() => resolveBlobsEnvPrefix(undefined, "production")).toThrow(
      BlobsScopeError,
    );
    expect(() => resolveBlobsEnvPrefix("production", undefined)).toThrow(
      BlobsScopeError,
    );
  });

  it("génère les noms de stores conformes", () => {
    expect(getStoreName("prod", "shop-content")).toBe("spn-prod-shop-content");
    expect(getStoreName("preview", "shop-media")).toBe(
      "spn-preview-shop-media",
    );
    expect(getStoreName("dev", "admin-sessions")).toBe(
      "spn-dev-admin-sessions",
    );
    expect(getStoreName("dev", "auth-ratelimit")).toBe(
      "spn-dev-auth-ratelimit",
    );
  });

  it("préfixe les tags CDN et exige deployAlias hors production", async () => {
    expect(formatCacheTags("preview", ["theme", "products"])).toEqual([
      "preview:theme",
      "preview:products",
    ]);
    await expect(
      purgeProjectCache({ envPrefix: "preview", tags: ["theme"] }),
    ).rejects.toThrow(/deployAlias/);
  });
});
