import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { build } from "vite";
import { ordered } from "../src/content/derive.ts";
import type { Content } from "../src/content/types.ts";
import { type Assets, cvFile, notFound, render, routes, sitemap } from "../src/pages/pages.ts";
import { portfolio } from "../src/plugin.ts";
import { addProject, copy, project, ROOT } from "./content.ts";

const PLAIN: Assets = {
  js: "/main.js", css: "/main.css", font: "/archivo.woff2", land: "/land.svg", descent: "/descent.svg", portrait: "/portrait.webp", head: "",
  file: (one, name, lang) => `/media/${one.id}/${name}.${lang}`,
  link: (path) => path,
};

const pages = (content: Content) =>
  new Map(routes(content).map((route) => [route.path, render(content, route, PLAIN)]));

const all = (page: string, pattern: RegExp) => [...page.matchAll(pattern)].map((found) => found[1]!);
const one = (page: string, given: RegExp) => {
  const pattern = new RegExp(given.source, "g");
  const found = all(page, pattern);
  expect(found, String(pattern)).toHaveLength(1);
  return found[0]!;
};

test("inicio, lista, sobre mí, CV y una página por proyecto, en los dos idiomas", () => {
  const paths = [...pages(copy()).keys()];
  expect(paths).toHaveLength(2 * (4 + 6));
  expect(paths).toEqual(expect.arrayContaining(["/", "/list/", "/about/", "/cv/", "/work/digit-lens/", "/es/", "/es/cv/", "/es/work/digit-lens/"]));
});

test("cada página dice qué es, para el buscador y para quien la comparte", () => {
  const content = copy();
  const site = content.site.url;
  const titles = new Set<string>();
  for (const [path, page] of pages(content)) {
    const lang = path.startsWith("/es/") ? "es" : "en";
    const pair = lang === "es" ? path.slice(3) : `/es${path}`;
    expect(one(page, /<html lang="(\w+)"/)).toBe(lang);
    one(page, /<h1[^>]*>([\s\S]+?)<\/h1>/g);
    titles.add(one(page, /<title>(.+?)<\/title>/g));
    expect(one(page, /<meta name="description" content="(.+?)"/g).length).toBeGreaterThan(50);
    expect(one(page, /<link rel="canonical" href="(.+?)"/g)).toBe(site + path);
    expect(page).toContain(`<link rel="alternate" hreflang="${lang === "es" ? "en" : "es"}" href="${site}${pair}">`);
    expect(one(page, /<meta property="og:image" content="(.+?)"/g)).toMatch(new RegExp(`^${site}/share/[a-z0-9-]+\\.${lang}\\.jpg$`));
  }
  expect(titles.size).toBe(pages(content).size);
});

test("cada página muestra las imágenes y los videos de su idioma", () => {
  for (const [path, page] of pages(copy())) {
    const lang = path.startsWith("/es/") ? "es" : "en";
    const asked = all(page, /"\/media\/([^"]+)"/g);
    if (!/\/(about|cv)\/$/.test(path)) expect(asked.length, path).toBeGreaterThan(0);
    expect(asked.filter((file) => !file.endsWith(`.${lang}`)), path).toEqual([]);
  }
});

test("ningún link interno lleva a una página que no está", () => {
  const made = pages(copy());
  for (const [path, page] of made)
    for (const link of all(page, /href="(\/[^"]*\/|\/)"/g)) expect(made.has(link), `${path} enlaza a ${link}`).toBe(true);
});

test("desde un proyecto se llega a todos los demás, uno por uno", () => {
  const content = copy();
  const made = pages(content);
  let at = "/es/work/quixote-gpt/";
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    seen.add(at);
    at = one(made.get(at)!, /<a class="next"[^>]*href="(.+?)"/g);
  }
  expect(seen.size).toBe(6);
  expect(at).toBe("/es/work/quixote-gpt/");
});

test("la demo se abre en el idioma de la página", () => {
  const made = pages(copy());
  expect(made.get("/work/invoice-inbox/")).toContain('href="https://lucas-arce6.github.io/invoice-inbox/?lang=en"');
  expect(made.get("/es/work/invoice-inbox/")).toContain('href="https://lucas-arce6.github.io/invoice-inbox/?lang=es"');
});

test("un texto con signos raros se ve escrito y no rompe la página", () => {
  const content = copy();
  project(content, "digit-lens").en.title = 'Draw <b>"5" & more</b>';
  const page = pages(content).get("/work/digit-lens/")!;
  expect(page).toContain("Draw &lt;b&gt;&quot;5&quot; &amp; more&lt;/b&gt;");
  expect(page).not.toContain("<b>&quot;5");
});

test("sobre mí cuenta la experiencia, los estudios, los idiomas y las herramientas", () => {
  const page = pages(copy()).get("/es/about/")!;
  for (const text of ["TallyParcel", "Febrero de 2026 a hoy", "Universidad Nacional del Litoral", "Inglés, A2", "Cloudflare"])
    expect(page).toContain(text);
  expect(page.indexOf("TallyParcel")).toBeLessThan(page.indexOf("VCP"));
});

test("sobre mí lleva el retrato si está cargado, y el CV no", () => {
  const made = pages(copy());
  for (const path of ["/about/", "/es/about/"]) expect(one(made.get(path)!, /<div class="portrait"><img src="([^"]+)" alt="Lucas Arce" width="860" height="958">/)).toBe("/portrait.webp");
  expect(made.get("/es/cv/")).not.toContain("portrait");
  expect(pages({ ...copy(), portrait: null }).get("/about/")).not.toContain("portrait");
});

test("el CV junta todo lo que hay cargado, en el idioma de la página, y se llega desde sobre mí", () => {
  const made = pages(copy());
  for (const [path, words] of [
    ["/cv/", ["Python and AI developer", "Santa Fe, Argentina", "February 2026 to today", "English, A2", "guesses 67 of every 100"]],
    ["/es/cv/", ["Desarrollador de Python e IA", "Santa Fe, Argentina", "Febrero de 2026 a hoy", "Inglés, A2", "acierta 67 de cada 100"]],
  ] as const) {
    const page = made.get(path)!;
    for (const text of [...words, "TallyParcel", "VCP", "Universidad Nacional del Litoral", "Stable-Baselines3", "Claude Code"])
      expect(page, `${path}: ${text}`).toContain(text);
    for (const { id } of copy().projects) expect(page).toContain(`>${id}</a>`);
    // Impreso no hay links: las direcciones tienen que estar escritas.
    for (const address of ["lucas-arce6.github.io", "linkedin.com/in/arce-lucas", "github.com/Lucas-Arce6"]) expect(page).toContain(`>${address}</a>`);
    expect(page).toContain('href="./Lucas-Arce-CV.pdf"');
    expect(page).not.toMatch(/mailto:|tel:/);
    expect(made.get(path.replace("cv", "about"))).toContain(`href="${path}"`);
  }
});

test("el nombre del PDF sirve en cualquier sistema", () => {
  expect(cvFile("Lucas Arce")).toBe("Lucas-Arce-CV.pdf");
  expect(cvFile("María Ñandú  de la O")).toBe("Maria-Nandu-de-la-O-CV.pdf");
});

test("un borrador no está en el CV", () => {
  const content = copy();
  addProject(content, "secreto", { draft: true, stack: ["Cobol"] });
  content.entries.find((one) => one.id === "vcp")!.draft = true;
  for (const path of ["/cv/", "/es/cv/"]) expect(pages(content).get(path)).not.toMatch(/secreto|Cobol|VCP/);
});

test("el séptimo proyecto entra en todos lados, y los títulos cuentan siete", () => {
  const content = copy();
  addProject(content, "nuevo");
  const made = pages(content);
  expect(made.has("/work/nuevo/") && made.has("/es/work/nuevo/")).toBe(true);
  for (const path of ["/", "/list/", "/cv/", "/es/", "/es/list/", "/es/cv/"]) expect(made.get(path)).toContain("/work/nuevo/");
  expect(made.get("/list/")).toContain("Seven projects");
  expect(made.get("/es/list/")).toContain("Siete proyectos");
  expect([...made.values()].join()).not.toMatch(/\b(six|seis) (AI )?(projects|proyectos)/i);
  expect(sitemap(content)).toContain("/es/work/nuevo/");
});

test("el mapa del sitio tiene todas las páginas, y la de error ofrece volver en los dos idiomas", () => {
  const content = copy();
  const map = sitemap(content);
  for (const { path } of routes(content)) expect(map).toContain(`<loc>${content.site.url}${path}</loc>`);
  const lost = notFound(content, PLAIN);
  expect(lost).toContain('href="/"');
  expect(lost).toContain('href="/es/"');
  expect(lost).toContain("noindex");
});

describe("el sitio armado", () => {
  async function built(content: Content, mode = "production"): Promise<Map<string, Buffer>> {
    const outDir = mkdtempSync(join(tmpdir(), "portfolio-"));
    try {
      await build({
        root: ROOT, configFile: false, logLevel: "error", mode, base: mode === "preview" ? "./" : "/",
        plugins: [portfolio(() => content)], build: { outDir, emptyOutDir: true },
      });
      const names = readdirSync(outDir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
      return new Map(names.map((entry) => {
        const path = join(entry.parentPath, entry.name);
        return [path.slice(outDir.length).replaceAll("\\", "/"), readFileSync(path)];
      }));
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  }

  test("todo lo que una página pide está en la carpeta", async () => {
    const files = await built(copy());
    for (const name of ["/index.html", "/es/work/quixote-gpt/index.html", "/404.html", "/sitemap.xml", "/robots.txt"])
      expect(files.has(name), name).toBe(true);
    for (const [name, bytes] of files) {
      if (!name.endsWith(".html")) continue;
      for (const asked of all(bytes.toString(), /(?:src|href|poster)="(\/[^"]+\.\w+)"/g)) expect(files.has(asked), `${name} pide ${asked}`).toBe(true);
    }
  });

  test("un borrador no deja rastro: ni página, ni video, ni nombre", async () => {
    const content = copy();
    addProject(content, "secreto-en-marcha", { draft: true, stack: ["Herramienta secreta"], published: "2026-12-28" });
    content.entries.push({ ...content.entries[0]!, id: "trabajo-secreto", draft: true, place: "Lugar secreto" });
    const files = await built(content);
    const everything = [...files.keys(), ...[...files].filter(([name]) => /\.(html|xml|js|txt)$/.test(name)).map(([, bytes]) => bytes)].join("\n");
    expect(everything).not.toMatch(/secret/i);
    expect([...files.keys()].filter((name) => name.endsWith(".mp4"))).toHaveLength(2 * ordered(content).length);
  });

  test("con un problema en el contenido no se arma nada, y dice cuál es", async () => {
    const content = copy();
    project(content, "digit-lens").es.title = "";
    await expect(built(content)).rejects.toThrow(/digit-lens.*es\.title/);
  });

  test("la vista previa anda en cualquier carpeta: todos sus links son relativos", async () => {
    const files = await built(copy(), "preview");
    for (const [name, bytes] of files) {
      if (!name.endsWith(".html")) continue;
      for (const link of all(bytes.toString().replace(/<head>[\s\S]*?<\/title>/, ""), /<(?:a|img|video|source|script|link rel="(?:stylesheet|preload|icon)")[^>]* (?:href|src|poster)="([^"]+)"/g)) {
        if (/^(https:|data:|#)/.test(link)) continue;
        expect(link, name).toMatch(/^\.\.?\//);
        if (link.endsWith("-CV.pdf")) continue; // lo imprime scripts/cv.ts cuando el sitio ya está armado: cv.test.ts
        expect(files.has(new URL(link, `https://x${name}`).pathname), `${name} pide ${link}`).toBe(true);
      }
    }
  });
});

test("cada letra que pide el sitio está, con su licencia al lado", () => {
  const styles = readFileSync(join(ROOT, "src/client/style.css"), "utf8");
  const asked = all(styles, /url\("(.+?)\.woff2"\)/g);
  expect(asked).toHaveLength(1);
  expect(existsSync(join(ROOT, "src/client", `${asked[0]}-OFL.txt`))).toBe(true);
});
