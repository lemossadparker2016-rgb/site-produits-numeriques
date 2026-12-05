import type { APIRoute } from "astro";
import { z } from "zod";
import {
  handleAdminApiError,
  jsonResponse,
  resolveDeployAlias,
} from "@/lib/admin/api-helpers";
import { rollbackToSnapshot } from "@/lib/storage/repository";

export const prerender = false;

const RollbackBodySchema = z.object({
  expectedRootEtag: z.string().min(1),
  snapshotId: z.string().min(1),
});

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const raw = await request.json();
    const { expectedRootEtag, snapshotId } = RollbackBodySchema.parse(raw);
    const result = await rollbackToSnapshot(
      snapshotId,
      expectedRootEtag,
      resolveDeployAlias(url),
    );
    return jsonResponse(result);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
