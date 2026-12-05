import type { APIRoute } from "astro";
import { z } from "zod";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { getDraftState, saveDraft } from "@/lib/storage/repository";
import { CategorySchema } from "@/lib/validation/schemas";

export const prerender = false;

const SaveCategoriesBodySchema = z.object({
  expectedRootEtag: z.string().min(1),
  categories: z.array(CategorySchema).max(100),
});

export const GET: APIRoute = async () => {
  try {
    const { draft, etag } = await getDraftState();
    return jsonResponse({ categories: draft.categories, etag });
  } catch (error) {
    return handleAdminApiError(error);
  }
};

export const PUT: APIRoute = async ({ request }) => {
  try {
    const raw = await request.json();
    const { expectedRootEtag, categories } =
      SaveCategoriesBodySchema.parse(raw);
    const { draft } = await getDraftState();
    const saved = await saveDraft({ ...draft, categories }, expectedRootEtag);
    return jsonResponse(saved);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
