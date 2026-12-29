import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { checkContent } from "../src/content/check.ts";
import { contrast, inkOn } from "../src/content/color.ts";
import { loadContent } from "../src/content/load.ts";
import type { Content } from "../src/content/types.ts";
import { addProject, CONTENT, copy, project } from "./content.ts";

const TODAY = new Date("2027-03-01T12:00:00Z");
const check = (content: Content) => checkContent(content, TODAY);

/** Rompe una copia del contenido y devuelve lo que dice el control. */
function broken(change: (content: Content) => void): string {
  const content = copy();
  change(content);
  return check(content).join("\n");
}

test("un contenido completo no tiene problemas", () => {
  expect(check(copy())).toEqual([]);
});

describe("el control dice qué falta y dónde", () => {
  test("un texto sin su versión en castellano", () => {
    expect(broken((c) => void (project(c, "digit-lens").es.title = " "))).toMatch(/digit-lens.*es\.title/);
  });

  test("un idioma entero", () => {
    const said = broken((c) => void delete (project(c, "digit-lens") as Partial<{ es: unknown }>).es);
    expect(said).toMatch(/digit-lens.*falta "es"/);
  });

  test("una cantidad distinta de datos o de puntos entre idiomas", () => {
    expect(broken((c) => void project(c, "digit-lens").es.facts.pop())).toMatch(/digit-lens.*facts.*4.*3/);
    expect(broken((c) => void c.entries.find((e) => e.id === "vcp")!.en.points.pop())).toMatch(/vcp.*points.*1.*2/);
  });

  test("un campo mal escrito", () => {
    expect(broken((c) => void Object.assign(project(c, "digit-lens"), { colour: "#fff" }))).toMatch(/digit-lens.*"colour"/);
  });

  test("un video demasiado pesado, uno que falta en un idioma y uno con otra forma", () => {
    const clip = (c: Content) => project(c, "digit-lens").clip;
    expect(broken((c) => void (clip(c).es!.bytes = 1_600_000))).toMatch(/digit-lens.*clip\.es\.mp4.*1,6 MB/);
    expect(broken((c) => void (clip(c).es = null))).toBe("proyecto digit-lens: falta clip.es.mp4");
    expect(broken((c) => void (clip(c).es!.height = 1080))).toMatch(/digit-lens.*clip\.es\.mp4 \(1080x1080\).*poster\.en\.jpg \(1080x620\)/);
  });

  test("una imagen que falta, demasiado pesada o con otra forma que la del otro idioma", () => {
    const poster = (c: Content) => project(c, "digit-lens").poster;
    expect(broken((c) => void (poster(c).en = null))).toBe("proyecto digit-lens: falta poster.en.jpg");
    expect(broken((c) => void (poster(c).en!.bytes = 200_000))).toMatch(/digit-lens.*poster\.en\.jpg.*200 KB/);
    expect(broken((c) => void (poster(c).es!.width = 620))).toMatch(/digit-lens.*poster\.es\.jpg \(620x620\).*poster\.en\.jpg \(1080x620\)/);
  });

  test("un retrato demasiado pesado o que no es un WebP con transparencia, pero no que falte", () => {
    expect(broken((c) => void (c.portrait!.bytes = 400_000))).toMatch(/^portrait\.webp pesa 400 KB/);
    expect(broken((c) => void (c.portrait!.width = 0))).toMatch(/^portrait\.webp no se puede leer/);
    expect(broken((c) => void (c.portrait = null))).toBe("");
  });

  test("un archivo que nadie usa", () => {
    expect(broken((c) => void project(c, "digit-lens").extra.push("viejo.mp4"))).toMatch(/digit-lens.*viejo\.mp4/);
  });

  test("un color que no existe o donde ningún texto se lee", () => {
    expect(broken((c) => void (project(c, "digit-lens").color = "naranja"))).toMatch(/digit-lens.*color/);
    expect(broken((c) => void (project(c, "digit-lens").color = "#6f8a8a"))).toMatch(/digit-lens.*color.*4,5/);
  });

  test.each([
    ["un teléfono", "Llamame al +54 342 555-0199"],
    ["un teléfono", "342 5550199"],
    ["un teléfono", "Tel. (0342) 455-1234"],
    ["un teléfono", "342 15-555-0199"],
    ["un teléfono", "0342 155 550199"],
    ["un teléfono", "11 5555 0199"],
    ["un teléfono", "wa: 5493425550199"],
    ["un mail", "Escribime a alguien@example.com"],
    ["una ruta de tu compu", ["C:", "Users", "Alguien", "foto.png"].join("\\")],
    ["una clave", `ghp_${"a1".repeat(18)}`],
  ])("%s dentro de un texto", (what, text) => {
    expect(broken((c) => void (project(c, "digit-lens").en.how = text))).toMatch(new RegExp(`digit-lens.*en\\.how.*${what}`));
    expect(broken((c) => void c.site.es.about.push(text))).toContain(what);
  });

  test("un número medido no parece un teléfono", () => {
    for (const text of [
      "20,490 weights, 15.000 rows, 2026-12-27, 1100 x 688", "Trained on 1000 1500 2000 images", "1.234.567.890 steps",
      "From 2024-2026 to 2026-12-27 10", "0003-00001207", "seeds 0 1 2 3 4 5 6 7 8 9", "epochs (100) 200 300",
    ])
      expect(broken((c) => void (project(c, "digit-lens").en.how = text)), text).toBe("");
  });

  test("una versión de un programa no parece un mail", () => {
    expect(broken((c) => void (project(c, "digit-lens").en.how = "Built with vite@8.4.4"))).toBe("");
  });

  test("la misma herramienta escrita de dos maneras", () => {
    expect(broken((c) => void project(c, "digit-lens").stack.push("Pytorch"))).toMatch(/PyTorch.*Pytorch|Pytorch.*PyTorch/);
  });

  test("una fecha que no existe, una del futuro y un final anterior al comienzo", () => {
    expect(broken((c) => void (project(c, "digit-lens").published = "2026-02-30"))).toMatch(/digit-lens.*published/);
    expect(broken((c) => void (project(c, "digit-lens").published = "2062-02-03"))).toMatch(/digit-lens.*published/);
    expect(broken((c) => void (c.entries.find((e) => e.id === "vcp")!.start = "2026-13"))).toMatch(/vcp.*start/);
    expect(broken((c) => void (c.entries.find((e) => e.id === "vcp")!.end = "2026-01"))).toMatch(/vcp.*end/);
  });

  test("un link que no es https", () => {
    expect(broken((c) => void (project(c, "digit-lens").demo = "lucas-arce6.github.io/digit-lens"))).toMatch(/digit-lens.*demo/);
  });

  test("un nombre de carpeta que no sirve como dirección", () => {
    expect(broken((c) => void addProject(c, "Mi Proyecto"))).toMatch(/Mi Proyecto.*minúsculas/);
  });

  test("un proyecto de portada que no existe o es un borrador", () => {
    expect(broken((c) => void (c.site.opensWith = "nada"))).toMatch(/opensWith.*nada/);
    expect(broken((c) => void (project(c, "quixote-gpt").draft = true))).toMatch(/opensWith.*quixote-gpt/);
  });

  test("más de ocho proyectos sin elegir cuáles van en la galería", () => {
    const fill = (c: Content, featured: boolean) => {
      for (const id of ["a", "b", "c"]) addProject(c, id);
      if (featured) for (const one of c.projects.slice(0, 5)) one.featured = true;
    };
    expect(broken((c) => fill(c, false))).toMatch(/featured/);
    expect(broken((c) => fill(c, true))).toBe("");
  });
});

test("a un borrador se le perdona lo que falta, pero no un dato personal", () => {
  const draft = (c: Content) => addProject(c, "nuevo", { draft: true, clip: { en: null, es: null } });
  expect(broken((c) => void (draft(c).es.title = ""))).toBe("");
  expect(broken((c) => void (draft(c).es.title = "alguien@example.com"))).toMatch(/nuevo.*un mail/);
});

describe("los archivos", () => {
  function onDisk(change: (folder: string) => void): string[] {
    const folder = mkdtempSync(join(tmpdir(), "portfolio-"));
    try {
      cpSync(CONTENT, folder, { recursive: true });
      change(folder);
      return checkContent(loadContent(folder), TODAY);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }

  test("un JSON roto se nombra y no voltea el control", () => {
    const said = onDisk((folder) => writeFileSync(join(folder, "projects/digit-lens/project.json"), '{ "color": '));
    expect(said.join("\n")).toMatch(/digit-lens\/project\.json/);
  });

  test("un archivo suelto, como los que deja Windows, se nombra y no voltea el control", () => {
    const said = onDisk((folder) => {
      writeFileSync(join(folder, "projects/desktop.ini"), "[.ShellClassInfo]");
      writeFileSync(join(folder, "experience/notas.txt"), "algo");
    });
    expect(said).toEqual([expect.stringMatching(/sobra.*projects\/desktop\.ini/), expect.stringMatching(/sobra.*experience\/notas\.txt/)]);
  });

  test("un archivo guardado con BOM, como hace el Bloc de notas, se lee igual", () => {
    const said = onDisk((folder) => {
      const file = join(folder, "experience/vcp.json");
      writeFileSync(file, `\uFEFF${readFileSync(file, "utf8")}`);
    });
    expect(said).toEqual([]);
  });

  test("cada imagen y cada video traen sus medidas, en los dos idiomas", () => {
    const { poster, clip } = project(copy(), "digit-lens");
    for (const file of [poster.en, poster.es, clip.en, clip.es]) expect([file!.width, file!.height]).toEqual([1080, 620]);
  });

  test("un video sin su idioma en el nombre está de más", () => {
    const said = onDisk((folder) => {
      const home = join(folder, "projects/digit-lens");
      renameSync(join(home, "clip.es.mp4"), join(home, "clip.mp4"));
    });
    expect(said).toEqual(["proyecto digit-lens: falta clip.es.mp4", "proyecto digit-lens: sobra clip.mp4: el sitio no lo usa"]);
  });
});

test("el texto se elige por contraste", () => {
  expect(contrast("#ffffff", "#000000")).toBeCloseTo(21);
  expect(inkOn("#7b2820")).toBe("#f3fbf7");
  expect(inkOn("#8fb4dc")).toBe("#052a33");
});
