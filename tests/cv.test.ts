/** El CV en PDF: lo imprime el navegador, a partir de la página del CV ya armada. */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, test } from "vitest";
import { openChrome } from "../scripts/chrome.ts";
import { printCv } from "../scripts/cv.ts";
import type { Content } from "../src/content/types.ts";
import { addProject, copy, real } from "./content.ts";
import { serve, tidy } from "./site.ts";

const A4 = [595, 842]; // en puntos, la medida de los PDF
const folder = mkdtempSync(join(tmpdir(), "cv-"));

afterAll(async () => {
  rmSync(folder, { recursive: true, force: true });
  await tidy();
});

async function printed(name: string, content: Content) {
  const into = join(folder, name);
  const files = await printCv(content, await serve(content), into);
  return files.map((file) => {
    const text = readFileSync(join(into, file), "latin1");
    return {
      file,
      sheets: text.match(/\/Type\s*\/Page\b/g)?.length,
      size: /\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/.exec(text)!.slice(1).map(Number).map(Math.round),
      links: [...new Set([...text.matchAll(/\/URI \((.+?)\)/g)].map(([, link]) => link!))],
    };
  });
}

test("hay uno por idioma, de una hoja A4, y sus links andan fuera del sitio", async () => {
  const content = copy();
  const all = await printed("prueba", content);
  expect(all.map(({ file }) => file)).toEqual(["cv/Lucas-Arce-CV.pdf", "es/cv/Lucas-Arce-CV.pdf"]);
  for (const [at, { sheets, size, links }] of all.entries()) {
    expect(sheets).toBe(1);
    for (const side of [0, 1]) expect(Math.abs(size[side]! - A4[side]!)).toBeLessThanOrEqual(1);
    const { url, linkedin, github } = content.site;
    // El botón de descargar, el menú y el cambio de idioma no se imprimen.
    const works = content.projects.map(({ id }) => `${url}${at ? "/es" : ""}/work/${id}/`);
    expect(links.map((link) => link.replace(/\/$/, "")).sort()).toEqual([url, linkedin, github, "https://tallyparcel.com", ...works].map((link) => link.replace(/\/$/, "")).sort());
  }
});

const more = (...ids: string[]) => {
  const content = copy();
  for (const id of ids) addProject(content, id, { published: "2026-12-28", featured: true });
  return content;
};

test("se achica solo para seguir en una hoja con ocho proyectos, y pasa a dos antes que quedar ilegible", async () => {
  const [now, eight, twelve] = await Promise.all([
    printed("de verdad", real()),
    printed("ocho", more("siete", "ocho")),
    printed("doce", more("siete", "ocho", "nueve", "diez", "once", "doce")),
  ]);
  if (real().projects.filter((one) => !one.draft).length <= 8) expect(now.map(({ sheets }) => sheets)).toEqual([1, 1]);
  expect(eight.map(({ sheets }) => sheets)).toEqual([1, 1]);
  expect(twelve.map(({ sheets }) => sheets)).toEqual([2, 2]);
});

test("los programas que leen un CV encuentran cada cosa en su lugar", async () => {
  // Lo que está ubicado a mano (`position`), el navegador lo escribe al final del PDF: las tareas quedarían lejos de su trabajo.
  const base = await serve(copy());
  const chrome = await openChrome();
  try {
    const page = await chrome.page({ width: 900, height: 1200, flat: true });
    await page.goto(`${base}/cv/`);
    const moved = await page.run(`[...document.querySelectorAll("main *")].flatMap((one) => ["", "::before", "::after"].map((part) => [one, part]))
      .filter(([one, part]) => { const { content, position, transform, opacity } = getComputedStyle(one, part || null); return !(part && content === "none") && (position !== "static" || transform !== "none" || opacity !== "1"); })
      .map(([one, part]) => one.localName + part)`);
    expect(moved).toEqual([]);
    // Y lo que está puesto en grilla o en fila se escribe en el orden del HTML: las fechas, pegadas a su trabajo.
    expect(await page.run(`[...document.querySelector(".entries > li").children].map((one) => one.className || one.localName)`)).toEqual(["h3", "place", "when", "ul"]);
    expect(await page.run(`[...document.querySelectorAll("main *")].filter((one) => getComputedStyle(one).order !== "0" || getComputedStyle(one).flexDirection.endsWith("reverse")).length`)).toBe(0);
  } finally {
    await chrome.close();
  }
});
