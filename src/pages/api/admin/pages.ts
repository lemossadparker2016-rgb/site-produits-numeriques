import type { APIRoute } from "astro";
import { z } from "zod";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { getDraftState, saveDraft } from "@/lib/storage/repository";
import { EditorialPageSchema } from "@/lib/validation/schemas";

export const prerender = false;

const SavePagesBodySchema = z.object({
  expectedRootEtag: z.string().min(1),
  pages: z.object({
    "a-propos": EditorialPageSchema,
    contact: EditorialPageSchema,
    faq: EditorialPageSchema,
    "mentions-legales": EditorialPageSchema,
    "politique-de-confidentialite": EditorialPageSchema,
    cgv: EditorialPageSchema,
  }),
});

export const GET: APIRoute = async () => {
  try {
    const { draft, etag } = await getDraftState();
    return jsonResponse({ pages: draft.pages, etag });
  } catch (error) {
    return handleAdminApiError(error);
  }
};

export const PUT: APIRoute = async ({ request }) => {
  try {
    const raw = await request.json();
    const { expectedRootEtag, pages } = SavePagesBodySchema.parse(raw);
    const { draft } = await getDraftState();
    const saved = await saveDraft({ ...draft, pages }, expectedRootEtag);
    return jsonResponse(saved);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
