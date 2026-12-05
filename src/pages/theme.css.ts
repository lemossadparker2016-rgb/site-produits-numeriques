import type { APIRoute } from "astro";
import { applyPublicCacheHeaders } from "@/lib/cache/cdn";
import { getDraftState, getPublishedState } from "@/lib/storage/repository";
import { DEFAULT_THEME_CONFIG, renderThemeCss } from "@/styles/theme-defaults";

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const isPreview =
    url.searchParams.get("preview") === "1" && Boolean(locals.adminSession);

  let css: string;
  try {
    if (isPreview) {
      const { draft } = await getDraftState();
      css = renderThemeCss(draft.theme);
    } else {
      const { snapshot } = await getPublishedState();
      css = renderThemeCss(snapshot.theme);
    }
  } catch {
    css = renderThemeCss(DEFAULT_THEME_CONFIG);
  }

  const headers = new Headers({
    "Content-Type": "text/css; charset=utf-8",
  });
  if (isPreview) {
    headers.set("Cache-Control", "private, no-store, max-age=0");
    headers.set("Netlify-CDN-Cache-Control", "no-store");
  } else {
    applyPublicCacheHeaders(headers, ["site-global", "theme"]);
  }

  return new Response(css, { status: 200, headers });
};
