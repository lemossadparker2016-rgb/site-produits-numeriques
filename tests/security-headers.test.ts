import { describe, expect, it } from "vitest";
import {
  applySecurityHeaders,
  isAdminPath,
  PUBLIC_CSP_HEADER,
} from "@/lib/security/headers";

describe("En-têtes de sécurité et CSP Option A V1.9", () => {
  it("applique Option A CSP sans unsafe-inline", () => {
    expect(PUBLIC_CSP_HEADER).not.toContain("unsafe-inline");
    expect(PUBLIC_CSP_HEADER).toContain("style-src 'self'");
    expect(PUBLIC_CSP_HEADER).toContain("font-src 'self'");
    expect(PUBLIC_CSP_HEADER).toContain("form-action 'self'");
    expect(PUBLIC_CSP_HEADER).toContain("frame-ancestors 'self'");
  });

  it("protège les routes admin contre indexation et mise en cache", () => {
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/login")).toBe(true);
    expect(isAdminPath("/api/admin/draft")).toBe(true);
    expect(isAdminPath("/catalogue")).toBe(false);

    const publicHeaders = new Headers();
    applySecurityHeaders(publicHeaders, "/");
    expect(publicHeaders.get("Content-Security-Policy")).toBe(
      PUBLIC_CSP_HEADER,
    );
    expect(publicHeaders.get("X-Robots-Tag")).toBeNull();

    const adminHeaders = new Headers();
    applySecurityHeaders(adminHeaders, "/admin/login");
    expect(adminHeaders.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(adminHeaders.get("Cache-Control")).toBe(
      "private, no-store, max-age=0",
    );
    expect(adminHeaders.get("Netlify-CDN-Cache-Control")).toBe("no-store");
  });
});
