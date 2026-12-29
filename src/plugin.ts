/** Las páginas dentro de Vite: en desarrollo las arma cuando alguien las pide; al construir, las escribe todas. */
import { readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { build, type Plugin } from "vite";
import { checkContent } from "./content/check.ts";
import { ordered } from "./content/derive.ts";
import { PORTRAIT } from "./content/load.ts";
import { type Content, type Lang, LANGS, type Project } from "./content/types.ts";
import { type FrameData, frameData } from "./frame/data.ts";
import { type Assets, notFound, render, type Route, routes, sitemap } from "./pages/pages.ts";
import { terrain } from "./pages/terrain.ts";

const ENTRY = "src/client/main.ts";
const DRAWINGS = { "land.svg": () => terrain(), "descent.svg": () => terrain({ path: true }) };

function good(content: Content): Content {
  const said = checkContent(content);
  if (said.length) throw new Error(`Hay algo que arreglar en content/:\n${said.map((one) => `  ✗ ${one}`).join("\n")}`);
  return content;
}

/** El marco de las demos, en un solo archivo y sin nada para importar: las demos lo cargan con un <script> común. */
async function frame(root: string, data: FrameData): Promise<string> {
  const lib = { entry: join(root, "src/frame/frame.ts"), formats: ["iife" as const], name: "frame" };
  const built = await build({ root, configFile: false, logLevel: "error", define: { DATA: JSON.stringify(data) }, build: { lib, write: false } });
  const [one] = Array.isArray(built) ? built : [built];
  if (!one || !("output" in one)) throw new Error("No se pudo armar frame.js");
  return one.output[0].code;
}

/** `load` lee el contenido cada vez: en desarrollo, un cambio en `content/` se ve al guardar. */
export function portfolio(load: () => Content): Plugin {
  let root = "";
  let building = false;
  let anywhere = false; // la vista previa: links relativos, para que ande en cualquier carpeta
  let content: Content;
  const files = new Map<string, string>(); // archivo original -> referencia del construido

  const media = (project: Project, name: "poster" | "clip", lang: Lang) => project[name][lang]!.path;

  return {
    name: "portfolio",
    config: () => ({
      appType: "mpa",
      build: { rollupOptions: { input: ENTRY }, assetsInlineLimit: 0, modulePreload: false },
    }),
    configResolved(config) {
      root = config.root;
      building = config.command === "build";
      anywhere = config.base === "./";
    },

    buildStart() {
      if (!building) return;
      content = good(load());
      for (const project of ordered(content))
        for (const [name, lang] of LANGS.flatMap((lang) => [["poster", lang], ["clip", lang]] as const)) {
          const path = media(project, name, lang);
          files.set(path, this.emitFile({ type: "asset", name: `${project.id}-${basename(path)}`, source: readFileSync(path) }));
        }
      if (content.portrait) files.set("portrait", this.emitFile({ type: "asset", name: basename(content.portrait.path), source: readFileSync(content.portrait.path) }));
      for (const [name, draw] of Object.entries(DRAWINGS)) files.set(name, this.emitFile({ type: "asset", name, source: draw() }));
    },

    async generateBundle(_, bundle) {
      const all = Object.values(bundle);
      const entry = all.find((one) => one.type === "chunk" && one.isEntry)!.fileName;
      const ending = (end: string) => all.find((one) => one.fileName.endsWith(end))!.fileName;

      const assetsFrom = (path: string): Assets => {
        const up = anywhere ? "../".repeat(path.split("/").length - 2) || "./" : "/";
        const built = (key: string) => up + this.getFileName(files.get(key)!);
        return {
          js: up + entry, css: up + ending(".css"), font: up + ending(".woff2"), head: "",
          land: built("land.svg"), descent: built("descent.svg"), portrait: content.portrait ? built("portrait") : "",
          file: (project, name, lang) => built(media(project, name, lang)),
          link: (to) => up + to.slice(1) + (anywhere ? "index.html" : ""),
        };
      };
      const write = (fileName: string, source: string) => this.emitFile({ type: "asset", fileName, source });

      for (const route of routes(content)) write(`${route.path.slice(1)}index.html`, render(content, route, assetsFrom(route.path)));
      write("frame.js", await frame(root, frameData(content, ending(".woff2"), anywhere ? "index.html" : "", (project, name, lang) => this.getFileName(files.get(media(project, name, lang))!))));
      write("404.html", notFound(content, assetsFrom("/")));
      write("sitemap.xml", sitemap(content));
      write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${content.site.url}/sitemap.xml\n`);
    },

    configureServer(server) {
      const folder = join(root, "content");
      server.watcher.add(folder);
      server.watcher.on("all", (_, path) => {
        if (path.startsWith(folder)) server.ws.send({ type: "full-reload" });
      });
      const served = (path: string) => `/${relative(root, path).replaceAll("\\", "/")}`;
      const assets: Assets = {
        js: `/${ENTRY}`, css: "/src/client/style.css", font: "/src/client/fonts/Archivo.woff2", land: "/land.svg", descent: "/descent.svg", portrait: `/content/${PORTRAIT}`,
        head: `<script type="module" src="/@vite/client"></script>`,
        file: (project, name, lang) => served(media(project, name, lang)),
        link: (to) => to,
      };
      server.middlewares.use((request, response, pass) => {
        const path = new URL(request.url ?? "/", "http://localhost").pathname;
        const send = (status: number, type: string, body: string) => {
          response.writeHead(status, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "no-store" });
          response.end(body);
        };
        try {
          const draw = DRAWINGS[path.slice(1) as keyof typeof DRAWINGS];
          if (draw) return send(200, "image/svg+xml", draw());
          if (!path.endsWith("/")) return pass();
          const fresh = good(load());
          const route: Route | undefined = routes(fresh).find((one) => one.path === path);
          send(route ? 200 : 404, "text/html", route ? render(fresh, route, assets) : notFound(fresh, assets));
        } catch (error) {
          send(500, "text/plain", (error as Error).message);
        }
      });
    },
  };
}
