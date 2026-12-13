/// <reference types="vitest/config" />
import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { siteFiles } from "./config/siteFiles";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const base = env.VITE_BASE_PATH ? `${env.VITE_BASE_PATH.replace(/\/+$/, "")}/` : "/";

  return {
    base,
    define: { __APP_VERSION__: JSON.stringify(version) },
    plugins: [
      react(),
      tailwindcss(),
      siteFiles({
        siteUrl: env.VITE_SITE_URL ?? "",
        base,
        errorReportUrl: env.VITE_ERROR_REPORT_URL ?? "",
      }),
      VitePWA({
        registerType: "prompt",
        injectRegister: null,
        manifest: false, // public/site.webmanifest, facile à remplacer
        workbox: {
          globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest}"],
          globIgnores: ["404.html", "og-image.png"],
          navigateFallback: null,
        },
      }),
    ],
    test: {
      environment: "jsdom",
      setupFiles: ["tests/setup.ts"],
      include: ["tests/**/*.test.{ts,tsx}"],
    },
  };
});
