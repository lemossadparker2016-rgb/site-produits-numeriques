import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const DUMMY_SALT = Buffer.from("00112233445566778899aabbccddeeff", "hex");
const DUMMY_DERIVED = scryptSync(
  "dummy-constant-time-password",
  DUMMY_SALT,
  64,
  {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  },
);

function decodeEncodedSegment(segment: string): Buffer {
  if (/^[a-f0-9]+$/i.test(segment) && segment.length % 2 === 0) {
    return Buffer.from(segment, "hex");
  }
  return Buffer.from(segment, "base64");
}

export function hashPasswordScrypt(password: string): string {
  const salt = randomBytes(16);
  const N = 16384;
  const r = 8;
  const p = 1;
  const derived = scryptSync(password, salt, 64, {
    N,
    r,
    p,
    maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$${N}$${r}$${p}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export function verifyPasswordScrypt(
  password: string,
  encodedHash: string,
): boolean {
  if (!encodedHash || encodedHash.includes("REPLACE_WITH_")) {
    scryptSync(password, DUMMY_SALT, 64, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    });
    return false;
  }

  const parts = encodedHash.trim().split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    scryptSync(password, DUMMY_SALT, 64, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    });
    return false;
  }

  const N = Number.parseInt(parts[1], 10);
  const r = Number.parseInt(parts[2], 10);
  const p = Number.parseInt(parts[3], 10);
  if (
    !Number.isInteger(N) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    N < 1024 ||
    N > 131072 ||
    r < 1 ||
    p < 1
  ) {
    return false;
  }

  const salt = decodeEncodedSegment(parts[4]);
  const expected = decodeEncodedSegment(parts[5]);
  if (salt.length < 8 || expected.length < 16) {
    return false;
  }

  const derived = scryptSync(password, salt, expected.length, {
    N,
    r,
    p,
    maxmem: 64 * 1024 * 1024,
  });
  return timingSafeEqual(derived, expected);
}

export function isAdminAuthConfigured(env?: {
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD_HASH?: string;
}): boolean {
  const email = (env?.ADMIN_EMAIL ?? process.env.ADMIN_EMAIL ?? "").trim();
  const hash = (
    env?.ADMIN_PASSWORD_HASH ??
    process.env.ADMIN_PASSWORD_HASH ??
    ""
  ).trim();
  return (
    Boolean(email) &&
    Boolean(hash) &&
    !email.includes("example.com") &&
    !hash.includes("REPLACE_WITH_")
  );
}

export function safeEqualStrings(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export async function verifyAdminCredentials(
  emailInput: string,
  passwordInput: string,
  options?: {
    configuredEmail?: string;
    configuredPasswordHash?: string;
    failureDelayMs?: number;
  },
): Promise<boolean> {
  const start = Date.now();
  const configuredEmail = (
    options?.configuredEmail ??
    process.env.ADMIN_EMAIL ??
    ""
  )
    .trim()
    .toLowerCase();
  const configuredHash = (
    options?.configuredPasswordHash ??
    process.env.ADMIN_PASSWORD_HASH ??
    ""
  ).trim();

  const normalizedInputEmail = emailInput.trim().toLowerCase();
  const emailMatches =
    Boolean(configuredEmail) &&
    safeEqualStrings(normalizedInputEmail, configuredEmail);

  let passwordMatches: boolean;
  if (
    emailMatches &&
    configuredHash &&
    !configuredHash.includes("REPLACE_WITH_")
  ) {
    passwordMatches = verifyPasswordScrypt(passwordInput, configuredHash);
  } else {
    // Exécution scrypt factice à temps constant pour masquer l'existence de l'e-mail
    const fakeDerived = scryptSync(passwordInput, DUMMY_SALT, 64, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    });
    timingSafeEqual(fakeDerived, DUMMY_DERIVED);
    passwordMatches = false;
  }

  const ok = emailMatches && passwordMatches;
  if (!ok) {
    const targetDelay = options?.failureDelayMs ?? 400;
    const elapsed = Date.now() - start;
    if (elapsed < targetDelay) {
      await new Promise((resolve) =>
        setTimeout(resolve, targetDelay - elapsed),
      );
    }
  }
  return ok;
}
