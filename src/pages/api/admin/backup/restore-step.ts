import type { APIRoute } from "astro";
import { z } from "zod";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { processRestoreStep } from "@/lib/storage/backup";

export const prerender = false;

const StepBodySchema = z.object({
  jobId: z.string().min(1),
  batchSize: z.number().int().min(1).max(100).optional(),
});

export const POST: APIRoute = async ({ request }) => {
  try {
    const raw = await request.json();
    const { jobId, batchSize } = StepBodySchema.parse(raw);
    const job = await processRestoreStep({ jobId, batchSize });
    return jsonResponse(job);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
