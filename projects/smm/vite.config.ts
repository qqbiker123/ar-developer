import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    mode === "portfolio" && {
      name: "portfolio-link",
      transformIndexHtml() {
        return [{
          tag: "script",
          attrs: { defer: true, src: "../return.js" },
          injectTo: "body",
        }];
      },
    },
  ],
  base: "./",
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/data/curriculum")) return "curriculum";
          if (
            id.includes("node_modules") &&
            (id.includes("react") || id.includes("scheduler"))
          )
            return "vendor";
        },
      },
    },
  },
}));
