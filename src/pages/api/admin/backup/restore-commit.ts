import type { APIRoute } from "astro";
import { z } from "zod";
import {
  handleAdminApiError,
  jsonResponse,
  resolveDeployAlias,
} from "@/lib/admin/api-helpers";
import { commitRestoreJob } from "@/lib/storage/backup";

export const prerender = false;

const CommitBodySchema = z.object({
  jobId: z.string().min(1),
});

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const raw = await request.json();
    const { jobId } = CommitBodySchema.parse(raw);
    const job = await commitRestoreJob({
      jobId,
      deployAlias: resolveDeployAlias(url),
    });
    return jsonResponse(job);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
