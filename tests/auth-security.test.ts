import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { verifyCsrfHeader, verifySameOriginRequest } from "@/lib/auth/csrf";
import {
  hashPasswordScrypt,
  isAdminAuthConfigured,
  verifyAdminCredentials,
} from "@/lib/auth/password";
import {
  checkLoginRateLimit,
  MAX_LOGIN_FAILURES,
  recordLoginFailure,
  resetLoginRateLimit,
} from "@/lib/auth/rate-limit";
import {
  createAdminSession,
  INACTIVITY_TIMEOUT_MS,
  readAndValidateAdminSession,
  revokeAdminSession,
} from "@/lib/auth/session";

describe("Authentification, sessions, CSRF & rate-limit V1.9", () => {
  let tempBlobsDir = "";

  beforeEach(() => {
    tempBlobsDir = mkdtempSync(join(tmpdir(), "spn-auth-test-"));
    process.env.SPN_LOCAL_BLOBS_DIR = tempBlobsDir;
    process.env.BLOBS_ENV_SCOPE = "dev";
    process.env.BLOBS_REGION = "eu-central-1";
  });

  afterEach(() => {
    delete process.env.SPN_LOCAL_BLOBS_DIR;
    rmSync(tempBlobsDir, { recursive: true, force: true });
  });

  it("vérifie les mots de passe scrypt en temps constant et rejette les placeholders", async () => {
    expect(
      isAdminAuthConfigured({
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD_HASH:
          "scrypt$16384$8$1$REPLACE_WITH_SALT$REPLACE_WITH_HASH",
      }),
    ).toBe(false);

    const hash = hashPasswordScrypt("MotDePasseTresRobuste123456!");
    expect(
      isAdminAuthConfigured({
        ADMIN_EMAIL: "owner@boutique.fr",
        ADMIN_PASSWORD_HASH: hash,
      }),
    ).toBe(true);

    expect(
      await verifyAdminCredentials(
        "owner@boutique.fr",
        "MotDePasseTresRobuste123456!",
        {
          configuredEmail: "owner@boutique.fr",
          configuredPasswordHash: hash,
          failureDelayMs: 0,
        },
      ),
    ).toBe(true);

    expect(
      await verifyAdminCredentials("owner@boutique.fr", "mauvais", {
        configuredEmail: "owner@boutique.fr",
        configuredPasswordHash: hash,
        failureDelayMs: 0,
      }),
    ).toBe(false);
  });

  it("gère les sessions opaques, expiration d'inactivité et révocation", async () => {
    const t0 = new Date("2026-12-05T10:00:00.000Z");
    const { token, session } = await createAdminSession({
      email: "owner@boutique.fr",
      userAgent: "TestAgent/1.0",
      now: t0,
    });

    const valid = await readAndValidateAdminSession({
      token,
      userAgent: "TestAgent/1.0",
      now: new Date(t0.getTime() + 60_000),
    });
    expect(valid?.email).toBe("owner@boutique.fr");
    expect(valid?.csrfToken).toBe(session.csrfToken);

    const expired = await readAndValidateAdminSession({
      token,
      userAgent: "TestAgent/1.0",
      now: new Date(t0.getTime() + INACTIVITY_TIMEOUT_MS + 1000),
    });
    expect(expired).toBeNull();

    const { token: token2 } = await createAdminSession({
      email: "owner@boutique.fr",
      userAgent: "TestAgent/1.0",
      now: t0,
    });
    await revokeAdminSession(token2);
    expect(
      await readAndValidateAdminSession({
        token: token2,
        userAgent: "TestAgent/1.0",
        now: t0,
      }),
    ).toBeNull();
  });

  it("contrôle Origin/Referer et jeton CSRF", () => {
    const reqOk = new Request("https://boutique.test/api/admin/draft", {
      method: "PUT",
      headers: {
        Origin: "https://boutique.test",
        "X-CSRF-Token": "secret-csrf-123",
      },
    });
    expect(verifySameOriginRequest(reqOk, "https://boutique.test")).toBe(true);
    expect(verifyCsrfHeader(reqOk, "secret-csrf-123")).toBe(true);

    const reqEvil = new Request("https://boutique.test/api/admin/draft", {
      method: "PUT",
      headers: {
        Origin: "https://evil.test",
        "X-CSRF-Token": "wrong",
      },
    });
    expect(verifySameOriginRequest(reqEvil, "https://boutique.test")).toBe(
      false,
    );
    expect(verifyCsrfHeader(reqEvil, "secret-csrf-123")).toBe(false);
  });

  it("verrouille après 5 tentatives infructueuses puis réinitialise", async () => {
    const now = new Date("2026-12-05T12:00:00.000Z");
    for (let i = 0; i < MAX_LOGIN_FAILURES; i += 1) {
      await recordLoginFailure({ ip: "203.0.113.10", email: "a@b.fr", now });
    }
    const blocked = await checkLoginRateLimit({
      ip: "203.0.113.10",
      email: "a@b.fr",
      now,
    });
    expect(blocked.allowed).toBe(false);

    await resetLoginRateLimit({ ip: "203.0.113.10", email: "a@b.fr" });
    const unblocked = await checkLoginRateLimit({
      ip: "203.0.113.10",
      email: "a@b.fr",
      now,
    });
    expect(unblocked.allowed).toBe(true);
  });
});
