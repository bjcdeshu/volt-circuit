import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  publicDir: "public",
  server: { host: "127.0.0.1", port: 5193, strictPort: false },
  plugins: [
    {
      name: "volt-circuit-body",
      transformIndexHtml(html) {
        return html.replace(
          "<!--app-->",
          readFileSync(new URL("./src/template.html", import.meta.url), "utf8")
        );
      },
    },
  ],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2022",
    cssCodeSplit: false,
  },
});
