/** Sumar algo nuevo: se crea el borrador, se completa, y el sitio lo muestra en todos lados sin tocar el código. */
import { copyFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { build } from "vite";
import { create } from "../scripts/new.ts";
import { share } from "../scripts/share.ts";
import { checkContent } from "../src/content/check.ts";
import { loadContent } from "../src/content/load.ts";
import type { Entry, Project } from "../src/content/types.ts";
import { portfolio } from "../src/plugin.ts";
import { CONTENT, ROOT } from "./content.ts";

const base = mkdtempSync(join(tmpdir(), "portfolio-new-"));
const folder = join(base, "content");
const outDir = join(base, "dist");
const TODAY = new Date("2026-12-29T15:00:00Z");
const PROJECT = join(folder, "projects/night-watch/project.json");
const ENTRY = join(folder, "experience/acme.json");

const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const edit = <T>(path: string, change: (value: T) => void) => {
  const value = read<T>(path);
  change(value);
  writeFileSync(path, JSON.stringify(value));
};
const said = () => checkContent(loadContent(folder), TODAY);
const page = (path: string) => readFileSync(join(outDir, path), "utf8");

beforeAll(() => cpSync(CONTENT, folder, { recursive: true }));
afterAll(() => rmSync(base, { recursive: true, force: true }));

describe("de la orden al sitio", () => {
  test("el borrador trae todos los campos y no se muestra ni frena al sitio", () => {
    expect(create(folder, "project", "night-watch", TODAY)).toContain("content/projects/night-watch/project.json");
    expect(create(folder, "experience", "acme", TODAY)).toContain("content/experience/acme.json");
    expect(read<Project>(PROJECT)).toMatchObject({
      draft: true, published: "2026-12-29",
      demo: "https://lucas-arce6.github.io/night-watch/", code: "https://github.com/Lucas-Arce6/night-watch",
    });
    expect(read<Entry>(ENTRY)).toMatchObject({ draft: true, kind: "work", start: "2026-12", end: null });
    expect(said()).toEqual([]);
  });

  test("al sacarle el borrador sin completarlo, el control nombra cada cosa que falta, y ninguna que no conozca", () => {
    edit<Project>(PROJECT, (one) => delete one.draft);
    edit<Entry>(ENTRY, (one) => delete one.draft);
    const all = said();
    for (const field of ["color", "stack", "en.title", "en.result", "en.found", "en.facts", "es.what", "es.how"])
      expect(all.some((one) => one.startsWith("proyecto night-watch") && one.includes(`"${field}"`)), field).toBe(true);
    for (const name of ["poster.en.jpg", "poster.es.jpg", "clip.en.mp4", "clip.es.mp4"]) expect(all).toContain(`proyecto night-watch: falta ${name}`);
    for (const field of ["place", "en.role", "es.points"])
      expect(all.some((one) => one.startsWith("experiencia acme") && one.includes(`"${field}"`)), field).toBe(true);
    expect(all.join("\n")).not.toMatch(/no es un campo conocido|: falta "/);
  });

  test("completos, aparecen en cada página que les toca", async () => {
    const home = join(folder, "projects/night-watch");
    for (const name of ["poster.en.jpg", "poster.es.jpg", "clip.en.mp4", "clip.es.mp4"]) copyFileSync(join(CONTENT, "projects/digit-lens", name), join(home, name));
    const text = { topic: "Topic", what: "What it is.", how: "How it works.", found: "What I found.", facts: [["Runs", "12"]] as [string, string][] };
    edit<Project>(PROJECT, (one) => Object.assign(one, {
      color: "#234e70", stack: ["Python", "Kafka"],
      en: { ...text, title: "A guard that never sleeps", result: "It caught 12 of 12." },
      es: { ...text, title: "Un guardia que no duerme", result: "Atrapó 12 de 12." },
    }));
    edit<Entry>(ENTRY, (one) => Object.assign(one, {
      place: "Acme", stack: ["Airflow"], en: { role: "Data engineer", points: ["Pipelines."] }, es: { role: "Ingeniero de datos", points: ["Procesos."] },
    }));
    expect(said()).toEqual([]);
    await build({ root: ROOT, configFile: false, logLevel: "error", plugins: [portfolio(() => loadContent(folder))], build: { outDir, emptyOutDir: true } });

    expect(page("list/index.html")).toContain("Seven projects");
    expect(page("es/list/index.html")).toContain("Siete proyectos");
    for (const at of ["index.html", "list/index.html"]) expect(page(at)).toContain("A guard that never sleeps");
    for (const at of ["es/index.html", "es/list/index.html"]) expect(page(at)).toContain("Un guardia que no duerme");
    expect(page("work/night-watch/index.html")).toContain("#234e70");
    // El más nuevo va después del que abre, y la vuelta sigue por el que antes era el segundo.
    expect(page("work/quixote-gpt/index.html")).toMatch(/class="next"[^>]*href="\/work\/night-watch\/"|href="\/work\/night-watch\/"[^>]*class="next"/);
    expect(page("sitemap.xml")).toContain("https://lucas-arce6.github.io/es/work/night-watch/");
    const about = page("about/index.html");
    for (const piece of ["Acme", "Data engineer", "Kafka", "Airflow"]) expect(about).toContain(piece);
    expect(about.indexOf("Acme")).toBeLessThan(about.indexOf("VCP")); // lo último, primero
    expect(page("es/about/index.html")).toContain("Ingeniero de datos");
  });

  test("y cada página tiene su imagen para compartir, de 1200x630", async () => {
    const content = loadContent(folder);
    await share(content, outDir);
    for (const at of ["", "es/"])
      for (const inside of ["", "list/", "about/", ...content.projects.map((one) => `work/${one.id}/`)]) {
        const image = /og:image" content="https:\/\/lucas-arce6\.github\.io\/(.+?)"/.exec(page(`${at}${inside}index.html`))![1]!;
        expect(existsSync(join(outDir, image)), image).toBe(true);
        const bytes = readFileSync(join(outDir, image));
        const size = bytes.indexOf(Buffer.from([0xff, 0xc0]));
        expect([bytes.readUInt16BE(size + 7), bytes.readUInt16BE(size + 5)], image).toEqual([1200, 630]);
        expect(bytes.length, image).toBeGreaterThan(15_000); // no es una hoja vacía
      }
  });
});

test("no pisa lo que ya está, ni acepta un nombre que no sirve de dirección", () => {
  expect(() => create(folder, "project", "digit-lens", TODAY)).toThrow("ya existe");
  expect(() => create(folder, "experience", "vcp", TODAY)).toThrow("ya existe");
  for (const id of ["", "Mi Proyecto", "../afuera", "a_b"]) expect(() => create(folder, "project", id, TODAY)).toThrow("minúsculas");
  expect(() => create(folder, "proyecto", "algo", TODAY)).toThrow("project");
});
