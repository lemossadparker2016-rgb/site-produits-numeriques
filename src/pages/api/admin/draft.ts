import type { APIRoute } from "astro";
import { z } from "zod";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { getChariowConfigStatus } from "@/lib/chariow/links";
import { getDraftState, saveDraft } from "@/lib/storage/repository";
import { StoreSnapshotDataSchema } from "@/lib/validation/schemas";

export const prerender = false;

const SaveDraftBodySchema = z.object({
  expectedRootEtag: z.string().min(1),
  draft: StoreSnapshotDataSchema,
});

export const GET: APIRoute = async () => {
  try {
    const state = await getDraftState();
    return jsonResponse({
      ...state,
      chariowStatus: getChariowConfigStatus(),
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
};

export const PUT: APIRoute = async ({ request }) => {
  try {
    const raw = await request.json();
    const parsed = SaveDraftBodySchema.parse(raw);
    const saved = await saveDraft(parsed.draft, parsed.expectedRootEtag);
    return jsonResponse(saved);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
