import type { APIRoute } from "astro";
import { z } from "zod";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { initRestoreJob } from "@/lib/storage/backup";

export const prerender = false;

const InitBodySchema = z.object({
  expectedParts: z.number().int().min(1).max(40),
  totalBytes: z
    .number()
    .int()
    .min(1)
    .max(50 * 1024 * 1024),
});

export const POST: APIRoute = async ({ request }) => {
  try {
    const raw = await request.json();
    const { expectedParts, totalBytes } = InitBodySchema.parse(raw);
    const job = await initRestoreJob({ expectedParts, totalBytes });
    return jsonResponse(job, 201);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
