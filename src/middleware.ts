import { defineMiddleware } from "astro:middleware";
import { verifyCsrfHeader, verifySameOriginRequest } from "@/lib/auth/csrf";
import {
  parseSessionCookieFromRequest,
  readAndValidateAdminSession,
} from "@/lib/auth/session";
import { applySecurityHeaders, isAdminPath } from "@/lib/security/headers";

const PUBLIC_ADMIN_PATHS = new Set(["/admin/login", "/api/admin/login"]);
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function buildJsonError(
  status: number,
  error: string,
  pathname: string,
): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
  });
  applySecurityHeaders(headers, pathname);
  return new Response(JSON.stringify({ error }), { status, headers });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  context.locals.adminSession = null;
  context.locals.sessionToken = null;

  const sessionToken = parseSessionCookieFromRequest(
    context.request,
    context.url,
  );
  if (sessionToken) {
    const session = await readAndValidateAdminSession({
      token: sessionToken,
      userAgent: context.request.headers.get("user-agent"),
    });
    if (session) {
      context.locals.adminSession = {
        email: session.email,
        csrfToken: session.csrfToken,
      };
      context.locals.sessionToken = sessionToken;
    }
  }

  if (isAdminPath(pathname) && !PUBLIC_ADMIN_PATHS.has(pathname)) {
    if (!context.locals.adminSession) {
      if (pathname.startsWith("/api/admin")) {
        return buildJsonError(401, "unauthorized", pathname);
      }
      const redirectResponse = context.redirect("/admin/login", 302);
      applySecurityHeaders(redirectResponse.headers, pathname);
      return redirectResponse;
    }

    if (
      pathname.startsWith("/api/admin") &&
      MUTATING_METHODS.has(context.request.method.toUpperCase())
    ) {
      if (!verifySameOriginRequest(context.request, context.url.origin)) {
        return buildJsonError(403, "invalid_origin", pathname);
      }
      if (
        !verifyCsrfHeader(
          context.request,
          context.locals.adminSession.csrfToken,
        )
      ) {
        return buildJsonError(403, "invalid_csrf_token", pathname);
      }
    }
  }

  const response = await next();
  applySecurityHeaders(response.headers, pathname);
  return response;
});
