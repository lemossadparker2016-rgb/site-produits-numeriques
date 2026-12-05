import { createHash } from "node:crypto";
import {
  buildImmutableMediaBlobKey,
  MAX_MEDIA_DIMENSION_PX,
  MAX_MEDIA_SIZE_BYTES,
  MEDIA_MIME_BY_EXTENSION,
  type AllowedMediaExtension,
  type AllowedMediaMimeType,
} from "./policy";

export interface InspectedImage {
  extension: AllowedMediaExtension;
  mimeType: AllowedMediaMimeType;
  width: number;
  height: number;
  sizeBytes: number;
  sha256: string;
  blobKey?: string;
}

export class MediaValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaValidationError";
  }
}

function hasPrefix(bytes: Uint8Array, prefix: number[], offset = 0): boolean {
  if (bytes.length < offset + prefix.length) return false;
  for (let i = 0; i < prefix.length; i += 1) {
    if (bytes[offset + i] !== prefix[i]) return false;
  }
  return true;
}

function asciiAt(bytes: Uint8Array, start: number, end: number): string {
  if (bytes.length < end) return "";
  return Buffer.from(bytes.subarray(start, end)).toString("ascii");
}

function looksLikeTextOrSvg(bytes: Uint8Array): boolean {
  const sample = Buffer.from(
    bytes.subarray(0, Math.min(bytes.length, 512)),
  ).toString("utf8");
  const trimmed = sample.trimStart().toLowerCase();
  return (
    trimmed.startsWith("<svg") ||
    trimmed.startsWith("<?xml") ||
    trimmed.startsWith("<!doctype") ||
    trimmed.startsWith("<html") ||
    trimmed.startsWith("<script")
  );
}

function parsePngDimensions(bytes: Uint8Array): {
  width: number;
  height: number;
} {
  if (bytes.length < 24 || asciiAt(bytes, 12, 16) !== "IHDR") {
    throw new MediaValidationError("Fichier PNG invalide (IHDR absent).");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
  };
}

function parseJpegDimensions(bytes: Uint8Array): {
  width: number;
  height: number;
} {
  let offset = 2;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1];
    // Standalone markers without length
    if (
      marker === 0xd8 ||
      marker === 0xd9 ||
      marker === 0x00 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      offset += 2;
      continue;
    }
    if (offset + 4 > bytes.length) break;
    const segmentLength = view.getUint16(offset + 2, false);
    if (segmentLength < 2) break;
    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && offset + 9 <= bytes.length) {
      return {
        height: view.getUint16(offset + 5, false),
        width: view.getUint16(offset + 7, false),
      };
    }
    offset += 2 + segmentLength;
  }
  throw new MediaValidationError("Dimensions JPEG introuvables.");
}

function parseWebpDimensions(bytes: Uint8Array): {
  width: number;
  height: number;
} {
  if (bytes.length < 30) {
    throw new MediaValidationError("Fichier WebP tronqué.");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunk = asciiAt(bytes, 12, 16);
  if (chunk === "VP8X") {
    const widthMinusOne = bytes[24] | (bytes[25] << 8) | (bytes[26] << 16);
    const heightMinusOne = bytes[27] | (bytes[28] << 8) | (bytes[29] << 16);
    return { width: widthMinusOne + 1, height: heightMinusOne + 1 };
  }
  if (chunk === "VP8 " && bytes.length >= 30) {
    return {
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    };
  }
  if (chunk === "VP8L" && bytes.length >= 25) {
    const bits = view.getUint32(21, true);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  throw new MediaValidationError("En-tête WebP non reconnu.");
}

function parseAvifDimensions(bytes: Uint8Array): {
  width: number;
  height: number;
} {
  // Scan ISOBMFF boxes for 'ispe' (Image Spatial Extents)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 0; i + 20 <= bytes.length; i += 1) {
    if (
      bytes[i] === 0x69 &&
      bytes[i + 1] === 0x73 &&
      bytes[i + 2] === 0x70 &&
      bytes[i + 3] === 0x65
    ) {
      // Box header is 4 bytes size before 'ispe', then 4 bytes version/flags, then width (4B), height (4B)
      if (i >= 4 && i + 16 <= bytes.length) {
        const boxSize = view.getUint32(i - 4, false);
        if (boxSize === 20) {
          const width = view.getUint32(i + 8, false);
          const height = view.getUint32(i + 12, false);
          if (width > 0 && height > 0) {
            return { width, height };
          }
        }
      }
    }
  }
  throw new MediaValidationError(
    "Dimensions AVIF introuvables (boîte ispe absente).",
  );
}

export function inspectImageBinary(
  bytes: Uint8Array,
  mediaId?: string,
): InspectedImage {
  if (bytes.byteLength === 0) {
    throw new MediaValidationError("Le fichier image est vide.");
  }
  if (bytes.byteLength > MAX_MEDIA_SIZE_BYTES) {
    throw new MediaValidationError(
      `Taille d'image excessive (${bytes.byteLength} octets). Plafond : ${MAX_MEDIA_SIZE_BYTES} octets (2 Mo).`,
    );
  }
  if (looksLikeTextOrSvg(bytes)) {
    throw new MediaValidationError(
      "Les fichiers SVG, HTML ou scripts sont strictement interdits à l'importation.",
    );
  }

  let extension: AllowedMediaExtension | null = null;
  let dimensions: { width: number; height: number } | null = null;

  if (hasPrefix(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    extension = "png";
    dimensions = parsePngDimensions(bytes);
  } else if (hasPrefix(bytes, [0xff, 0xd8, 0xff])) {
    extension = "jpeg";
    dimensions = parseJpegDimensions(bytes);
  } else if (
    asciiAt(bytes, 0, 4) === "RIFF" &&
    asciiAt(bytes, 8, 12) === "WEBP"
  ) {
    extension = "webp";
    dimensions = parseWebpDimensions(bytes);
  } else if (
    asciiAt(bytes, 4, 8) === "ftyp" &&
    (asciiAt(bytes, 8, 12) === "avif" || asciiAt(bytes, 8, 12) === "avis")
  ) {
    extension = "avif";
    dimensions = parseAvifDimensions(bytes);
  }

  if (!extension || !dimensions) {
    throw new MediaValidationError(
      "Format d'image non autorisé ou signature binaire invalide. Formats acceptés : WebP, AVIF, PNG, JPEG.",
    );
  }

  if (
    dimensions.width < 1 ||
    dimensions.height < 1 ||
    dimensions.width > MAX_MEDIA_DIMENSION_PX ||
    dimensions.height > MAX_MEDIA_DIMENSION_PX
  ) {
    throw new MediaValidationError(
      `Dimensions d'image hors limites (${dimensions.width}x${dimensions.height}). Maximum autorisé : ${MAX_MEDIA_DIMENSION_PX}x${MAX_MEDIA_DIMENSION_PX} px.`,
    );
  }

  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const mimeType = MEDIA_MIME_BY_EXTENSION[extension];

  return {
    extension,
    mimeType,
    width: dimensions.width,
    height: dimensions.height,
    sizeBytes: bytes.byteLength,
    sha256,
    ...(mediaId
      ? { blobKey: buildImmutableMediaBlobKey(mediaId, sha256, extension) }
      : {}),
  };
}
