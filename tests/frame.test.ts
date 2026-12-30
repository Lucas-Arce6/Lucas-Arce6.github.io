/** El marco de las demos: la barra y la pantalla de espera, puestas en páginas ajenas que no las tratan bien. */
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { openChrome, type Page, type View } from "../scripts/chrome.ts";
import { contrast, inkOn } from "../src/content/color.ts";
import { addProject, copy, project } from "./content.ts";
import { serve, SIZES, tidy } from "./site.ts";

const content = copy();
addProject(content, "secreto", { draft: true });

/** Una demo con lo que tienen las de verdad: estilos propios para todo, teclado, y su idioma. */
const demo = (id: string, lang = "en") => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><style>
body { max-width: 700px; margin: 0 auto; padding: 24px 40px; font: 500 30px serif; }
nav, button, a, span, b, svg, video { display: none !important; color: red; font-size: 60px; }
* { letter-spacing: 1em; text-transform: uppercase; }
#box { position: relative; width: 100%; height: 420px; background: #5a7a48; }
[data-framed] #mine { visibility: hidden; }
</style></head><body><script src="/frame.js" data-project="${id}"></script>
<h1 id="mine">Mi demo</h1><div id="box"></div>
<script>
self.first = document.documentElement.children[1].localName;
self.heard = [];
addEventListener("demo:lang", (event) => { heard.push(event.detail); document.documentElement.lang = event.detail; });
addEventListener("keydown", (event) => heard.push(event.key));
</script></body></html>`;

let chrome: Awaited<ReturnType<typeof openChrome>>;
let base: string;

beforeAll(async () => {
  base = await serve(content, {
    "quixote-gpt/index.html": demo("quixote-gpt"),
    "digit-lens/index.html": demo("digit-lens", "es"),
    "rl-vs-evolution-cars/index.html": demo("rl-vs-evolution-cars"), // el nombre más largo
    "secreto/index.html": demo("secreto"),
    "ajeno/index.html": demo("ajeno"),
  });
  chrome = await openChrome();
});

afterAll(async () => {
  await chrome?.close();
  await tidy();
});

async function visit<T>(view: View, path: string, todo: (page: Page) => Promise<T>): Promise<T> {
  const page = await chrome.page(view);
  try {
    await page.goto(base + path);
    const result = await todo(page);
    expect(page.errors, `errores en ${path}`).toEqual([]);
    return result;
  } finally {
    await page.close();
  }
}

const BAR = `document.querySelector("demo-bar").shadowRoot`;
/** Lo que se ve de la barra: cada link o botón con su texto, de izquierda a derecha. */
const seen = (page: Page) =>
  page.run<[string, string][]>(`[...${BAR}.querySelectorAll("a, button")].map((one) => [one.innerText.replace(/\\s+/g, " ").trim(), one.href ? new URL(one.href).host === location.host ? new URL(one.href).pathname : one.href : one.lang])`);
const press = async (page: Page, selector: string) => {
  const [x, y] = await page.run<[number, number]>(`(() => { const { x, y, width, height } = ${BAR}.querySelector("${selector}").getBoundingClientRect(); return [x + width / 2, y + height / 2]; })()`);
  await page.mouse([[x, y]]);
};

describe("la barra", () => {
  const code = project(content, "quixote-gpt").code;

  test("lleva al portfolio, a la página del proyecto y al código", () =>
    visit(SIZES.compu, "/quixote-gpt/", async (page) => {
      expect(await seen(page)).toEqual([[`${content.site.name} quixote-gpt`, "/"], ["About this project", "/work/quixote-gpt/"], ["Code", code], ["ES", "es"]]);
    }));

  test("habla el idioma de la demo, y le avisa cuando alguien lo cambia", () =>
    visit(SIZES.compu, "/quixote-gpt/?lang=en&otro=1#abajo", async (page) => {
      await press(page, "button");
      await page.until(`${BAR}.querySelector("button").innerText === "EN"`);
      expect(await seen(page)).toEqual([[`${content.site.name} quixote-gpt`, "/es/"], ["Sobre este proyecto", "/es/work/quixote-gpt/"], ["Código", code], ["EN", "en"]]);
      expect(await page.run("heard")).toEqual(["es"]);
      expect(await page.run("location.search + location.hash"), "al recargar, queda el que se eligió").toBe("?lang=es&otro=1#abajo");
      await page.run(`document.documentElement.lang = "en"`); // también sigue a la demo si cambia por su cuenta
      await page.until(`${BAR}.querySelector("button").innerText === "ES"`);
    }));

  test("arranca en el idioma del link, aunque la demo todavía no haya elegido", () =>
    visit(SIZES.compu, "/digit-lens/?lang=en", async (page) => {
      expect((await seen(page))[1]).toEqual(["About this project", "/work/digit-lens/"]);
    }));

  test("está desde el principio, a todo el ancho, y la demo sabe que está", () =>
    visit(SIZES.compu, "/quixote-gpt/", async (page) => {
      expect(await page.run("first"), "antes que la demo").toBe("demo-bar");
      const [left, top, width, height] = await page.run<number[]>(`(({ x, y, width, height }) => [x, y, width, height])(document.querySelector("demo-bar").getBoundingClientRect())`);
      expect([left, top, width]).toEqual([0, 0, SIZES.compu.width]);
      expect(await page.run(`getComputedStyle(document.documentElement).getPropertyValue("--frame-bar")`)).toBe(`${height}px`);
      expect(await page.run(`document.body.getBoundingClientRect().top`), "la demo empieza donde termina la barra").toBe(height);
      expect(await page.run(`getComputedStyle(document.querySelector("#mine")).visibility`)).toBe("hidden");
    }));

  test("lleva el color del proyecto, con un texto que se lee", () =>
    visit(SIZES.compu, "/digit-lens/", async (page) => {
      const { color } = project(content, "digit-lens");
      const hex = (what: string) => page.run<string>(`"#" + getComputedStyle(${BAR}.querySelector("nav"))["${what}"].match(/\\d+/g).slice(0, 3).map((one) => (+one).toString(16).padStart(2, "0")).join("")`);
      expect(await hex("backgroundColor")).toBe(color);
      expect(await hex("color")).toBe(inkOn(color));
      expect(contrast(color, inkOn(color))).toBeGreaterThan(4.5);
    }));

  test("lo que se teclea en la barra no llega a la demo, y un click no le saca el teclado", () =>
    visit(SIZES.compu, "/quixote-gpt/", async (page) => {
      await press(page, "button");
      await page.press("ArrowLeft");
      expect(await page.run("heard"), "después de un click, el teclado sigue siendo de la demo").toEqual(["es", "ArrowLeft"]);
      await page.run(`${BAR}.querySelector("button").focus()`);
      await page.press("ArrowRight");
      await page.press("Enter");
      expect(await page.run("heard"), "con el foco en la barra, no").toEqual(["es", "ArrowLeft", "en"]);
    }));

  test.each(["secreto", "ajeno"])("con un proyecto que no es público (%s) no hace nada", (id) =>
    visit(SIZES.compu, `/${id}/`, async (page) => {
      expect(await page.run(`[!!document.querySelector("demo-bar"), "framed" in document.documentElement.dataset, "demoFrame" in self]`)).toEqual([false, false, false]);
    }));

  test.each([[320, "en"], [320, "es"], [390, "es"], [820, "es"], [1440, "es"]])("entra entera en %i de ancho, en %s", (width, lang) =>
    visit({ width, height: 800 }, `/rl-vs-evolution-cars/?lang=${lang}`, async (page) => {
      await page.run(`document.documentElement.lang = "${lang}"`);
      await page.run("new Promise(requestAnimationFrame).then(() => true)");
      const boxes = await page.run<{ left: number; right: number; height: number; lines: number; cut: boolean }[]>(`[...${BAR}.querySelectorAll("a, button")].map((one) => {
        const { left, right, height } = one.getBoundingClientRect();
        return { left, right, height, cut: [one, ...one.querySelectorAll("*")].some((some) => some.scrollWidth > some.clientWidth + 1 && getComputedStyle(some).display !== "inline"), lines: 1 };
      })`);
      expect(boxes).toHaveLength(4);
      for (const [at, box] of boxes.entries()) {
        expect(box.left, "no se pisan").toBeGreaterThanOrEqual(at ? boxes[at - 1]!.right : 0);
        expect(box.right).toBeLessThanOrEqual(width);
        expect(box.height, "se acierta con el dedo").toBeGreaterThanOrEqual(44);
        expect(box.cut, "ningún texto cortado").toBe(false);
      }
    }));

  test("pesa poco: la demo la espera para dibujarse", async () => {
    const text = await (await fetch(`${base}/frame.js`)).text();
    expect(text.length).toBeLessThan(20_000);
    expect(text, "lo que no es público no viaja").not.toContain("secreto");
  });
});

const WAIT = `document.querySelector("demo-wait").shadowRoot`;
const text = (page: Page) => page.run<string>(`${WAIT}.querySelector("section").innerText.replace(/\\s+/g, " ").trim()`);
const done = (page: Page) => page.until(`!document.querySelector("demo-wait")`, "que se vaya la espera");
/** Adelanta el reloj de la página, para no esperar de verdad. */
const CLOCK = `self.late = 0; const now = performance.now.bind(performance); performance.now = () => now() + late * 1000;`;
const later = async (page: Page, seconds: number, says: RegExp) => {
  await page.run(`late = ${seconds}`);
  await page.until(`${says}.test(${WAIT}.querySelector("section").innerText)`, `que diga ${says}`);
};

describe("la espera", () => {
  const start = (what = "python", options = "") => `self.waiting = demoFrame.wait(document.querySelector("#box"), "${what}"${options}); true`;

  test("tapa el lugar vacío con la grabación, y dice qué se espera y cuánto falta", () =>
    visit({ ...SIZES.compu, before: CLOCK }, "/quixote-gpt/", async (page) => {
      await page.run(start());
      const same = `(() => { const [a, b] = ["#box", "demo-wait"].map((one) => document.querySelector(one).getBoundingClientRect()); return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height; })()`;
      expect(await page.run(same), "ocupa justo ese lugar").toBe(true);
      expect(await page.run(`${WAIT}.querySelector("video").src`)).toMatch(/quixote-gpt-clip\.en-.*\.mp4$/);
      expect(await page.run(`(({ muted, loop, playsInline }) => muted && loop && playsInline)(${WAIT}.querySelector("video"))`)).toBe(true);
      expect(await text(page)).toMatch(/^Loading Python in your browser. This is a recording. About 1[45] seconds left$/);
      await later(page, 6, /About [789] seconds left/);
      await later(page, 14, /Almost there/);
      await later(page, 40, /Taking longer than usual/);
      expect(await page.run(`${WAIT}.querySelector("i").style.scale`), "la línea nunca llega al final sola").toMatch(/^0\.9\d* 1$/);
    }));

  test("si la demo dice cuánto mide la grabación, mide eso y arranca donde el lugar", () =>
    visit(SIZES.compu, "/quixote-gpt/", async (page) => {
      await page.run(`document.querySelector("#box").style.setProperty("--film-height", "150px"); true`);
      await page.run(start());
      expect(await page.run(`${WAIT}.querySelector("video").getBoundingClientRect().height`)).toBe(150);
      expect(await page.run(`${WAIT}.querySelector("video").getBoundingClientRect().top === document.querySelector("#box").getBoundingClientRect().top`)).toBe(true);
    }));

  test("cuando la demo está, se va y se ve la demo", () =>
    visit(SIZES.compu, "/quixote-gpt/", async (page) => {
      await page.run(start());
      await page.run("waiting.done(), waiting.done(), true"); // dos veces no rompe nada
      await done(page);
      expect(await page.run(`document.querySelector("#box").childElementCount`)).toBe(0);
    }));

  test("si no arranca, lo dice y la grabación queda", () =>
    visit({ ...SIZES.compu, before: CLOCK }, "/quixote-gpt/", async (page) => {
      await page.run(start());
      await page.run("waiting.fail(), true");
      expect(await text(page)).toBe("The demo didn’t start in this browser. This is a recording.");
      await page.run("late = 60");
      await page.run("new Promise((ok) => setTimeout(ok, 1200)).then(() => true)");
      expect(await text(page), "ya no cuenta").toBe("The demo didn’t start in this browser. This is a recording.");
      expect(await page.run(`${WAIT}.querySelector("video").src`)).toMatch(/clip/);
      await page.run("waiting.done(), true"); // y si al final arranca, se va
      await done(page);
    }));

  test("cambia de idioma con la página, y la grabación también", () =>
    visit(SIZES.compu, "/quixote-gpt/", async (page) => {
      await page.run(start("server"));
      expect(await text(page)).toMatch(/^Waking up the free server. This is a recording. About 4[45] seconds left$/);
      await page.run(`document.documentElement.lang = "es"`);
      await page.until(`/castellano|Despertando/.test(${WAIT}.querySelector("section").innerText)`);
      expect(await text(page)).toMatch(/^Despertando el servidor gratis. Esto es una grabación. Faltan unos 4\d segundos$/);
      expect(await page.run(`${WAIT}.querySelector("video").src`)).toMatch(/quixote-gpt-clip\.es-/);
      await page.run("waiting.fail(), true");
      expect(await text(page)).toBe("El servidor no despertó. Esto es una grabación. Recargá la página en unos minutos para probar la demo.");
    }));

  test("a quien pidió menos movimiento le queda la imagen quieta", () =>
    visit({ ...SIZES.compu, calm: true }, "/quixote-gpt/", async (page) => {
      await page.run(start());
      expect(await page.run(`!!${WAIT}.querySelector("video")`)).toBe(false);
      expect(await page.run(`${WAIT}.querySelector("img").src`)).toMatch(/quixote-gpt-poster\.en-/);
      await page.run("waiting.done(), true");
      await done(page);
    }));

  test("sin grabación es solo un renglón, que no tapa nada", () =>
    visit(SIZES.celular, "/digit-lens/?lang=es", async (page) => {
      await page.run(start("server", ", { film: false }"));
      expect(await text(page)).toMatch(/^Despertando el servidor gratis\. Faltan unos 4\d segundos$/);
      expect(await page.run(`!!${WAIT}.querySelector("video, img")`)).toBe(false);
      expect(await page.run(`document.querySelector("demo-wait").offsetHeight`)).toBeLessThan(90);
      await page.run("waiting.done(), true");
      await done(page);
    }));

  test("si la grabación no baja, la espera sigue", async () => {
    const page = await chrome.page({ ...SIZES.compu, blocked: "*.mp4" });
    await page.goto(`${base}/quixote-gpt/`);
    await page.run(start());
    await page.run("new Promise((ok) => setTimeout(ok, 400)).then(() => true)");
    expect(await text(page)).toMatch(/About 1\d seconds left/);
    expect(page.errors.filter((one) => !one.includes(".mp4"))).toEqual([]);
    await page.close();
  });

  test.each([[300, 300, "es"], [360, 306, "en"], [360, 306, "es"], [1120, 700, "es"]])("en %i por %i (%s) los textos entran y se leen", (width, height, lang) =>
    visit({ width: Math.max(width + 80, 380), height: 900 }, "/digit-lens/", async (page) => {
      await page.run(`document.body.style.cssText = "max-width:none;padding:20px"; document.querySelector("#box").style.cssText = "width:${width}px;height:${height}px"; document.documentElement.lang = "${lang}"`);
      await page.run(start("server"));
      await page.run("waiting.fail(), true"); // el texto más largo
      const out = await page.run<number[]>(`(() => { const box = document.querySelector("#box").getBoundingClientRect(); const band = ${WAIT}.querySelector("section").getBoundingClientRect(); return [band.left - box.left, box.right - band.right, box.bottom - band.bottom, band.height / box.height]; })()`);
      expect(out.slice(0, 3)).toEqual([0, 0, 0]);
      expect(out[3], "la grabación se sigue viendo").toBeLessThan(0.45);
      expect(await page.run(`(({ scrollWidth, clientWidth }) => scrollWidth <= clientWidth)(${WAIT}.querySelector("section"))`)).toBe(true);
    }));
});
