import type { APIRoute } from "astro";
import { resolveSiteOrigin } from "@/lib/seo/meta";

export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  const origin = resolveSiteOrigin(url);
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin/",
    "Disallow: /api/admin/",
    `Sitemap: ${new URL("/sitemap.xml", origin).toString()}`,
    "",
  ].join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
};
