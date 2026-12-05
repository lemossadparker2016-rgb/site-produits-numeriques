import type { APIRoute } from "astro";
import { DEFAULT_THEME_CONFIG, renderThemeCss } from "@/styles/theme-defaults";

export const prerender = false;

export const GET: APIRoute = () => {
  const css = renderThemeCss(DEFAULT_THEME_CONFIG);
  const envPrefix =
    typeof __BUILD_DEPLOY_CONTEXT__ !== "undefined" &&
    __BUILD_DEPLOY_CONTEXT__ === "production"
      ? "prod"
      : typeof __BUILD_DEPLOY_CONTEXT__ !== "undefined" &&
          (__BUILD_DEPLOY_CONTEXT__ === "deploy-preview" ||
            __BUILD_DEPLOY_CONTEXT__ === "branch-deploy")
        ? "preview"
        : "dev";

  return new Response(css, {
    status: 200,
    headers: {
      "Content-Type": "text/css; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Netlify-CDN-Cache-Control":
        "public, max-age=3600, stale-while-revalidate=60",
      "Netlify-Cache-Tag": `${envPrefix}:theme`,
    },
  });
};
