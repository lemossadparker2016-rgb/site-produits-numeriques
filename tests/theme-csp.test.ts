import { describe, expect, it } from "vitest";
import {
  buildImmutableMediaBlobKey,
  isAllowedMediaMimeType,
  isValidSha256Hex,
  MEDIA_POLICY,
} from "@/lib/media/policy";
import {
  DEFAULT_THEME_CONFIG,
  renderThemeCss,
  ThemeConfigSchema,
} from "@/styles/theme-defaults";

describe("Thème CSS externe & politique médiathèque V1.9", () => {
  it("valide DEFAULT_THEME_CONFIG et génère /theme.css", () => {
    expect(() => ThemeConfigSchema.parse(DEFAULT_THEME_CONFIG)).not.toThrow();
    const css = renderThemeCss(DEFAULT_THEME_CONFIG);
    expect(css).toContain(":root {");
    expect(css).toContain("--color-bg: #f8fafc;");
    expect(css).toContain("--color-primary: #0f172a;");
    expect(css).toContain("--font-size-base: 16px;");
  });

  it("rejette les couleurs non hexadécimales", () => {
    const invalid = {
      ...DEFAULT_THEME_CONFIG,
      colors: {
        ...DEFAULT_THEME_CONFIG.colors,
        primary: "red; background: url(https://evil.test)",
      },
    };
    expect(() => renderThemeCss(invalid)).toThrow();
  });

  it("applique la politique médiathèque et les clés immuables", () => {
    expect(MEDIA_POLICY.preserveOriginalFormat).toBe(true);
    expect(MEDIA_POLICY.generateOptimizedVariantsWhenPossible).toBe(true);
    expect(MEDIA_POLICY.rejectSvgUploads).toBe(true);

    expect(isAllowedMediaMimeType("image/webp")).toBe(true);
    expect(isAllowedMediaMimeType("image/avif")).toBe(true);
    expect(isAllowedMediaMimeType("image/png")).toBe(true);
    expect(isAllowedMediaMimeType("image/jpeg")).toBe(true);
    expect(isAllowedMediaMimeType("image/svg+xml")).toBe(false);

    const sha = "a".repeat(64);
    expect(isValidSha256Hex(sha)).toBe(true);
    expect(isValidSha256Hex("invalid")).toBe(false);
    expect(buildImmutableMediaBlobKey("hero-01", sha, "webp")).toBe(
      `images/hero-01/${sha}.webp`,
    );
  });
});
