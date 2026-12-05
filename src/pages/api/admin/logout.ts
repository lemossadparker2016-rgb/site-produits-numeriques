import type { APIRoute } from "astro";
import {
  buildClearSessionCookieHeader,
  revokeAdminSession,
} from "@/lib/auth/session";

export const prerender = false;

export const POST: APIRoute = async ({ locals, url }) => {
  if (locals.sessionToken) {
    await revokeAdminSession(locals.sessionToken);
  }
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Set-Cookie": buildClearSessionCookieHeader(url),
    },
  });
};
