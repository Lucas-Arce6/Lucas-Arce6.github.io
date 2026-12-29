/** El CV en PDF, uno por idioma: la página del CV, impresa por el navegador. Va en `dist/`, al lado de esa página. */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { preview } from "vite";
import { loadContent } from "../src/content/load.ts";
import type { Content } from "../src/content/types.ts";
import { cvFile, routes } from "../src/pages/pages.ts";
import { openChrome, type Page } from "./chrome.ts";

/** Cuánto se achica la hoja para que entre todo. Más chico que el último no se lee bien: ahí van dos hojas, del tamaño normal. */
const FITS = [0.76, 0.73, 0.7, 0.67];

const sheets = (pdf: Buffer) => pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;

async function fitted(page: Page): Promise<Buffer> {
  let normal: Buffer | undefined;
  for (const fit of FITS) {
    await page.run(`document.documentElement.style.setProperty("--fit", ${fit})`);
    const pdf = await page.pdf();
    if (sheets(pdf) === 1) return pdf;
    normal ??= pdf;
  }
  return normal!;
}

/** `at` es dónde está servido el sitio ya armado. Devuelve los archivos que escribió en `outDir`. */
export async function printCv(content: Content, at: string, outDir: string): Promise<string[]> {
  const { name, url } = content.site;
  const chrome = await openChrome();
  try {
    return await Promise.all(routes(content).filter(({ view }) => view === "cv").map(async ({ path }) => {
      const page = await chrome.page({ width: 900, height: 1200, flat: true });
      await page.goto(at + path);
      // Los links del sitio apuntan a esta computadora: en el PDF tienen que llevar al de verdad.
      await page.run(`for (const link of document.links) link.href = link.href.replace(location.origin, ${JSON.stringify(url)})`);
      const pdf = await fitted(page);
      if (page.errors.length) throw new Error(`${path}: ${page.errors.join("\n")}`);
      const file = path.slice(1) + cvFile(name);
      mkdirSync(dirname(join(outDir, file)), { recursive: true });
      writeFileSync(join(outDir, file), pdf);
      return file;
    }));
  } finally {
    await chrome.close();
  }
}

if (process.argv[1] === import.meta.filename) {
  const root = join(import.meta.dirname, "..");
  const outDir = join(root, "dist");
  const server = await preview({ root, configFile: false, logLevel: "error", build: { outDir }, preview: { port: 0, host: "127.0.0.1" } });
  try {
    const files = await printCv(loadContent(join(root, "content")), server.resolvedUrls!.local[0]!.replace(/\/$/, ""), outDir);
    console.log(`El CV en PDF: ${files.map((file) => `dist/${file}`).join(" y ")}.`);
  } finally {
    await server.close();
  }
}
