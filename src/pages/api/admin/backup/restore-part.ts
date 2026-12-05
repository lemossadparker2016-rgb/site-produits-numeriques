import type { APIRoute } from "astro";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { uploadRestorePart } from "@/lib/storage/backup";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const formData = await request.formData();
    const jobId = String(formData.get("jobId") ?? "").trim();
    const partIndex = Number.parseInt(
      String(formData.get("partIndex") ?? "-1"),
      10,
    );
    const expectedSha256 = String(formData.get("sha256") ?? "").trim();
    const chunk = formData.get("chunk");

    if (!jobId || !(chunk instanceof Blob) || !expectedSha256) {
      return jsonResponse(
        {
          error: "invalid_part_payload",
          message: "jobId, partIndex, sha256 et chunk sont obligatoires.",
        },
        400,
      );
    }

    const bytes = new Uint8Array(await chunk.arrayBuffer());
    const job = await uploadRestorePart({
      jobId,
      partIndex,
      bytes,
      expectedSha256,
    });
    return jsonResponse(job);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
