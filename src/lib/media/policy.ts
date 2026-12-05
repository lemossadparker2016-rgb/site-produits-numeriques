export const ALLOWED_MEDIA_EXTENSIONS = [
  "webp",
  "avif",
  "png",
  "jpeg",
] as const;
export type AllowedMediaExtension = (typeof ALLOWED_MEDIA_EXTENSIONS)[number];

export const ALLOWED_MEDIA_MIME_TYPES = [
  "image/webp",
  "image/avif",
  "image/png",
  "image/jpeg",
] as const;
export type AllowedMediaMimeType = (typeof ALLOWED_MEDIA_MIME_TYPES)[number];

export const MEDIA_MIME_BY_EXTENSION: Record<
  AllowedMediaExtension,
  AllowedMediaMimeType
> = {
  webp: "image/webp",
  avif: "image/avif",
  png: "image/png",
  jpeg: "image/jpeg",
};

export const MAX_MEDIA_SIZE_BYTES = 2 * 1024 * 1024;
export const MAX_MEDIA_DIMENSION_PX = 2560;

/**
 * Politique V1.9 : conservation des formats originaux autorisés et des formats
 * optimisés lorsque possible, avec rejet strict du SVG et clés immuables versionnées.
 */
export const MEDIA_POLICY = {
  preserveOriginalFormat: true,
  generateOptimizedVariantsWhenPossible: true,
  rejectSvgUploads: true,
} as const;

const SHA256_HEX_REGEX = /^[a-f0-9]{64}$/;
const MEDIA_ID_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;

export function isValidSha256Hex(value: string): boolean {
  return SHA256_HEX_REGEX.test(value);
}

export function isAllowedMediaMimeType(
  value: string,
): value is AllowedMediaMimeType {
  return (ALLOWED_MEDIA_MIME_TYPES as readonly string[]).includes(value);
}

export function buildImmutableMediaBlobKey(
  mediaId: string,
  sha256: string,
  extension: AllowedMediaExtension,
): string {
  if (!MEDIA_ID_REGEX.test(mediaId)) {
    throw new Error("Identifiant média invalide.");
  }
  if (!isValidSha256Hex(sha256)) {
    throw new Error("Empreinte SHA-256 invalide.");
  }
  return `images/${mediaId}/${sha256}.${extension}`;
}
