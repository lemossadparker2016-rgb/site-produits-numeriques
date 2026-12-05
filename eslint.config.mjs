import js from "@eslint/js";
import eslintPluginAstro from "eslint-plugin-astro";
import globals from "globals";
import tseslint from "typescript-eslint";

const reactRestrictionPatterns = [
  {
    group: [
      "react",
      "react-dom",
      "react/*",
      "react-dom/*",
      "@/components/admin/*",
      "**/components/admin/**",
    ],
    message:
      "React et les composants admin sont strictement isolés dans src/components/admin/ et src/pages/admin/.",
  },
];

const blobsRestrictionPaths = [
  {
    name: "@netlify/blobs",
    message:
      "Tout accès à @netlify/blobs doit passer exclusivement par src/lib/storage/blobs.ts.",
  },
];

export default [
  {
    ignores: ["dist/", ".astro/", ".netlify/", "node_modules/"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...eslintPluginAstro.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx,js,mjs,astro}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  {
    files: ["scripts/**/*.{js,mjs}", "*.config.{js,mjs,ts}", "*.mjs"],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
  {
    files: ["src/**/*.{ts,tsx,js,mjs,astro}"],
    ignores: [
      "src/components/admin/**",
      "src/pages/admin/**",
      "src/lib/storage/blobs.ts",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: reactRestrictionPatterns,
          paths: blobsRestrictionPaths,
        },
      ],
    },
  },
  {
    files: ["src/components/admin/**", "src/pages/admin/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: blobsRestrictionPaths,
        },
      ],
    },
  },
  {
    files: ["src/lib/storage/blobs.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: reactRestrictionPatterns,
        },
      ],
    },
  },
];
