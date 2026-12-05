import type { APIRoute } from "astro";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { buildBackupArchive } from "@/lib/storage/backup";

export const prerender = false;

const DIRECT_EXPORT_LIMIT_BYTES = 4 * 1024 * 1024;
const PART_CHUNK_SIZE = 3 * 1024 * 1024;

export const GET: APIRoute = async ({ url }) => {
  try {
    const mode = url.searchParams.get("mode") ?? "auto";
    const { archiveBytes, archiveSha256, manifest } =
      await buildBackupArchive();

    if (
      mode === "manifest" ||
      (mode === "auto" && archiveBytes.byteLength > DIRECT_EXPORT_LIMIT_BYTES)
    ) {
      const totalParts = Math.ceil(archiveBytes.byteLength / PART_CHUNK_SIZE);
      return jsonResponse({
        mode: "chunked",
        totalBytes: archiveBytes.byteLength,
        totalParts,
        partSizeBytes: PART_CHUNK_SIZE,
        archiveSha256,
        exportedAt: manifest.exportedAt,
        sourceEnvironment: manifest.sourceEnvironment,
      });
    }

    const body = Buffer.from(archiveBytes);
    const filename = `sauvegarde-spn-${manifest.sourceEnvironment}-${manifest.exportedAt.slice(0, 10)}.zip`;
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Backup-Sha256": archiveSha256,
      },
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
};
