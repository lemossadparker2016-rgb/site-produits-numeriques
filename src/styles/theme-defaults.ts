import { z } from "zod";

const HexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const ThemeConfigSchema = z.object({
  schemaVersion: z.literal(1),
  colors: z.object({
    background: HexColorSchema,
    surface: HexColorSchema,
    text: HexColorSchema,
    mutedText: HexColorSchema,
    primary: HexColorSchema,
    primaryText: HexColorSchema,
    accent: HexColorSchema,
    border: HexColorSchema,
  }),
  typography: z.object({
    headingFont: z.enum(["system-sans", "inter", "lora", "plus-jakarta"]),
    bodyFont: z.enum(["system-sans", "inter", "source-sans"]),
    baseSizePx: z.union([z.literal(15), z.literal(16), z.literal(17)]),
  }),
  layout: z.object({
    borderRadius: z.enum(["none", "sm", "md", "lg"]),
    containerWidth: z.enum(["normal", "wide"]),
    sectionSpacing: z.enum(["compact", "normal", "airy"]),
  }),
  updatedAt: z.string(),
});

export type ThemeConfig = z.infer<typeof ThemeConfigSchema>;

const FONT_STACKS: Record<
  | ThemeConfig["typography"]["headingFont"]
  | ThemeConfig["typography"]["bodyFont"],
  string
> = {
  "system-sans": 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  inter: '"Inter", system-ui, -apple-system, sans-serif',
  lora: '"Lora", Georgia, Cambria, serif',
  "plus-jakarta": '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  "source-sans": '"Source Sans 3", system-ui, -apple-system, sans-serif',
};

const RADIUS_VALUES: Record<ThemeConfig["layout"]["borderRadius"], string> = {
  none: "0px",
  sm: "0.25rem",
  md: "0.5rem",
  lg: "0.75rem",
};

const CONTAINER_WIDTH_VALUES: Record<
  ThemeConfig["layout"]["containerWidth"],
  string
> = {
  normal: "68rem",
  wide: "80rem",
};

const SECTION_SPACING_VALUES: Record<
  ThemeConfig["layout"]["sectionSpacing"],
  string
> = {
  compact: "2.5rem",
  normal: "4rem",
  airy: "5.5rem",
};

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  schemaVersion: 1,
  colors: {
    background: "#f8fafc",
    surface: "#ffffff",
    text: "#0f172a",
    mutedText: "#475569",
    primary: "#0f172a",
    primaryText: "#ffffff",
    accent: "#0284c7",
    border: "#e2e8f0",
  },
  typography: {
    headingFont: "system-sans",
    bodyFont: "system-sans",
    baseSizePx: 16,
  },
  layout: {
    borderRadius: "md",
    containerWidth: "normal",
    sectionSpacing: "normal",
  },
  updatedAt: "2026-12-05T00:00:00.000Z",
};

/**
 * Génère la feuille CSS externe `/theme.css` (Option A CSP, sans style inline).
 */
export function renderThemeCss(config: ThemeConfig): string {
  const parsed = ThemeConfigSchema.parse(config);
  return [
    ":root {",
    `  --color-bg: ${parsed.colors.background};`,
    `  --color-surface: ${parsed.colors.surface};`,
    `  --color-text: ${parsed.colors.text};`,
    `  --color-muted-text: ${parsed.colors.mutedText};`,
    `  --color-primary: ${parsed.colors.primary};`,
    `  --color-primary-text: ${parsed.colors.primaryText};`,
    `  --color-accent: ${parsed.colors.accent};`,
    `  --color-border: ${parsed.colors.border};`,
    `  --font-heading: ${FONT_STACKS[parsed.typography.headingFont]};`,
    `  --font-body: ${FONT_STACKS[parsed.typography.bodyFont]};`,
    `  --font-size-base: ${parsed.typography.baseSizePx}px;`,
    `  --radius-base: ${RADIUS_VALUES[parsed.layout.borderRadius]};`,
    `  --container-max-width: ${CONTAINER_WIDTH_VALUES[parsed.layout.containerWidth]};`,
    `  --section-spacing: ${SECTION_SPACING_VALUES[parsed.layout.sectionSpacing]};`,
    "}",
    "",
  ].join("\n");
}
