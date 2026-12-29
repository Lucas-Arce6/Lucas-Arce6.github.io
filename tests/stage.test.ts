/** La galería en 3D: la cinta, abrir un proyecto sin recargar y qué pasa cuando el 3D no puede. */
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { openChrome, type Page, type View } from "../scripts/chrome.ts";
import { addProject, copy } from "./content.ts";
import { serve, SIZES, still, tidy } from "./site.ts";

let chrome: Awaited<ReturnType<typeof openChrome>>;
let base: string; // seis proyectos
let nine: string;
let three: string;

const SMALL = { width: 900, height: 600 };

beforeAll(async () => {
  base = await serve(copy());
  const many = copy();
  for (const [at, id] of ["siete", "ocho", "nueve"].entries()) addProject(many, id, { published: `2025-0${at + 1}-10` });
  for (const one of many.projects) one.featured = one.id !== "nueve";
  nine = await serve(many);
  const few = copy();
  few.projects.splice(3);
  few.site.opensWith = few.projects[0]!.id;
  three = await serve(few);
  chrome = await openChrome();
});

afterAll(async () => {
  await chrome?.close();
  await tidy();
});

const LIVE = `document.documentElement.classList.contains("live")`;
const HERE = `document.querySelector(".reel li.here")?.dataset.id`;
const OPEN = (id: string) => `document.querySelector("main").dataset.id === "${id}" && !document.querySelector("main.opening") && document.querySelector(".work > video").getAttribute("aria-label")`;
const CENTER: [number, number] = [450, 240];

/** Espera a que un valor de la página no cambie en treinta cuadros seguidos: por ejemplo, a que hayan bajado las imágenes. */
const steady = (page: Page, value: string) => page.run(`new Promise((done) => {
  const start = performance.now(); let last = "", same = 0;
  (function look() {
    const now = JSON.stringify(${value}); same = now === last ? same + 1 : 0; last = now;
    if (same > 30 && performance.now() > start + 1500) done(true); else requestAnimationFrame(look);
  })();
})`);

async function visit<T>(path: string, todo: (page: Page) => Promise<T>, view: View = SMALL, site = base, live = true): Promise<T> {
  const page = await chrome.page({ scale: 0.5, ...view }); // sin placa de video, menos píxeles es menos espera
  try {
    await page.goto(site + path);
    if (live) await page.until(LIVE, "que aparezca la escena");
    await page.run("self.sameDocument = true"); // si la página se recarga, esto se pierde
    const result = await todo(page);
    expect(page.errors, `errores en ${path}`).toEqual([]);
    return result;
  } finally {
    await page.close();
  }
}

const same = (page: Page) => page.run<boolean>("self.sameDocument === true");
const click = (page: Page, selector: string) => page.run(`document.querySelector(${JSON.stringify(selector)}).click()`);
const tabTo = async (page: Page, selector: string) => {
  for (let i = 0; i < 40; i++) {
    await page.press("Tab");
    if (await page.run(`document.activeElement.matches(${JSON.stringify(selector)})`)) return;
  }
  throw new Error(`Con Tab no se llega a ${selector}`);
};

describe.concurrent("la cinta", () => {
  test("flechas, botones, rueda, arrastre y marcadores pasan de proyecto, dando la vuelta", async () => {
    await visit("/", async (page) => {
      expect(await page.run(HERE)).toBe("quixote-gpt");
      await page.press("ArrowRight");
      await page.until(`${HERE} === "invoice-inbox"`);
      await click(page, '[data-step="-1"]');
      await page.until(`${HERE} === "quixote-gpt"`);
      await click(page, '[data-step="-1"]');
      await page.until(`${HERE} === "text-to-sql-qlora"`, "dar la vuelta hacia la izquierda");
      await page.wheel(...CENTER, 100);
      await page.until(`${HERE} === "quixote-gpt"`, "que la rueda avance uno");
      await page.mouse([[450, 240], [380, 240], [300, 240], [220, 240], [160, 240]]);
      await page.until(`${HERE} === "invoice-inbox"`, "que el arrastre avance uno");
      expect(await page.run("location.pathname"), "soltar el arrastre no abre el proyecto").toBe("/");
      await page.run("new Promise((done) => setTimeout(done, 100))"); // el click que cierra un arrastre no cuenta: que ya haya pasado
      await click(page, '[data-tick="digit-lens"]');
      await page.until(`${HERE} === "digit-lens" && document.querySelector('[data-tick="digit-lens"]').matches(".on")`);
    });
  });

  test("con Tab, la cinta lleva al centro el proyecto que tiene el foco", async () => {
    await visit("/", async (page) => {
      await tabTo(page, 'a[href="/work/digit-lens/"]');
      await page.until(`${HERE} === "digit-lens"`);
    });
  });

  test("si la cinta se mueve con el foco en ella, Enter abre el proyecto que se ve", async () => {
    await visit("/", async (page) => {
      await tabTo(page, 'a[href="/work/quixote-gpt/"]');
      await page.press("ArrowRight");
      await page.until(`${HERE} === "invoice-inbox"`);
      await page.press("Enter");
      await page.until(OPEN("invoice-inbox"));
    });
  });

  test("un click en la pantalla del centro abre el proyecto, y en una del costado la trae", async () => {
    await visit("/", async (page) => {
      await page.run("new Promise((done) => setTimeout(done, 2500))"); // que termine la entrada
      await page.mouse([[880, 240]]);
      await page.until(`${HERE} === "invoice-inbox"`, "traer la del costado");
      await page.mouse([CENTER]);
      await page.until(OPEN("invoice-inbox"));
      expect(await same(page)).toBe(true);
    });
  });

  test("la pausa frena el video y no vuelve a andar solo", async () => {
    await visit("/", async (page) => {
      await click(page, "[data-pause]");
      expect(await page.run(`document.querySelector("[data-pause]").ariaLabel`)).toBe("Play video");
      await click(page, ".reel li.here a");
      await page.until(OPEN("quixote-gpt"));
      expect(await page.run(`document.querySelector("video").paused`)).toBe(true);
    });
  });

  test("el video se frena donde no se ve, y al volver a la cinta no trae el sonido", async () => {
    // El video de la cinta no está en la página: se lo busca por donde pasan todos.
    const before = `const { play } = HTMLMediaElement.prototype; HTMLMediaElement.prototype.play = function () { self.film = this; return play.call(this); };`;
    await visit("/", async (page) => {
      await page.until("self.film && !self.film.paused");
      await click(page, 'nav a[href="/about/"]');
      await page.until("self.film.paused", "que se frene en Sobre mí");
      await click(page, 'nav a[href="/"]');
      await page.until("!self.film.paused", "que siga en la cinta");
      await click(page, ".reel li.here a");
      await page.until(OPEN("quixote-gpt"));
      await page.run("self.film.muted = false");
      await page.run("history.back()");
      await page.until(`document.querySelector("main.home:not(.coming)")`);
      expect(await page.run("self.film.muted")).toBe(true);
    }, { ...SMALL, before });
    await visit("/list/", async (page) => {
      await page.run("new Promise((done) => setTimeout(done, 1200))");
      expect(await page.run("!self.film || self.film.paused"), "la lista del celular no muestra la cinta").toBe(true);
    }, { ...SIZES.celular, before });
  });
});

describe.concurrent("de una página a otra", () => {
  test.each(Object.entries({ compu: SMALL, celular: SIZES.celular }))("sin recargar, con el título, el idioma y el foco en su lugar, en %s", async (_, view) => {
    await visit("/", async (page) => {
      const seen = () => page.run<string[]>(`[location.pathname, document.title.split(" | ")[0], document.documentElement.lang, document.activeElement.tagName]`);
      const videos = `document.querySelectorAll("video").length`;
      await tabTo(page, 'a[href="/work/quixote-gpt/"]');
      await page.press("Enter");
      await page.until(OPEN("quixote-gpt"));
      expect(await seen()).toEqual(["/work/quixote-gpt/", "Which letter comes next?", "en", "H1"]);
      await page.until(`!document.querySelector(".work > video").paused`, "que siga el video");
      expect(await page.run(videos)).toBe(1);

      await click(page, "a.next");
      await page.until(OPEN("invoice-inbox"));
      expect((await seen())[0]).toBe("/work/invoice-inbox/");
      expect(await page.run(videos)).toBe(1);

      await click(page, "a[hreflang]");
      await page.until(`document.documentElement.lang === "es" && ${OPEN("invoice-inbox")}`);
      expect(await seen()).toEqual(["/es/work/invoice-inbox/", "Facturas controladas antes de pagar", "es", "A"]);

      await page.run("history.back()");
      await page.until(`document.documentElement.lang === "en" && ${OPEN("invoice-inbox")}`);
      await page.run("history.go(-2)");
      await page.until(`location.pathname === "/" && document.querySelector("main.home:not(.coming)")`);
      expect(await page.run(HERE), "vuelve al proyecto que estaba mirando").toBe("invoice-inbox");
      expect(await page.run(`document.activeElement.closest("li")?.dataset.id`)).toBe("invoice-inbox");

      await click(page, 'nav a[href="/list/"]');
      await page.until(`document.querySelector("main.list")`);
      expect((await seen()).at(-1)).toBe("H1");
      await click(page, 'nav a[href="/about/"]');
      await page.until(`document.querySelector("main.about")`);
      expect((await seen())[0]).toBe("/about/");
      expect(await same(page), "nunca se recargó").toBe(true);
    }, view);
  });

  test("atrás, adelante o dos links seguidos en medio de la animación: gana la dirección", async () => {
    await visit("/", async (page) => {
      const settled = (path: string, main: string) => page.until(`location.pathname === "${path}" && document.querySelector(${JSON.stringify(`main${main}:not(.coming, .opening)`)}) && !document.querySelector(".leaving")`, `quedar en ${path}`);
      await click(page, ".reel li.here a");
      await page.until(`location.pathname === "/work/quixote-gpt/"`);
      await page.run("history.back()");
      await settled("/", ".home");
      // Vuelve apenas empieza a abrirse. Lo mira la página: preguntando desde acá, en un equipo cargado se puede pasar de largo.
      await page.run(`new Promise((done, fail) => {
        new MutationObserver((_, look) => { if (document.querySelector("main.opening")) { look.disconnect(); history.back(); done(true); } })
          .observe(document.body, { childList: true, subtree: true, attributeFilter: ["class"] });
        setTimeout(() => fail(new Error("Nunca empezó a abrirse")), 30_000);
        history.forward();
      })`);
      await page.until(`location.pathname === "/"`);
      await page.run("history.forward()");
      await settled("/work/quixote-gpt/", '[data-id="quixote-gpt"]');
      await page.run(`document.querySelector("a.next").click(); document.querySelector('nav a[href="/about/"]').click()`);
      await settled("/about/", ".about");
      await page.run(`document.querySelector('nav a[href="/list/"]').click(); setTimeout(() => document.querySelector('nav a[href="/"]').click(), 230)`);
      await settled("/", ".home");
      expect(await page.run(`document.querySelectorAll("main").length + document.querySelectorAll("header").length`)).toBe(2);
      expect(await page.run(HERE)).toBeTruthy();
      await click(page, ".reel li.here a");
      await page.until(`document.querySelector("main.work:not(.opening)")`);
      expect(await page.run(`[...document.querySelectorAll("video")].map((one) => one.src === new URL(one.currentSrc).href && !one.paused)`), "un video, y andando").toEqual([true]);
      expect(await same(page)).toBe(true);
    });
  });

  test("después de recargar un proyecto, atrás vuelve a la galería", async () => {
    await visit("/", async (page) => {
      await click(page, ".reel li.here a");
      await page.until(OPEN("quixote-gpt"));
      await page.run("self.before = true, location.reload()");
      await page.until(`!self.before && document.readyState === "complete" && document.querySelector("main.work")`);
      await page.run("history.back()");
      await page.until(`location.pathname === "/" && document.querySelector("main.home")`);
    });
  });

  test("entrar directo a cualquier página anda, y a un proyecto no le baja el 3D", async () => {
    await visit("/es/list/", async (page) => {
      await click(page, '.rows a[href="/es/work/digit-lens/"]');
      await page.until(OPEN("digit-lens"));
    });
    await visit("/about/", async (page) => {
      await click(page, 'nav a[href="/"]');
      await page.until(HERE);
    });
    await visit("/work/digit-lens/", async (page) => {
      await page.run("new Promise((done) => setTimeout(done, 600))");
      expect([...page.weight.keys()].filter((name) => name.includes("stage"))).toEqual([]);
      expect(await page.run(`document.querySelectorAll("canvas").length`)).toBe(0);
      await click(page, 'nav a[href="/"]');
      await page.until(LIVE, "que la galería aparezca al volver");
    }, SMALL, base, false);
  });

  test("si el equipo se traba justo cuando algo termina de moverse, se dibuja igual cómo quedó", async () => {
    await visit("/", async (page) => {
      await click(page, "[data-pause]");
      await click(page, 'nav a[href="/list/"]');
      await page.until(`document.querySelector("main.list")`);
      // Un tirón de un segundo a mitad de camino: el cuadro que sigue ya es el del final.
      await page.run("new Promise((done) => setTimeout(done, 250)).then(() => { const end = performance.now() + 1000; while (performance.now() < end); return true; })");
      const left = await still(page);
      await page.run(`dispatchEvent(new Event("resize"))`); // obliga a dibujar de nuevo
      expect(await still(page) === left, "en un celular, la cinta quedaba dibujada detrás de la lista").toBe(true);
    }, { width: 390, height: 844 });
  });

  test("si el equipo se traba apenas llega la página, y la escena ya no se movía, también", async () => {
    await visit("/", async (page) => {
      await click(page, "[data-pause]");
      await still(page);
      // La página tarda en bajar, y mientras tanto no se dibuja nada. Cuando llega, el navegador pasa un rato sin dar
      // cuadros (la placa está ocupada): el primero que da ya es el del final.
      await page.run(`(() => {
        const [ask, next] = [self.fetch, self.requestAnimationFrame.bind(self)];
        self.fetch = (...what) => new Promise((done) => setTimeout(done, 700)).then(() => ask(...what));
        let until = 0;
        self.requestAnimationFrame = (draw) => next(function wait(now) { performance.now() < until ? next(wait) : draw(now); });
        new MutationObserver((_, watch) => {
          if (!document.querySelector("main.list")) return;
          watch.disconnect();
          until = performance.now() + 1500; // más que cualquiera de los movimientos
        }).observe(document.body, { childList: true });
      })()`);
      await click(page, 'nav a[href="/list/"]');
      await page.until(`document.querySelector("main.list")`);
      const left = await still(page);
      await page.run(`dispatchEvent(new Event("resize"))`); // obliga a dibujar de nuevo
      expect(await still(page) === left, "la cinta quedaba dibujada detrás de la lista").toBe(true);
    }, { width: 390, height: 844 });
  });

  test("Ctrl y click, y los links de afuera, hacen lo de siempre", async () => {
    await visit("/", async (page) => {
      await page.run(`addEventListener("click", (event) => { self.stopped = event.defaultPrevented; event.preventDefault(); })`);
      await page.mouse([CENTER], { ctrl: true });
      await page.until("self.stopped === false", "que el sitio no se meta con Ctrl y click");
      await click(page, 'nav a[href="/about/"]');
      await page.until(`document.querySelector("main.about")`);
      await page.run("self.stopped = null");
      await click(page, '.intro a[href*="github.com"]');
      expect(await page.run("self.stopped")).toBe(false);
    });
  });

  test("si la página siguiente no baja, el link la abre como siempre", async () => {
    await visit("/", async (page) => {
      await page.run(`self.fetch = () => Promise.reject(new Error("sin red"))`);
      await click(page, 'nav a[href="/list/"]');
      await page.until(`location.pathname === "/list/" && !self.sameDocument && document.querySelector("main.list")`);
      await page.run("history.back()"); // y al volver, la galería no quedó a medio irse
      await page.until(`location.pathname === "/" && document.querySelector(".reel li.here a")?.checkVisibility({ opacityProperty: true }) && !document.querySelector(".leaving")`);
    });
  });

  test("una flecha mientras la pantalla vuelve a la cinta no se pierde", async () => {
    await visit("/", async (page) => {
      await click(page, ".reel li.here a");
      await page.until(OPEN("quixote-gpt"));
      await page.run("history.back()");
      await page.until(`document.querySelector("main.home.coming")`);
      await page.press("ArrowRight");
      await page.until(`${HERE} === "invoice-inbox"`);
    });
  });

  test("ir y volver muchas veces no acumula videos, lienzos ni texturas", async () => {
    const before = `for (const [make, drop] of [["createTexture", "deleteTexture"], ["createBuffer", "deleteBuffer"]]) {
      const { [make]: create, [drop]: remove } = WebGL2RenderingContext.prototype; self[make] = 0;
      WebGL2RenderingContext.prototype[make] = function () { self[make]++; return create.call(this); };
      WebGL2RenderingContext.prototype[drop] = function (one) { self[make]--; return remove.call(this, one); };
    }`;
    await visit("/", async (page) => {
      const round = async () => {
        await click(page, ".reel li.here a");
        await page.until(OPEN("quixote-gpt"));
        await page.run("history.back()");
        await page.until(`document.querySelector("main.home:not(.coming)")`);
      };
      const kept = () => page.run<number[]>(`[self.createTexture, self.createBuffer, document.querySelectorAll("video").length, document.querySelectorAll("canvas").length]`);
      await steady(page, "[self.createTexture, self.createBuffer]"); // que bajen todas las imágenes
      await round();
      const first = await kept();
      for (let i = 0; i < 4; i++) await round();
      expect(await kept()).toEqual(first);
    }, { ...SMALL, before });
  });

  /** Anota el video del sitio y, de cada imagen que sube a la placa, cuál fue. */
  const watch = `const make = Document.prototype.createElement;
    Document.prototype.createElement = function (tag, ...rest) { const made = make.call(this, tag, ...rest); if (tag === "video") self.film ??= made; return made; };
    self.pictures = {}; self.kept = 0;
    const { createTexture, deleteTexture } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.createTexture = function () { self.kept++; return createTexture.call(this); };
    WebGL2RenderingContext.prototype.deleteTexture = function (one) { self.kept--; return deleteTexture.call(this, one); };
    for (const name of ["texImage2D", "texSubImage2D"]) {
      const real = WebGL2RenderingContext.prototype[name];
      WebGL2RenderingContext.prototype[name] = function (...all) {
        const [, id, lang] = /([a-z0-9-]+)-poster\\.(en|es)/.exec(all.at(-1)?.src ?? "") ?? [];
        if (id) self.pictures[id] = lang;
        return real.apply(this, all);
      };
    }`;
  const inLang = (lang: string) => `document.documentElement.lang === "${lang}" && !document.querySelector(".leaving")`;
  const showing = (lang: string) => `Object.values(self.pictures).length > 2 && Object.values(self.pictures).every((one) => one === "${lang}")`;

  test("al cambiar de idioma, las imágenes y el video son los de ese idioma, sin acumular ninguna", async () => {
    await visit("/", async (page) => {
      const film = (lang: string) => `self.film.currentSrc.includes("quixote-gpt-clip.${lang}") && !self.film.paused`;
      await page.until(`${showing("en")} && ${film("en")}`);
      await steady(page, "self.kept"); // que bajen todas las imágenes
      const kept = await page.run("self.kept");
      for (const lang of ["es", "en"]) {
        await click(page, "a[hreflang]");
        await page.until(`${inLang(lang)} && ${showing(lang)} && ${film(lang)}`, `que la cinta pase a ${lang}`);
      }
      await page.until(`self.kept <= ${kept}`, "que se borren las imágenes que ya no se ven");

      // También con un proyecto abierto, y al volver de él.
      await click(page, ".reel li.here a");
      await page.until(OPEN("quixote-gpt"));
      await click(page, "a[hreflang]");
      await page.until(`${inLang("es")} && ${OPEN("quixote-gpt")} && ${film("es")}`);
      // La página de un proyecto no trae a los demás: el siguiente tiene que llegar igual en el idioma nuevo.
      const following = await page.run<string>(`document.querySelector(".next").href.split("/").at(-2)`);
      await click(page, ".next");
      await page.until(OPEN(following));
      expect(await page.run(`[self.pictures["${following}"], self.film.currentSrc.includes("${following}-clip.es")]`)).toEqual(["es", true]);
      await click(page, 'header a[href="/es/"]');
      await page.until(`document.querySelector("main.home:not(.coming)") && self.film.currentSrc.includes("${following}-clip.es")`);
      // La que quedó atrás de todo no se dibuja, y su imagen nueva sube recién cuando aparece: hay que dar la vuelta entera.
      for (const id of await page.run<string[]>(`[...document.querySelectorAll("[data-tick]")].map((one) => one.dataset.tick)`)) {
        await click(page, `[data-tick="${id}"]`);
        await page.until(`${HERE} === "${id}" && self.pictures["${id}"] === "es"`, `ver ${id} en castellano`);
      }
      expect(await same(page)).toBe(true);
    }, { ...SMALL, before: watch });
  });

  test("una imagen del otro idioma que llega tarde no pisa a la que corresponde", async () => {
    const late = `const decode = HTMLImageElement.prototype.decode;
      HTMLImageElement.prototype.decode = async function () { if (this.src.includes("poster.es")) await new Promise((done) => setTimeout(done, 900)); return decode.call(this); };`;
    await visit("/", async (page) => {
      await page.until(showing("en"));
      await click(page, "a[hreflang]");
      await page.until(inLang("es"));
      await click(page, "a[hreflang]");
      await page.until(inLang("en"));
      await page.run("new Promise((done) => setTimeout(done, 2500))");
      expect(new Set(await page.run<string[]>("Object.values(self.pictures)"))).toEqual(new Set(["en"]));
    }, { ...SMALL, before: watch + late });
  });

  test("una imagen que no bajó se vuelve a pedir al pasar de página", async () => {
    const cut = `const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src"); self.cuts = 0;
      Object.defineProperty(HTMLImageElement.prototype, "src", { ...src, set(url) { src.set.call(this, url.includes("invoice-inbox-poster.es") && !self.cuts++ ? "data:image/png;base64,AAAA" : url); } });`;
    await visit("/", async (page) => {
      await page.until(showing("en"));
      await click(page, "a[hreflang]");
      await page.until("self.cuts > 0", "que falle una");
      await click(page, 'nav a[href="/es/list/"]');
      await page.until(`document.querySelector("main.list") && self.pictures["invoice-inbox"] === "es"`);
    }, { ...SMALL, before: watch + cut });
  });

  test("el CV se abre como una hoja aparte, y Atrás vuelve a la galería", async () => {
    await visit("/", async (page) => {
      await click(page, 'nav a[href="/about/"]');
      await page.until(`document.querySelector("main.about:not(.coming)")`);
      await click(page, 'a[href="/cv/"]');
      await page.until(`location.pathname === "/cv/" && document.readyState === "complete"`);
      expect(await page.run(`[document.querySelectorAll("canvas, video").length, document.documentElement.className]`)).toEqual([0, "js"]);
      await page.run("history.back()");
      await page.until(`location.pathname === "/about/" && document.querySelector(".live main.about:not(.coming)")`, "que vuelva Sobre mí, con su escena");
      await click(page, 'nav a[href="/"]');
      await page.until(HERE);
    }, SMALL);
  });

  test("al girar o achicar la pantalla con un proyecto abierto, no queda nada corrido", async () => {
    await visit("/", async (page) => {
      await click(page, ".reel li.here a");
      await page.until(OPEN("quixote-gpt"));
      await page.resize(500, 800);
      await page.until(`document.querySelector("canvas").width === 500 * devicePixelRatio`, "que el dibujo tome el tamaño nuevo");
      expect(await page.run("document.documentElement.scrollWidth")).toBeLessThanOrEqual(500);
      await page.run("history.back()");
      await page.until(`document.querySelector("main.home:not(.coming)") && ${HERE} === "quixote-gpt"`);
    });
  });
});

describe.concurrent("con otra cantidad de proyectos", () => {
  test("con nueve, la cinta lleva ocho y el noveno se abre igual", async () => {
    await visit("/", async (page) => {
      expect(await page.run(`document.querySelectorAll("[data-tick]").length`)).toBe(8);
      const last = await page.run<string>(`fetch("/list/").then((one) => one.text()).then((text) => { const ids = [...new DOMParser().parseFromString(text, "text/html").querySelectorAll("li[data-id]")].map((one) => one.dataset.id); return ids.find((id) => !document.querySelector('[data-tick="' + id + '"]')); })`);
      const before = await page.run<string>(`fetch("/list/").then((one) => one.text()).then((text) => { const ids = [...new DOMParser().parseFromString(text, "text/html").querySelectorAll("li[data-id]")].map((one) => one.dataset.id); return ids[ids.indexOf("${last}") - 1]; })`);
      await click(page, `[data-tick="${before}"]`);
      await page.until(`${HERE} === "${before}"`);
      await click(page, ".reel li.here a");
      await page.until(OPEN(before));
      await click(page, "a.next");
      await page.until(OPEN(last), "abrir el que no está en la cinta");
      expect(await page.run(`document.querySelector(".work > video").checkVisibility({ visibilityProperty: true })`)).toBe(true);
      await click(page, 'nav a[href="/list/"]');
      await page.until(`document.querySelector("main.list:not(.coming)")`);
      await click(page, `.rows li[data-id="${last}"] a`);
      await page.until(OPEN(last), "abrirlo desde la lista");
      await click(page, 'nav a[href="/"]');
      await page.until(`document.querySelector("main.home:not(.coming)") && ${HERE}`);
      expect(await same(page)).toBe(true);
    }, SMALL, nine);
  });

  test("con tres, la vuelta sigue andando", async () => {
    await visit("/", async (page) => {
      const seen = new Set([await page.run<string>(HERE)]);
      for (let i = 0; i < 3; i++) {
        const before = await page.run<string>(HERE);
        await page.press("ArrowRight");
        await page.until(`${HERE} !== "${before}"`);
        seen.add(await page.run<string>(HERE));
      }
      expect(seen.size).toBe(3);
    }, SMALL, three);
  });
});

describe.concurrent("cuando el 3D no puede, queda la galería plana andando", () => {
  const flatWorks = async (page: Page) => {
    await page.until(`!document.documentElement.matches(".stage, .live") && document.querySelector(".reel li.here")`, "la galería plana");
    expect(await page.run(`document.querySelectorAll("canvas").length`)).toBe(0);
    await page.press("ArrowRight");
    await page.until(`${HERE} === "invoice-inbox"`);
    await page.until(`document.querySelector(".reel li.here .screen").checkVisibility({ opacityProperty: true })`);
  };

  test("sin WebGL", () => visit("/", flatWorks, { ...SMALL, flat: true }, base, false));
  test("con WebGL prohibido recién al pedirlo", () =>
    visit("/", async (page) => {
      await flatWorks(page);
      page.errors.length = 0; // Three.js avisa por la consola
    }, { ...SMALL, before: "HTMLCanvasElement.prototype.getContext = () => null;" }, base, false));
  test("con movimiento reducido", () => visit("/", flatWorks, { ...SMALL, calm: true }, base, false));
  test("si la escena no baja", () =>
    visit("/", async (page) => {
      await flatWorks(page);
      page.errors.length = 0; // el navegador anota el archivo que no bajó
    }, { ...SMALL, blocked: "*stage-*.js" }, base, false));
  test("si la escena falla al dibujar", () =>
    visit("/", async (page) => {
      await flatWorks(page);
      page.errors.length = 0; // el error queda anotado en la consola
    }, { ...SMALL, before: `WebGL2RenderingContext.prototype.drawElements = () => { throw new Error("roto"); };` }, base, false));
  test("si va demasiado lenta", () => visit("/", flatWorks, { ...SMALL, before: "self.patience = 0.001;" }, base, false));

  test("si la persona pide menos movimiento con la galería abierta, todo se frena", async () => {
    await visit("/", async (page) => {
      await page.calm();
      await flatWorks(page);
      expect(await page.run(`document.querySelector("[data-pause]").ariaLabel`)).toBe("Play video");
      expect(await page.run(`[...document.querySelectorAll("video")].filter((one) => !one.paused).length`)).toBe(0);
    });
  });

  test("si la placa se reinicia con un proyecto abierto, el proyecto queda entero y atrás vuelve", async () => {
    await visit("/", async (page) => {
      await click(page, ".reel li.here a");
      await page.until(OPEN("quixote-gpt"));
      await page.run(`document.querySelector("#scene").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()`);
      await page.until(`!document.querySelector("canvas")`);
      expect(await page.run(`[...document.querySelectorAll("video")].map((one) => one.controls && one.checkVisibility({ visibilityProperty: true, opacityProperty: true }))`)).toEqual([true]);
      await page.until(`!document.querySelector("video").paused`);
      await page.run("history.back()");
      await page.until(`!self.sameDocument && document.querySelector("main.home")`);
      page.errors.length = 0;
    });
  });

  test("si la placa se reinicia, también después de haber cambiado de página", async () => {
    await visit("/", async (page) => {
      await click(page, 'nav a[href="/list/"]');
      await page.until(`document.querySelector("main.list")`);
      await page.run(`document.querySelector("#scene").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()`);
      await page.until(`!document.documentElement.matches(".stage") && document.querySelector(".rows video")`, "la lista plana");
      await page.run("history.back()");
      await page.until(`!self.sameDocument && document.querySelector("main.home")`, "que atrás muestre la galería de nuevo");
      page.errors.length = 0; // Three.js avisa por la consola que perdió la placa
    });
  });
});
