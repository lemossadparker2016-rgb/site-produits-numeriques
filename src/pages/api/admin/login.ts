import type { APIRoute } from "astro";
import { z } from "zod";
import { jsonResponse } from "@/lib/admin/api-helpers";
import { verifySameOriginRequest } from "@/lib/auth/csrf";
import {
  isAdminAuthConfigured,
  verifyAdminCredentials,
} from "@/lib/auth/password";
import {
  checkLoginRateLimit,
  extractClientIp,
  recordLoginFailure,
  resetLoginRateLimit,
} from "@/lib/auth/rate-limit";
import {
  buildSessionSetCookieHeader,
  createAdminSession,
} from "@/lib/auth/session";

export const prerender = false;

const LoginPayloadSchema = z.object({
  email: z.email().max(180),
  password: z.string().min(1).max(300),
});

export const POST: APIRoute = async ({ request, url }) => {
  if (!verifySameOriginRequest(request, url.origin)) {
    return jsonResponse(
      { error: "invalid_origin", message: "Origine de requête non autorisée." },
      403,
    );
  }

  if (!isAdminAuthConfigured()) {
    return jsonResponse(
      {
        error: "auth_not_configured",
        message:
          "Les variables ADMIN_EMAIL et ADMIN_PASSWORD_HASH ne sont pas configurées sur cet environnement.",
      },
      503,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(
      { error: "invalid_json", message: "Corps JSON invalide." },
      400,
    );
  }

  const parsed = LoginPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: "invalid_credentials", message: "Identifiants invalides." },
      400,
    );
  }

  const ip = extractClientIp(request);
  const { email, password } = parsed.data;
  const limitStatus = await checkLoginRateLimit({ ip, email });
  if (!limitStatus.allowed) {
    return new Response(
      JSON.stringify({
        error: "rate_limited",
        message:
          "Trop de tentatives infructueuses. Réessayez dans quelques minutes.",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Retry-After": String(limitStatus.retryAfterSeconds),
        },
      },
    );
  }

  const ok = await verifyAdminCredentials(email, password);
  if (!ok) {
    const res = await recordLoginFailure({ ip, email });
    return jsonResponse(
      {
        error: res.locked ? "rate_limited" : "invalid_credentials",
        message: res.locked
          ? "Trop de tentatives infructueuses. Compte temporairement verrouillé (15 min)."
          : "Adresse e-mail ou mot de passe incorrect.",
      },
      res.locked ? 429 : 401,
    );
  }

  await resetLoginRateLimit({ ip, email });
  const { token, session } = await createAdminSession({
    email: email.trim().toLowerCase(),
    userAgent: request.headers.get("user-agent"),
  });

  return new Response(
    JSON.stringify({
      ok: true,
      email: session.email,
      csrfToken: session.csrfToken,
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Set-Cookie": buildSessionSetCookieHeader(url, token),
      },
    },
  );
};
