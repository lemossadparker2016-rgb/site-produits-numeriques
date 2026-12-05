import type { APIRoute } from "astro";
import { z } from "zod";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { getDraftState, saveDraft } from "@/lib/storage/repository";
import { SiteSettingsSchema } from "@/lib/validation/schemas";

export const prerender = false;

const SaveSettingsBodySchema = z.object({
  expectedRootEtag: z.string().min(1),
  settings: SiteSettingsSchema,
});

export const GET: APIRoute = async () => {
  try {
    const { draft, etag } = await getDraftState();
    return jsonResponse({ settings: draft.settings, etag });
  } catch (error) {
    return handleAdminApiError(error);
  }
};

export const PUT: APIRoute = async ({ request }) => {
  try {
    const raw = await request.json();
    const { expectedRootEtag, settings } = SaveSettingsBodySchema.parse(raw);
    const { draft } = await getDraftState();
    const saved = await saveDraft({ ...draft, settings }, expectedRootEtag);
    return jsonResponse(saved);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
