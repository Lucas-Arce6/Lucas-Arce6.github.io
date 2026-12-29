/** `npm run check`: ¿está completo y bien cargado todo `content/`? */
import { join } from "node:path";
import { checkContent } from "../src/content/check.ts";
import { loadContent } from "../src/content/load.ts";

const content = loadContent(join(import.meta.dirname, "../content"));
const said = checkContent(content);
const { projects, entries } = content;
const drafts = [...projects, ...entries].filter((one) => one.draft).map((one) => one.id);

if (said.length) {
  console.error(`El sitio no se actualiza: ${said.length === 1 ? "hay un problema" : `hay ${said.length} problemas`} en content/.\n`);
  for (const one of said) console.error(`  ✗ ${one}`);
  process.exit(1);
}
console.log(`Todo bien: ${projects.length} proyectos y ${entries.length} experiencias.`);
if (drafts.length) console.log(`En borrador, sin mostrarse: ${drafts.join(", ")}.`);
