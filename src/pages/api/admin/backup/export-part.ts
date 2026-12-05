import type { APIRoute } from "astro";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { buildBackupArchive } from "@/lib/storage/backup";

export const prerender = false;

const PART_CHUNK_SIZE = 3 * 1024 * 1024;

export const GET: APIRoute = async ({ url }) => {
  try {
    const partIndex = Number.parseInt(url.searchParams.get("part") ?? "-1", 10);
    const { archiveBytes, archiveSha256 } = await buildBackupArchive();
    const totalParts = Math.ceil(archiveBytes.byteLength / PART_CHUNK_SIZE);
    if (
      !Number.isInteger(partIndex) ||
      partIndex < 0 ||
      partIndex >= totalParts
    ) {
      return jsonResponse(
        { error: "invalid_part", message: "Indice de partie invalide." },
        400,
      );
    }

    const start = partIndex * PART_CHUNK_SIZE;
    const end = Math.min(archiveBytes.byteLength, start + PART_CHUNK_SIZE);
    const chunk = Buffer.from(archiveBytes.subarray(start, end));

    return new Response(chunk, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Backup-Sha256": archiveSha256,
        "X-Backup-Part-Index": String(partIndex),
        "X-Backup-Total-Parts": String(totalParts),
      },
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
};
