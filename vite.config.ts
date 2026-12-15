import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: "injectManifest", // our own service worker: src/sw.ts
      srcDir: "src",
      filename: "sw.ts",
      registerType: "prompt", // the user decides when to switch to a new version
      includeAssets: ["favicon.svg", "apple-touch-icon.png", "offline.html"],
      injectManifest: { globPatterns: ["**/*.{js,css,html,svg,png,woff2}"], rollupFormat: "iife" }, // classic worker: works in every browser
      manifest: {
        id: "/",
        name: "dayflow.",
        short_name: "dayflow",
        description: "Plan your day. Build your habits. Track your growth.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        lang: "en",
        categories: ["productivity"],
        background_color: "#12151d",
        theme_color: "#12151d",
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          { src: "maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
