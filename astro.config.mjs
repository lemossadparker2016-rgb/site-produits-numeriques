import { defineConfig } from "astro/config";
import netlify from "@astrojs/netlify";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "static",
  adapter: netlify(),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    define: {
      __BUILD_DEPLOY_CONTEXT__: JSON.stringify(process.env.CONTEXT ?? "dev"),
    },
  },
});
