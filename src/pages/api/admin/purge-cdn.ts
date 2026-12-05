import type { APIRoute } from "astro";
import {
  handleAdminApiError,
  jsonResponse,
  resolveDeployAlias,
} from "@/lib/admin/api-helpers";
import { purgeProjectCache } from "@/lib/cache/cdn";
import { getCurrentEnvPrefix } from "@/lib/storage/repository";

export const prerender = false;

export const POST: APIRoute = async ({ url }) => {
  try {
    const result = await purgeProjectCache({
      envPrefix: getCurrentEnvPrefix(),
      tags: ["site-global", "theme", "products", "pages"],
      deployAlias: resolveDeployAlias(url),
    });
    return jsonResponse(result, result.ok ? 200 : 502);
  } catch (error) {
    return handleAdminApiError(error);
  }
};
