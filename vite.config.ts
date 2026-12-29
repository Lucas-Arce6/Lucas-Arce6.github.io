import { join } from "node:path";
import { defineConfig } from "vitest/config";
import { loadContent } from "./src/content/load.ts";
import { portfolio } from "./src/plugin.ts";

// `--mode preview` arma una copia que anda en cualquier carpeta, para mirarla antes de publicar.
export default defineConfig(({ mode }) => ({
  base: mode === "preview" ? "./" : "/",
  plugins: [portfolio(() => loadContent(join(import.meta.dirname, "content")))],
  build: {
    chunkSizeWarningLimit: 600, // Three.js pesa 550 KB, 140 comprimida, y baja después del texto
    license: { fileName: "licenses.md" }, // la licencia de cada librería viaja con el sitio, como piden ellas
  },
  test: { testTimeout: 60_000, hookTimeout: 60_000 },
}));
