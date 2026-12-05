import type { APIRoute } from "astro";
import { applyPublicCacheHeaders } from "@/lib/cache/cdn";
import { resolveSiteOrigin } from "@/lib/seo/meta";
import { getPublishedState } from "@/lib/storage/repository";

export const prerender = false;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const GET: APIRoute = async ({ url }) => {
  const origin = resolveSiteOrigin(url);
  const { snapshot } = await getPublishedState();

  const urls: Array<{ loc: string; lastmod: string }> = [
    { loc: "/", lastmod: snapshot.updatedAt },
    { loc: "/catalogue", lastmod: snapshot.updatedAt },
    { loc: "/a-propos", lastmod: snapshot.pages["a-propos"].updatedAt },
    { loc: "/contact", lastmod: snapshot.pages.contact.updatedAt },
    { loc: "/faq", lastmod: snapshot.pages.faq.updatedAt },
    {
      loc: "/mentions-legales",
      lastmod: snapshot.pages["mentions-legales"].updatedAt,
    },
    {
      loc: "/politique-de-confidentialite",
      lastmod: snapshot.pages["politique-de-confidentialite"].updatedAt,
    },
    { loc: "/cgv", lastmod: snapshot.pages.cgv.updatedAt },
  ];

  for (const cat of snapshot.categories.filter((c) => c.isActive)) {
    urls.push({ loc: `/categories/${cat.slug}`, lastmod: cat.updatedAt });
  }
  for (const prod of snapshot.products.filter(
    (p) => p.status === "published",
  )) {
    urls.push({ loc: `/produits/${prod.slug}`, lastmod: prod.updatedAt });
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (entry) =>
        `  <url><loc>${escapeXml(new URL(entry.loc, origin).toString())}</loc><lastmod>${escapeXml(entry.lastmod)}</lastmod></url>`,
    ),
    "</urlset>",
    "",
  ].join("\n");

  const headers = new Headers({
    "Content-Type": "application/xml; charset=utf-8",
  });
  applyPublicCacheHeaders(headers, ["site-global", "products", "pages"]);
  return new Response(xml, { status: 200, headers });
};
