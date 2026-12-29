/** Las imágenes que se ven al compartir un link: una por proyecto e idioma, y la del inicio. Van en `dist/share/`. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ordered } from "../src/content/derive.ts";
import { loadContent } from "../src/content/load.ts";
import { type Content, LANGS } from "../src/content/types.ts";
import { shareCard } from "../src/pages/pages.ts";
import { terrain } from "../src/pages/terrain.ts";
import { openChrome } from "./chrome.ts";

const FONT = pathToFileURL(join(import.meta.dirname, "../src/client/fonts/Archivo.woff2")).href;
const TABS = 4; // cuántas fotos a la vez

export async function share(content: Content, outDir: string): Promise<number> {
  const drafts = mkdtempSync(join(tmpdir(), "share-"));
  const into = join(outDir, "share");
  mkdirSync(into, { recursive: true });
  writeFileSync(join(drafts, "land.svg"), terrain());

  const cards = LANGS.flatMap((lang) =>
    [null, ...ordered(content)].map((project) => {
      const picture = pathToFileURL(project ? project.poster[lang]!.path : join(drafts, "land.svg")).href;
      return { name: `${project?.id ?? "home"}.${lang}`, page: shareCard(content, lang, project, picture, FONT) };
    }));
  const total = cards.length;

  const chrome = await openChrome();
  try {
    await Promise.all(Array.from({ length: TABS }, async () => {
      const page = await chrome.page({ width: 1200, height: 630 });
      for (let card = cards.shift(); card; card = cards.shift()) {
        const draft = join(drafts, `${card.name}.html`);
        writeFileSync(draft, card.page);
        await page.goto(pathToFileURL(draft).href);
        if (page.errors.length) throw new Error(`${card.name}: ${page.errors.join("\n")}`);
        writeFileSync(join(into, `${card.name}.jpg`), await page.photo());
      }
    }));
  } finally {
    await chrome.close();
    rmSync(drafts, { recursive: true, force: true });
  }
  return total;
}

if (process.argv[1] === import.meta.filename) {
  const root = join(import.meta.dirname, "..");
  const total = await share(loadContent(join(root, "content")), join(root, "dist"));
  console.log(`${total} imágenes para compartir, en dist/share/.`);
}
