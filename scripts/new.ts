/** `npm run new project <nombre>` o `npm run new experience <nombre>`: el archivo con todos sus campos, en borrador. */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { VALID_ID } from "../src/content/check.ts";
import { loadContent } from "../src/content/load.ts";

const HOW = "Se usa así: npm run new project <nombre>, o npm run new experience <nombre>";

const projectText = { title: "", result: "", topic: "", what: "", how: "", found: "", facts: [["", ""]] };
const entryText = { role: "", points: [""] };

/** Escribe el borrador y devuelve lo que hay que hacer después. */
export function create(folder: string, kind: string, id: string, today: Date): string {
  if (kind !== "project" && kind !== "experience") throw new Error(HOW);
  if (!VALID_ID.test(id)) throw new Error(`El nombre va en minúsculas, con números y guiones, como "invoice-inbox".\n${HOW}`);
  const name = kind === "project" ? `projects/${id}/project.json` : `experience/${id}.json`;
  if (existsSync(join(folder, name))) throw new Error(`content/${name} ya existe: editá ese archivo.`);

  const { site } = loadContent(folder);
  const day = today.toISOString().slice(0, 10);
  const value = kind === "project"
    ? {
        draft: true, published: day, color: "", demo: `${site.url}/${id}/`, code: `${site.github}/${id}`, stack: [""],
        en: projectText, es: projectText,
      }
    : { draft: true, kind: "work", start: day.slice(0, 7), end: null, place: "", en: entryText, es: entryText };
  mkdirSync(dirname(join(folder, name)), { recursive: true });
  writeFileSync(join(folder, name), `${JSON.stringify(value, null, 2)}\n`);

  const pictures = `  2. En la misma carpeta van, por idioma, la imagen y el video: poster.en.jpg y clip.en.mp4, poster.es.jpg y clip.es.mp4.
     Todos con la misma forma (los demás son de 16:10), hasta 150 KB la imagen y 1,5 MB el video.\n`;
  return `Creé content/${name}, en borrador: todavía no se muestra.

  1. Completá los textos en inglés ("en") y en castellano ("es")${kind === "project" ? ' y elegí el "color" de su sala' : ', y si es un estudio poné "kind": "study"'}.
${kind === "project" ? pictures : ""}  ${kind === "project" ? 3 : 2}. Borrá la línea "draft" y corré npm run check: te dice qué falta.`;
}

if (process.argv[1] === import.meta.filename) {
  try {
    const [kind = "", id = ""] = process.argv.slice(2);
    console.log(create(join(import.meta.dirname, "../content"), kind, id, new Date()));
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}
