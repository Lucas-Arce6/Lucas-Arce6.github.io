import { expect, test } from "vitest";
import { count, gallery, next, ordered, period, timeline, tools, visible } from "../src/content/derive.ts";
import type { Entry } from "../src/content/types.ts";
import { addProject, copy, project } from "./content.ts";

const ids = (list: { id: string }[]) => list.map((one) => one.id);

test("abre el de portada y siguen los demás, del más nuevo al más viejo", () => {
  expect(ids(ordered(copy()))).toEqual([
    "quixote-gpt", "invoice-inbox", "text-to-sql-qlora", "rl-vs-evolution-cars", "digit-lens", "neuroevolution-cars",
  ]);
});

test("un proyecto nuevo queda segundo, y un borrador no está", () => {
  const content = copy();
  addProject(content, "nuevo");
  addProject(content, "a-medias", { draft: true });
  expect(ids(ordered(content)).slice(0, 3)).toEqual(["quixote-gpt", "nuevo", "invoice-inbox"]);
  expect(ids(visible(content).projects)).not.toContain("a-medias");
});

test("los proyectos se encadenan en círculo", () => {
  const content = copy();
  expect(next(content, "quixote-gpt").id).toBe("invoice-inbox");
  expect(next(content, "neuroevolution-cars").id).toBe("quixote-gpt");
});

test("con más de ocho, la galería lleva los destacados y la lista los lleva todos", () => {
  const content = copy();
  expect(gallery(content)).toHaveLength(6);
  for (const id of ["a", "b", "c"]) addProject(content, id);
  project(content, "invoice-inbox").featured = true;
  project(content, "a").featured = true;
  expect(ids(gallery(content))).toEqual(["quixote-gpt", "a", "invoice-inbox"]);
  expect(ordered(content)).toHaveLength(9);
});

test("la experiencia: primero lo que sigue, después lo más nuevo", () => {
  const content = copy();
  expect(ids(timeline(content, "work"))).toEqual(["tallyparcel", "vcp"]);
  const entry = (id: string, start: string, end: string | null): Entry => ({ ...content.entries[0]!, kind: "work", id, start, end });
  content.entries.push(entry("terminado", "2027-01", "2027-03"), entry("viejo", "2020", "2021"), entry("nuevo", "2027-02", null));
  expect(ids(timeline(content, "work"))).toEqual(["nuevo", "tallyparcel", "vcp", "terminado", "viejo"]);
});

test("las fechas se escriben solas en cada idioma", () => {
  expect(period({ start: "2026-02", end: null }, "en")).toBe("February 2026 to today");
  expect(period({ start: "2026-02", end: null }, "es")).toBe("Febrero de 2026 a hoy");
  expect(period({ start: "2024", end: "2026" }, "en")).toBe("2024 to 2026");
  expect(period({ start: "2024", end: "2026-11" }, "es")).toBe("2024 a noviembre de 2026");
  expect(period({ start: "2026", end: "2026" }, "es")).toBe("2026");
});

test("la cantidad de proyectos se escribe con letras hasta doce", () => {
  expect([count(6, "en"), count(7, "en"), count(6, "es"), count(7, "es")]).toEqual(["Six", "Seven", "Seis", "Siete"]);
  expect(count(13, "es")).toBe("13");
});

test("las herramientas salen de los proyectos y de la experiencia, las más usadas primero", () => {
  const content = copy();
  const names = tools(content).map((one) => one.name);
  expect(names[0]).toBe("Python");
  expect(names).toEqual(expect.arrayContaining(["Cloudflare", "Git", "Claude Code", "n8n"]));
  expect(new Set(names).size).toBe(names.length);
  addProject(content, "nuevo", { stack: ["Rust"] });
  addProject(content, "a-medias", { stack: ["Haskell"], draft: true });
  expect(tools(content).find((one) => one.name === "Rust")).toEqual({ name: "Rust", projects: ["nuevo"] });
  expect(tools(content).some((one) => one.name === "Haskell")).toBe(false);
});
