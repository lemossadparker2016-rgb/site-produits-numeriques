import { safeEqualStrings } from "./password";

export function verifySameOriginRequest(
  request: Request,
  expectedOrigin: string,
): boolean {
  const originHeader = request.headers.get("origin");
  if (originHeader) {
    return originHeader === expectedOrigin;
  }
  const refererHeader = request.headers.get("referer");
  if (!refererHeader) {
    return false;
  }
  try {
    return new URL(refererHeader).origin === expectedOrigin;
  } catch {
    return false;
  }
}

export function verifyCsrfHeader(
  request: Request,
  sessionCsrfToken: string,
): boolean {
  const headerToken = request.headers.get("x-csrf-token");
  if (!headerToken || !sessionCsrfToken) {
    return false;
  }
  return safeEqualStrings(headerToken.trim(), sessionCsrfToken.trim());
}
