import { defineMiddleware } from "astro:middleware";
import { applySecurityHeaders, isAdminPath } from "@/lib/security/headers";

const PUBLIC_ADMIN_PATHS = new Set(["/admin/login", "/api/admin/login"]);

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  if (isAdminPath(pathname) && !PUBLIC_ADMIN_PATHS.has(pathname)) {
    if (pathname.startsWith("/api/admin")) {
      const headers = new Headers({
        "Content-Type": "application/json; charset=utf-8",
      });
      applySecurityHeaders(headers, pathname);
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers,
      });
    }

    const redirectResponse = context.redirect("/admin/login", 302);
    applySecurityHeaders(redirectResponse.headers, pathname);
    return redirectResponse;
  }

  const response = await next();
  applySecurityHeaders(response.headers, pathname);
  return response;
});
