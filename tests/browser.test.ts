/** Las páginas y la galería plana, en un navegador de verdad: en compu, tablet y celular, y en los dos idiomas. */
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { openChrome, type Page, type View } from "../scripts/chrome.ts";
import { routes } from "../src/pages/pages.ts";
import type { Content } from "../src/content/types.ts";
import { addProject, copy, project, real } from "./content.ts";
import { serve, SIZES as ALL, tidy } from "./site.ts";

// Acá se prueba la plana. La galería en 3D tiene sus propias pruebas, en stage.test.ts.
const SIZES = Object.fromEntries(Object.entries(ALL).map(([name, view]) => [name, { ...view, flat: true }])) as Record<keyof typeof ALL, View>;

const MAX_COVER = 400_000; // lo que se puede bajar para ver el inicio, comprimido y sin video

let chrome: Awaited<ReturnType<typeof openChrome>>;
let base: string; // el sitio con el contenido de los tests
let realBase: string; // y con el que se publica

/** El de los tests, con un séptimo proyecto de textos incómodos: una palabra larguísima y un título que no termina nunca. */
function awkward(): Content {
  const content = copy();
  const long = addProject(content, "largo", { published: "2026-12-28" });
  long.en.title = "Electroencefalografistas-anticonstitucionalmente reads every one of the sensors at the same time";
  long.es.title = long.en.title;
  long.en.facts[0] = ["Otorrinolaringologicamente-comprobado", "99.999.999,99 milimetrosporsegundo"];
  return content;
}

beforeAll(async () => {
  base = await serve(awkward());
  realBase = await serve(real());
  chrome = await openChrome();
});

afterAll(async () => {
  await chrome?.close();
  await tidy();
});

async function visit<T>(view: View, path: string, todo: (page: Page) => Promise<T>, site = base): Promise<T> {
  const page = await chrome.page(view);
  try {
    await page.goto(site + path);
    const result = await todo(page);
    expect(page.errors, `errores en ${path}`).toEqual([]);
    return result;
  } finally {
    await page.close();
  }
}

const path = (page: Page) => page.run<string>("location.pathname");
const tabTo = async (page: Page, selector: string) => {
  for (let i = 0; i < 40; i++) {
    await page.press("Tab");
    if (await page.run(`document.activeElement.matches(${JSON.stringify(selector)})`)) return;
  }
  throw new Error(`Con Tab no se llega a ${selector}`);
};

// El texto sobre su fondo. El cielo es un degradé: se mide contra su parte más clara.
const CONTRAST = `(() => {
  const parse = (color) => { const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.fillStyle = color; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
  const light = ([r, g, b]) => { const f = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const under = (el) => { for (let at = el; at; at = at.parentElement) { const c = parse(getComputedStyle(at).backgroundColor); if (c[3] > 200) return c; if (at === document.body && document.querySelector(".land")) return parse("#0b4a52"); } return parse("#ffffff"); };
  const bad = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement, text = walk.currentNode.textContent.trim();
    if (!text || !el.checkVisibility() || el.closest(".skip")) continue;
    const back = under(el), ink = parse(getComputedStyle(el).color);
    let seen = 1; for (let at = el; at; at = at.parentElement) seen *= +getComputedStyle(at).opacity;
    const mix = ink.slice(0, 3).map((v, i) => v * seen * ink[3] / 255 + back[i] * (1 - seen * ink[3] / 255));
    const [a, b] = [light(mix), light(back)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
    if (ratio < 4.5) bad.push(text.slice(0, 40) + ": " + ratio.toFixed(2));
  }
  return bad;
})()`;

describe.concurrent.each(Object.entries({ ...SIZES, "celular angosto": { width: 320, height: 640, flat: true } }))("en %s", (_, view) => {
  test.each([
    ["con textos incómodos", awkward, () => base],
    ["con el contenido que se publica", real, () => realBase],
  ])("ninguna página es más ancha que la pantalla, y todo texto se lee sobre su fondo, %s", async (_, load, site) => {
    const content = load();
    const page = await chrome.page(view);
    for (const { path: at } of routes(content)) {
      await page.goto(site() + at);
      expect(await page.run("document.documentElement.scrollWidth"), at).toBeLessThanOrEqual(view.width);
      const out = `[...document.querySelectorAll("main :is(h1,h2,h3,p,dd,dt,li,a,b)")].filter((el) => !el.closest(".reel") && el.checkVisibility() && el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.textContent.slice(0, 40))`;
      expect(await page.run(out), `textos cortados en ${at}`).toEqual([]);
      await page.run("Promise.all(document.getAnimations().map((one) => one.finished)).then(() => true)"); // que termine de atenuarse lo que no está adelante
      expect(await page.run(CONTRAST), at).toEqual([]);
    }
    expect(page.errors).toEqual([]);
    await page.close();
  });
});

test("en un celular, cada link y cada botón es más grande que la punta del dedo, y el nombre va a la altura del menú", async () => {
  await Promise.all(["/", "/es/about/", "/cv/", "/es/list/", "/work/digit-lens/"].map((path) => visit(SIZES.celular!, path, async (page) => {
    const small = await page.run(`[...document.querySelectorAll("a, button")].map((one) => [one.textContent.trim() || one.ariaLabel, one.getBoundingClientRect()])
      .filter(([, { width, height }]) => width && height && Math.min(width, height) < 28).map(([name, { width, height }]) => name + " " + Math.round(width) + "x" + Math.round(height))`);
    expect(small, path).toEqual([]);
    const level = await page.run<number[]>(`["header .brand a", "header nav a"].map((one) => { const { top, height } = document.querySelector(one).getBoundingClientRect(); return top + height / 2; })`);
    expect(Math.abs(level[0]! - level[1]!), path).toBeLessThan(1);
  })));
});

describe.concurrent.each(Object.entries(SIZES))("el recorrido en %s", (_, view) => {
  test.each(["", "/es"])("solo con teclado, en '%s/'", async (lang) => {
    await visit(view, `${lang}/`, async (page) => {
      await tabTo(page, `a[href="${lang}/work/quixote-gpt/"]`);
      await page.press("Enter");
      await page.until(`location.pathname === "${lang}/work/quixote-gpt/" && document.readyState === "complete"`);
      await tabTo(page, "a.next");
      await page.press("Enter");
      await page.until(`location.pathname === "${lang}/work/largo/" && document.readyState === "complete"`);
      await tabTo(page, `a[href="${lang}/about/"]`);
      await page.press("Enter");
      await page.until(`location.pathname === "${lang}/about/" && document.readyState === "complete"`);
      await tabTo(page, "a[hreflang]");
      await page.press("Enter");
      await page.until(`location.pathname === "${lang ? "" : "/es"}/about/"`);
      expect(await path(page)).toBe(`${lang ? "" : "/es"}/about/`);
    });
  });

  test("las flechas y los botones pasan de un proyecto al otro, con un solo video andando", async () => {
    await visit(view, "/", async (page) => {
      const here = `document.querySelector(".reel .here h2").textContent`;
      const playing = `[...document.querySelectorAll("video")].filter((video) => !video.paused && video.readyState > 2).length`;
      await page.until(`${playing} === 1`, "que ande el primer video");
      expect(await page.run(here)).toBe("Which letter comes next?");
      await page.press("ArrowRight");
      await page.until(`${here}.startsWith("Electro")`);
      await page.run(`document.querySelector('[data-step="1"]').click()`);
      await page.until(`${here}.startsWith("Invoices")`);
      await page.until(`${playing} === 1 && document.querySelector(".here video")`, "un solo video, en el que está adelante");
      await page.press("ArrowLeft");
      await page.until(`${here}.startsWith("Electro")`);
      await page.run(`document.querySelector("[data-pause]").click()`);
      expect(await page.run(playing)).toBe(0);
      // Quien aprieta rápido no pierde pasos, aunque la fila todavía se esté moviendo.
      await page.run(`for (let i = 0; i < 6; i++) document.querySelector('[data-step="1"]').click()`);
      await page.until(`${here} === "200 cars learn to drive"`, "llegar al último con seis toques seguidos");
      expect(await page.run(`document.querySelector('[data-step="1"]').disabled`)).toBe(true);
    });
  });
});

test.concurrent("en la lista, el video es el del proyecto señalado", async () => {
  await visit(SIZES.compu!, "/es/list/", async (page) => {
    await page.until(`document.querySelector(".rows li:first-child video")`);
    await page.run(`document.querySelector("[data-pause]").click()`);
    expect(await page.run(`document.querySelector("video").paused`), "se puede frenar").toBe(true);
    await page.run(`document.querySelector("[data-pause]").click()`);
    await tabTo(page, `a[href="/es/work/digit-lens/"]`);
    await page.until(`document.activeElement.closest("li").querySelector("video.ready")`);
    expect(await page.run(`document.querySelectorAll("video").length`)).toBe(1);
  });
});

test.concurrent("con movimiento reducido no arranca ningún video, y se puede pedir", async () => {
  const calm = { ...SIZES.compu!, calm: true };
  const moving = `[...document.querySelectorAll("video")].some((video) => !video.paused)`;
  for (const at of ["/", "/list/", "/work/quixote-gpt/"])
    await visit(calm, at, async (page) => {
      await page.run("new Promise((done) => setTimeout(done, 500))");
      expect(await page.run(moving), at).toBe(false);
    });
  await visit(calm, "/", async (page) => {
    expect(await page.run(`document.querySelector("[data-pause]").ariaLabel`)).toBe("Play video");
    await page.run(`document.querySelector("[data-pause]").click()`);
    await page.until(moving);
  });
});

test.concurrent("sin JavaScript se recorre igual: la galería muestra su barra y cada video sus controles", async () => {
  const bare = { ...SIZES.compu!, bare: true };
  await visit(bare, "/", async (page) => {
    expect(await page.run(`document.documentElement.classList.contains("js")`)).toBe(false);
    expect(await page.run(`getComputedStyle(document.querySelector(".reel")).scrollbarWidth`)).not.toBe("none");
    expect(await page.run(`document.querySelector(".controls").checkVisibility()`)).toBe(false); // esos botones no harían nada
  });
  await visit(bare, "/work/quixote-gpt/", async (page) => {
    expect(await page.run(`document.querySelector(".work > video").controls`)).toBe(true);
  });
});

test.concurrent("para ver la portada, con el 3D, alcanzan 400 KB sin contar el video", async () => {
  const { opensWith } = real().site;
  await visit(ALL.compu, "/", async (page) => {
    await page.until(`document.documentElement.classList.contains("live")`);
    const seen = [...page.weight].filter(([name]) => name.startsWith("http") && !name.endsWith(".mp4"));
    const sizes = await Promise.all(seen.filter(([name]) => !name.endsWith(".jpg") || name.includes(opensWith)).map(async ([name, bytes]) => {
      // GitHub Pages manda los textos comprimidos; el servidor de prueba, no.
      const file = Buffer.from(await (await fetch(name)).arrayBuffer());
      return [/\.(js|css|svg)$|\/$/.test(name) ? gzipSync(file).length : bytes, name] as const;
    }));
    const report = sizes.map(([bytes, name]) => `${name} ${bytes}`).join("\n");
    const total = sizes.reduce((sum, [bytes]) => sum + bytes, 0);
    if (process.env.REPORT) console.log(`${report}\n${total}`);
    expect(sizes.some(([, name]) => name.includes("stage")), report).toBe(true);
    expect(total, report).toBeLessThan(MAX_COVER);
    const clips = [...page.weight.keys()].filter((name) => name.endsWith(".mp4"));
    expect(new Set(clips).size, "solo baja el video del que está adelante").toBeLessThanOrEqual(1);
  }, realBase);
});

test.concurrent("el sitio no le pide nada a nadie más, ni deja nada guardado en el navegador", async () => {
  const watch = `self.asked = []; new PerformanceObserver((list) => self.asked.push(...list.getEntries().map((one) => one.name))).observe({ type: "resource", buffered: true });`;
  for (const { path: at } of routes(real()).filter(({ lang }) => lang === "en"))
    await visit({ ...ALL.compu, before: watch }, at, async (page) => {
      if (at === "/") await page.until(`document.documentElement.classList.contains("live") && self.asked.some((one) => one.endsWith(".mp4"))`);
      const outside = await page.run<string[]>(`self.asked.filter((one) => !/^(data|blob):/.test(one) && new URL(one).origin !== location.origin)`);
      expect(outside, at).toEqual([]);
      expect(await page.run("[document.cookie, localStorage.length, sessionStorage.length]"), at).toEqual(["", 0, 0]);
    }, realBase);
});

test.concurrent("cada proyecto tiene su sala con su color", async () => {
  const { color } = project(copy(), "digit-lens");
  await visit(SIZES.compu!, "/work/digit-lens/", async (page) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
    expect(await page.run("getComputedStyle(document.documentElement).backgroundColor")).toBe(`rgb(${r}, ${g}, ${b})`);
  });
});
