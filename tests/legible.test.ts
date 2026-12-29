/** Que se lea: el contraste de cada texto contra lo que de verdad tiene atrás, medido en una foto de la escena. */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { openChrome, type Page } from "../scripts/chrome.ts";
import { addProject, copy, real } from "./content.ts";
import { serve, SIZES, tidy } from "./site.ts";

let chrome: Awaited<ReturnType<typeof openChrome>>;
let base: string;
let realBase: string;

beforeAll(async () => {
  const long = copy();
  const one = addProject(long, "largo", { published: "2026-12-28" });
  for (const lang of ["en", "es"] as const) one[lang].title = "Electroencefalografistas-anticonstitucionalmente reads every one of the sensors at the same time";
  base = await serve(long);
  realBase = await serve(real());
  chrome = await openChrome();
});

afterAll(async () => {
  await chrome?.close();
  await tidy();
});

const MIN = 4.5;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// Anota dónde está cada renglón visible y de qué color es, y después borra las letras.
const COLLECT = `(() => {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const parse = (color) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = color; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data]; };
  self.lines = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement, text = walk.currentNode.textContent.trim();
    if (!text || el.closest(".skip") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange(); range.selectNodeContents(walk.currentNode);
    for (const { left, top, right, bottom } of range.getClientRects())
      if (bottom > 0 && top < innerHeight) self.lines.push({ text: text.slice(0, 40), ink: parse(getComputedStyle(el).color), left, top, right, bottom });
  }
  const style = document.head.appendChild(document.createElement("style"));
  style.id = "sin-letras"; style.textContent = "* { color: transparent !important; transition: none !important; }";
  return self.lines.length;
})()`;

// Compara cada renglón con los pedacitos de foto que tiene atrás, de 8 por 8 píxeles.
const JUDGE = (photo: string) => `(async () => {
  const picture = await createImageBitmap(await (await fetch("data:image/png;base64,${photo}")).blob());
  const pen = new OffscreenCanvas(picture.width, picture.height).getContext("2d"); pen.drawImage(picture, 0, 0);
  const light = ([r, g, b]) => { const f = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bad = [];
  for (const { text, ink, ...box } of self.lines) {
    const [left, top] = [Math.max(0, Math.floor(box.left)), Math.max(0, Math.floor(box.top))];
    const [width, height] = [Math.min(innerWidth, Math.ceil(box.right)) - left, Math.min(innerHeight, Math.ceil(box.bottom)) - top];
    if (width < 8 || height < 8) continue;
    const { data } = pen.getImageData(left, top, width, height);
    let worst = 99;
    for (let y = 0; y + 8 <= height; y += 8) for (let x = 0; x + 8 <= width; x += 8) {
      const sum = [0, 0, 0];
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) for (let c = 0; c < 3; c++) sum[c] += data[((y + j) * width + x + i) * 4 + c] / 64;
      const [a, b] = [light(ink), light(sum)].sort((p, q) => q - p);
      worst = Math.min(worst, (a + 0.05) / (b + 0.05));
    }
    if (worst < ${MIN}) bad.push(text + ": " + worst.toFixed(2));
  }
  document.querySelector("#sin-letras").remove();
  return bad;
})()`;

/** Espera a que la escena se quede quieta, tres fotos seguidas iguales y distintas de `old`, y devuelve esa foto. */
async function still(page: Page, old = ""): Promise<string> {
  let before = "";
  for (let i = 0, same = 0; i < 40; i++) {
    const now = (await page.photo()).toString("base64");
    same = now === before && now !== old ? same + 1 : 0;
    if (same === 2) return now;
    before = now;
    await page.run("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))).then(() => true)"); // dos cuadros, tarden lo que tarden
  }
  throw new Error("La escena nunca se queda quieta");
}

async function unreadable(page: Page): Promise<string[]> {
  const lettered = await still(page);
  expect(await page.run(COLLECT)).toBeGreaterThan(3);
  await still(page, lettered); // con la compu ocupada, las letras tardan en irse
  return page.run(JUDGE((await page.photo("png")).toString("base64")));
}

const VIEWS = { ...SIZES, "celular angosto": { width: 320, height: 640 }, "celular acostado": { width: 844, height: 390 }, "acostado chico": { width: 667, height: 375 }, "ventana baja": { width: 1280, height: 600 } };

/** Abre el inicio y va juntando lo que no se lee en cada lugar que se le pida mirar. */
async function walk(view: { width: number; height: number }, site: string, todo: (page: Page, check: (where: string) => Promise<void>) => Promise<void>): Promise<void> {
  const page = await chrome.page(view);
  const bad: Record<string, string[]> = {};
  try {
    await page.goto(`${site}/es/`);
    await page.until(LIVE);
    await page.run(`document.querySelector("[data-pause]").click()`);
    await todo(page, async (where) => {
      const found = await unreadable(page);
      if (found.length) bad[where] = found;
      if (process.env.PHOTOS) writeFileSync(join(process.env.PHOTOS, `${view.width}-${where}.jpg`), await page.photo());
    });
    expect(bad).toEqual({});
    expect(await page.run("document.documentElement.scrollWidth")).toBeLessThanOrEqual(view.width);
    expect(page.errors).toEqual([]);
  } finally {
    await page.close();
  }
}

const LIVE = `document.documentElement.classList.contains("live")`;
const click = (page: Page, selector: string) => page.run(`document.querySelector(${JSON.stringify(selector)}).click()`);

/** De qué proyecto puede ser la imagen que se ve al centro, comparando los colores de una grilla de 8 por 5.
 * Devuelve la más parecida y las que casi empatan: los dos proyectos de autos corren en la misma pista. */
const CENTER_LOOKS_LIKE = (photo: string) => `(async () => {
  const grid = (picture, left, top, width, height) => {
    const pen = new OffscreenCanvas(8, 5).getContext("2d"); pen.imageSmoothingQuality = "high";
    pen.drawImage(picture, left, top, width, height, 0, 0, 8, 5); return pen.getImageData(0, 0, 8, 5).data;
  };
  const picture = await createImageBitmap(await (await fetch("data:image/png;base64,${photo}")).blob());
  const box = document.querySelector(".reel li.here .screen").getBoundingClientRect();
  const seen = grid(picture, box.left, box.top, box.width, box.height);
  const far = {};
  for (const item of document.querySelectorAll(".reel li")) {
    const image = item.querySelector("img"); await image.decode();
    const shape = box.width / box.height, wide = Math.min(image.naturalWidth, image.naturalHeight * shape);
    far[item.dataset.id] = grid(image, 0, 0, wide, wide / shape).reduce((sum, value, at) => sum + Math.abs(value - seen[at]), 0);
  }
  const best = Math.min(...Object.values(far));
  return Object.keys(far).filter((id) => far[id] < best * 1.3);
})()`;

describe.concurrent.each(Object.entries(VIEWS))("en %s, todo texto se lee sobre la escena", (_, view) => {
  test("en todas las páginas, con un título que no termina nunca", async () => {
    await walk(view, base, async (page, check) => {
      await click(page, '[data-tick="largo"]');
      await page.until(`document.querySelector(".reel li.here").dataset.id === "largo"`);
      await check("inicio");
      await click(page, 'nav a[href="/es/list/"]');
      await page.until(`document.querySelector("main.list")`);
      await check("lista");
      await click(page, 'nav a[href="/es/about/"]');
      await page.until(`document.querySelector("main.about")`);
      await wait(3300); // que termine de dibujarse el descenso
      await check("sobre-mi");
      await page.run("scrollTo(0, 260)");
      await check("sobre-mi-bajando");
      await click(page, "nav a");
      await page.until(`document.querySelector(".reel li.here a")`);
      await click(page, ".reel li.here a");
      await page.until(`document.querySelector("main.work:not(.opening)")`);
      await check("proyecto");
    });
  });
});

test.concurrent.each(Object.entries({ compu: { width: 900, height: 560 }, celular: SIZES.celular, "una ventana cuadrada": { width: 700, height: 700 } }))("en %s, se lee el nombre de cada proyecto publicado y se ve su imagen", async (_, view) => {
  await walk(view, realBase, async (page, check) => {
    for (const id of await page.run<string[]>(`[...document.querySelectorAll("[data-tick]")].map((one) => one.dataset.tick)`)) {
      await click(page, `[data-tick="${id}"]`);
      await page.until(`document.querySelector(".reel li.here").dataset.id === "${id}"`);
      await check(id);
      expect(await page.run(CENTER_LOOKS_LIKE((await page.photo("png")).toString("base64")))).toContain(id);
    }
  });
});
