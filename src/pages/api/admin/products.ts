import type { APIRoute } from "astro";
import { z } from "zod";
import { handleAdminApiError, jsonResponse } from "@/lib/admin/api-helpers";
import { getDraftState, saveDraft } from "@/lib/storage/repository";
import {
  ProductSchema,
  validateProductRuntime,
} from "@/lib/validation/schemas";

export const prerender = false;

const SaveProductsBodySchema = z.object({
  expectedRootEtag: z.string().min(1),
  products: z.array(ProductSchema).max(500),
});

export const GET: APIRoute = async () => {
  try {
    const { draft, etag } = await getDraftState();
    return jsonResponse({ products: draft.products, etag });
  } catch (error) {
    return handleAdminApiError(error);
  }
};

export const PUT: APIRoute = async ({ request }) => {
  try {
    const raw = await request.json();
    const { expectedRootEtag, products } = SaveProductsBodySchema.parse(raw);
    const { draft } = await getDraftState();

    const activeCatIds = draft.categories
      .filter((c) => c.isActive)
      .map((c) => c.id);
    const errors: string[] = [];
    for (const product of products) {
      const check = validateProductRuntime(product, {
        requireActiveCategoryIn:
          product.status === "published" ? activeCatIds : undefined,
      });
      if (!check.ok) {
        errors.push(...check.errors);
      }
    }
    if (errors.length > 0) {
      return jsonResponse(
        { error: "validation_error", message: errors[0], details: errors },
        400,
      );
    }

    const saved = await saveDraft({ ...draft, products }, expectedRootEtag);
    return jsonResponse(saved);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
