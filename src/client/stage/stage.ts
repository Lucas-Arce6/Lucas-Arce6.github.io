/** La galería en 3D: qué proyecto está al centro, qué hace cada gesto y qué se ve en cada página.
 *
 * El texto y los links son los de la página. La escena va detrás y sigue a la cinta, y la cinta sigue a la persona. */
import { label, play, playback, video } from "../player.ts";
import { around, glide, out, rest, type Ribbon, ring, Tweens } from "./motion.ts";
import { createPace } from "./pace.ts";
import { type Box, createScene, type State } from "./scene.ts";
import { travel } from "./travel.ts";

export type View = "home" | "list" | "about" | "work";

const SHARPNESS = [1.75, 1.25, 1, 0.75]; // píxeles por punto: si va lenta, baja un escalón
const WHEEL = { most: 160, turn: 0.0021, line: 30, quiet: 140 };

const root = document.documentElement;
const main = () => document.querySelector("main")!;
const view = () => main().classList[0] as View;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Arma la escena y devuelve cómo desarmarla. `fall` se llama si no puede seguir. */
export function raise(fall: () => void): () => void {
  const canvas = document.createElement("canvas");
  canvas.id = "scene";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  let scene: ReturnType<typeof createScene>;
  try {
    scene = createScene(canvas);
  } catch (error) {
    canvas.remove();
    throw error;
  }
  const off = new AbortController();
  const listen = { signal: off.signal };

  const state: State = {
    pos: 0, speed: 0, time: 0, intro: 0, about: 0, list: 0, open: 0, room: 0, tint: 1, sink: 0, draw: 0, mouseX: 0, mouseY: 0,
  };
  const ribbon: Ribbon = { pos: 0, target: 0, speed: 0 };
  const tweens = new Tweens<keyof State>(state);

  // ---- Los proyectos y su lugar en la vuelta
  let order: string[] = [];
  let active = "";
  const clips = new Map<string, string>();
  const missing = new Set<string>(); // las imágenes que no bajaron
  const at = (step: number) => order[((Math.round(step) % order.length) + order.length) % order.length] ?? "";

  const clipOf = (item: HTMLElement, from: string) => new URL(item.querySelector<HTMLElement>("[data-clip]")!.dataset.clip!, from).href;
  const listed = (page: ParentNode) => [...page.querySelectorAll<HTMLElement>("li[data-id]")];

  /** Aprende los proyectos que trae la página y los pone en la cinta. */
  function learn(): void {
    const items = listed(main());
    if (!items.length) return void translate();
    const ids = items.map((item) => item.dataset.id!);
    if (ids.length !== order.length || ids.some((id) => !order.includes(id))) {
      const keep = active;
      order = ring(ids);
      const details = new Map(items.map((item) => [item.dataset.id!, item]));
      scene.arrange(order.map((id) => {
        const { dataset, style } = details.get(id)!;
        return { id, color: dataset.color!, shape: Number(style.getPropertyValue("--shape")) };
      }));
      ribbon.pos = ribbon.target = Math.max(0, order.indexOf(keep));
      if (keep && !order.includes(keep)) state.open = 0; // el que estaba abierto no va en esta cinta
    }
    dress(items, location.href);
  }

  let spoken = ""; // el idioma de las imágenes y los videos de la cinta

  /** Les pone a los proyectos de la cinta las imágenes y los videos de una página. Si ya los tienen, no hace nada. */
  function dress(items: HTMLElement[], from: string): void {
    spoken = root.lang;
    const fresh = items.filter((item) => clips.get(item.dataset.id!) !== clipOf(item, from) || missing.delete(item.dataset.id!));
    // Primero la imagen del centro, después las de al lado y al final el resto.
    const far = (item: HTMLElement) => Math.abs(around(order.indexOf(item.dataset.id!) - ribbon.target, order.length));
    void fresh.sort((a, b) => far(a) - far(b)).reduce(async (before, item) => {
      const id = item.dataset.id!;
      const clip = clipOf(item, from);
      clips.set(id, clip);
      const image = new Image();
      const url = new URL(item.querySelector("img")!.getAttribute("src")!, from).href;
      await before;
      image.src = url;
      await image.decode().catch(() => {});
      if (off.signal.aborted || clips.get(id) !== clip) return; // ya cambió el idioma otra vez
      if (!image.naturalWidth) return void missing.add(id); // no bajó: queda como estaba, y se vuelve a pedir en la próxima página
      scene.picture(id, image);
      wake(600);
    }, Promise.resolve());
  }

  /** Un proyecto y "Sobre mí" no traen a los demás: si el idioma cambió en una de esas páginas, se los pide a la lista. */
  async function translate(): Promise<void> {
    const lang = root.lang;
    if (!order.length || lang === spoken) return;
    const from = document.querySelector<HTMLAnchorElement>('nav a[href*="/list/"]')!.href;
    const text = await fetch(from).then((answer) => (answer.ok ? answer.text() : ""), () => ""); // sin red, cambia al volver a la cinta
    const items = listed(new DOMParser().parseFromString(text, "text/html")).filter((item) => order.includes(item.dataset.id!));
    if (!off.signal.aborted && root.lang === lang && lang !== spoken && items.length) dress(items, from);
  }

  /** Marca en la página el proyecto que está al centro. */
  function mark(): void {
    for (const one of main().querySelectorAll<HTMLElement>("[data-id], [data-tick]"))
      one.classList.toggle(one.dataset.tick ? "on" : "here", (one.dataset.tick ?? one.dataset.id) === active);
  }

  const goTo = (id: string) => {
    if (order.includes(id)) ribbon.target = Math.round(ribbon.target + around(order.indexOf(id) - ribbon.target, order.length));
    wake();
  };
  const step = (by: number) => {
    ribbon.target = Math.round(ribbon.target) + by;
    wake();
  };

  // ---- El video: uno solo, en la pantalla del centro cuando la cinta frena
  let mounted = false; // true: ya no está en la cinta sino en la página del proyecto
  function film(): void {
    if (mounted) return;
    if (playback.paused || !(showing() || view() === "work")) return video.pause();
    const clip = clips.get(active);
    const still = Math.abs(ribbon.target - ribbon.pos) < 0.35;
    const loaded = video.src === clip;
    scene.project(still && clip ? active : null, video);
    if (still && clip && (!loaded || video.paused)) play(clip);
  }

  /** La cinta se ve en el inicio y, si hay lugar al costado, en la lista. */
  const showing = () => view() === "home" || (view() === "list" && scene.isWide());

  const place = () => main().querySelector("video");
  /** El proyecto de la página es el que está al centro de la cinta. */
  const matches = () => view() === "work" && active === main().dataset.id;

  /** El video sigue andando en su lugar de la página, ahora con controles. */
  function mount(): void {
    const here = place();
    if (!here || mounted) return;
    scene.project(null, video);
    for (const { name, value } of here.attributes) if (!["src", "preload"].includes(name)) video.setAttribute(name, value);
    video.removeAttribute("aria-hidden");
    video.controls = true;
    here.replaceWith(video);
    mounted = true;
    if (!playback.paused) play(here.src);
    else if (video.src !== here.src) video.src = here.src;
    wake();
  }

  function unmount(): void {
    if (!mounted) return;
    const hole = document.createElement("div"); // deja su lugar hasta que la página termine de irse
    hole.style.cssText = `width:${video.offsetWidth}px;height:${video.offsetHeight}px;margin:0 auto`;
    video.replaceWith(hole);
    video.controls = false;
    video.muted = true; // en su página, la persona pudo haberle puesto sonido
    video.setAttribute("aria-hidden", "true");
    mounted = false;
  }

  let frozen: Box | null = null; // dónde estaba la pantalla abierta, mientras su página se va
  function rectangle(): Box | null {
    const { left, top, width, height } = place()?.getBoundingClientRect() ?? {};
    return width ? { left: left!, top: top!, width, height: height! } : null;
  }

  // ---- Pasar de una página a otra
  let turn = 0; // cada viaje invalida al anterior

  function leave(): void {
    turn++;
    held = null;
    if (state.open && matches()) frozen = rectangle();
    unmount();
    wake();
  }

  async function arrive(): Promise<void> {
    const mine = ++turn;
    const current = () => mine === turn && !off.signal.aborted;
    const to = view();
    const page = main();
    learn();
    if (!state.open) active = at(ribbon.target);
    mark();
    const controls = page.querySelector<HTMLElement>(".controls");
    if (controls) {
      controls.hidden = false;
      label(controls.querySelector<HTMLButtonElement>("[data-pause]")!);
    }
    wake();

    const inRoom = to === "work" ? 1 : 0;
    void tweens.to("list", to === "list" ? 1 : 0, 800);
    void tweens.to("about", to === "about" ? 1 : 0, 1300);
    void tweens.to("room", inRoom, 850);
    void tweens.to("sink", inRoom, 900);
    if (to === "about") state.draw = 0;
    if (inRoom) {
      page.classList.add("coming", "opening");
      const style = getComputedStyle(root);
      scene.paint(style.getPropertyValue("--room").trim(), style.getPropertyValue("--ink").trim());
      state.tint = state.room < 0.02 ? 1 : 0; // desde el paisaje, el color ya es el de la sala
      void tweens.to("tint", 1, 700);
    }

    // La pantalla que estaba abierta vuelve a la cinta. El texto nuevo espera a que le deje lugar.
    if (state.open && !inRoom) {
      page.classList.add("coming");
      void pause(520).then(() => page.classList.remove("coming"));
    }
    if (state.open && !matches()) await tweens.to("open", 0, inRoom ? 520 : 800);
    if (!current()) return;
    if (!inRoom) {
      frozen = null;
      if (to !== "about") return;
      await pause(500);
      if (current()) void tweens.to("draw", 1, 2600, (t) => 1 - (1 - t) ** 2.2);
      return;
    }

    // A un proyecto: la cinta lo trae al centro y su pantalla se estira hasta su lugar en la página.
    const id = page.dataset.id!;
    if (order.includes(id)) {
      goTo(id);
      for (let i = 0; i < 40 && Math.abs(ribbon.pos - ribbon.target) > 0.04; i++) await pause(25);
      if (!current()) return;
      ribbon.pos = ribbon.target;
      active = id;
    }
    frozen = null;
    void pause(state.open < 0.6 ? 420 : 0).then(() => page.classList.remove("coming"));
    if (state.open < 1) await tweens.to("open", 1, 900);
    if (!current()) return;
    mount();
    page.classList.remove("coming", "opening");
  }

  // ---- Los gestos
  let held: { x: number; from: number; moved: number; speed: number; lastX: number; lastAt: number } | null = null;
  let dragged = false; // el click que viene es el final de un arrastre
  let wheel: { from: number; at: number } | null = null;
  const mouse = { x: 0, y: 0 };
  const control = (target: EventTarget | null) => (target as Element).closest?.("button, .ticks, header, .button");

  addEventListener("pointerdown", (event) => {
    dragged = false;
    if (view() !== "home" || event.button || !order.length || control(event.target)) return;
    held = { x: event.clientX, from: ribbon.target, moved: 0, speed: 0, lastX: event.clientX, lastAt: event.timeStamp };
  }, listen);
  addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") Object.assign(mouse, { x: (event.clientX / innerWidth) * 2 - 1, y: (event.clientY / innerHeight) * 2 - 1 });
    if (held) {
      const moved = event.clientX - held.x;
      held.moved = Math.max(held.moved, Math.abs(moved));
      held.speed = (event.clientX - held.lastX) / Math.max(1, event.timeStamp - held.lastAt);
      Object.assign(held, { lastX: event.clientX, lastAt: event.timeStamp });
      if (held.moved > 6) ribbon.target = held.from - moved / scene.step();
    } else if (view() === "home" && event.pointerType === "mouse")
      main().style.cursor = scene.hit(event.clientX, event.clientY, ribbon.pos) ? "pointer" : "grab";
    wake();
  }, listen);
  const release = () => {
    if (!held) return;
    const { from, moved, speed } = held;
    held = null;
    if (moved <= 6) return;
    dragged = true;
    setTimeout(() => (dragged = false)); // si no hubo click, el próximo es de verdad
    ribbon.target = rest(Math.round(from), ribbon.target - Math.max(-0.6, Math.min(0.6, speed * 0.35)));
  };
  addEventListener("pointerup", release, listen);
  addEventListener("pointercancel", release, listen);
  addEventListener("dragstart", (event) => view() === "home" && event.preventDefault(), listen);

  addEventListener("wheel", (event) => {
    if (view() !== "home" || event.ctrlKey) return;
    const turned = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    wheel ??= { from: Math.round(ribbon.target), at: 0 };
    ribbon.target += Math.max(-WHEEL.most, Math.min(WHEEL.most, turned * (event.deltaMode ? WHEEL.line : 1))) * WHEEL.turn;
    wheel.at = performance.now();
    wake();
  }, { ...listen, passive: true });

  addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by || view() !== "home") return;
    event.preventDefault();
    step(by);
    // Si el foco estaba en un proyecto, pasa al que se va a ver: Enter tiene que abrir ese.
    if (document.activeElement?.closest(".reel")) main().querySelector<HTMLElement>(`[data-id="${at(ribbon.target)}"] a`)?.focus({ preventScroll: true });
  }, listen);

  const pointed = (event: Event) => (event.target as Element).closest?.<HTMLElement>("li[data-id]");
  addEventListener("pointerover", (event) => {
    const row = pointed(event);
    if (row && view() === "list") goTo(row.dataset.id!);
  }, listen);
  addEventListener("focusin", (event) => {
    const item = pointed(event);
    if (item) goTo(item.dataset.id!);
  }, listen);

  // Un arrastre que termina sobre un link no lo abre: por eso se escucha antes que nadie.
  addEventListener("click", (event) => {
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();
  }, { ...listen, capture: true });
  addEventListener("click", (event) => {
    const target = event.target as Element;
    const button = target.closest<HTMLElement>("[data-step], [data-pause], [data-tick]");
    if (button?.dataset.step) return step(Number(button.dataset.step));
    if (button?.dataset.tick) return goTo(button.dataset.tick);
    if (button) {
      playback.paused = !playback.paused;
      label(button as HTMLButtonElement);
      return wake();
    }
    if (view() !== "home" || target.closest("a, header")) return;
    const id = scene.hit(event.clientX, event.clientY, ribbon.pos);
    if (id) goTo(id);
  }, listen);

  // ---- Cuadro a cuadro
  let awake = 0; // hasta cuándo hay que dibujar aunque nada se mueva
  let called = false; // alguien pidió un cuadro: se dibuja aunque el navegador lo dé tarde, con ese plazo ya vencido
  let before = performance.now();
  let sharp = Math.max(0, SHARPNESS.findIndex((one) => one <= Math.max(devicePixelRatio, 0.75)));
  const pace = createPace((self as { patience?: number }).patience); // los tests corren sin placa de video: esperan más

  function wake(ms = 200): void {
    called = true;
    awake = Math.max(awake, performance.now() + ms);
  }

  function resize(): void {
    scene.resize(Math.min(devicePixelRatio, SHARPNESS[sharp]!));
    wake();
  }

  /** Si los cuadros tardan, baja la nitidez; si no alcanza, avisa que no puede. */
  function keepUp(ms: number): boolean {
    if (state.intro < 1) return true;
    const verdict = pace(ms, sharp < SHARPNESS.length - 1);
    if (verdict === "lower") {
      sharp++;
      resize();
    }
    return verdict !== "fall";
  }

  /** El rectángulo que ocupa el texto que va sobre el paisaje. En una pantalla ancha, la nota de "Sobre mí" trae su fondo. */
  function words(where: View): Box | null {
    const found = main().querySelectorAll({ home: ".reel li.here a", list: ".rows", about: scene.isWide() ? ".intro" : ".intro, .note", work: ".head" }[where]);
    if (!found.length) return null;
    const [first, last] = [found[0]!.getBoundingClientRect(), found[found.length - 1]!.getBoundingClientRect()];
    return { left: first.left, top: first.top, width: first.width, height: last.bottom - first.top };
  }

  let loop = 0;
  let drawn = false;
  let moved = false; // si algo se movía en el cuadro anterior
  function frame(now: number): void {
    loop = requestAnimationFrame(frame);
    try {
      if (!advance(now)) fall();
    } catch (error) {
      console.error(error); // antes que una escena rota, la galería plana
      fall();
    }
  }

  /** Mueve todo un paso y, si algo cambió, lo dibuja. Devuelve falso si el equipo no puede seguir el ritmo. */
  function advance(now: number): boolean {
    const ms = now - before;
    const seconds = Math.min(0.1, ms / 1000);
    before = now;
    const travelling = tweens.busy; // antes del paso: en un equipo trabado, un solo paso puede ser el viaje entero
    tweens.step(now);
    if (wheel && now - wheel.at > WHEEL.quiet) {
      ribbon.target = rest(wheel.from, ribbon.target);
      wheel = null;
    }
    const { target } = ribbon;
    if (state.open) ribbon.target = ribbon.pos; // con una pantalla abierta, la cinta la espera y después sigue
    glide(ribbon, seconds, held !== null);
    ribbon.target = target;
    Object.assign(state, { pos: ribbon.pos, speed: ribbon.speed });
    const where = view();
    if (!playback.paused) state.time += seconds;
    for (const [key, to] of [["mouseX", mouse.x], ["mouseY", mouse.y]] as const) state[key] += (to - state[key]) * Math.min(1, seconds * 3);

    if (order.length && (where === "home" || where === "list") && !state.open && at(ribbon.pos) !== active) {
      active = at(ribbon.pos);
      mark();
    }
    if (active) film();

    const alive = !playback.paused && showing();
    const moving = called || travelling || ribbon.pos !== ribbon.target || Math.abs(ribbon.speed) > 0.001 || held !== null || now < awake;
    const landing = moved && !moving; // lo último que se movía llegó recién: falta dibujar cómo quedó
    moved = moving;
    called = false;
    if (!alive && !moving && !landing) {
      drawn = false;
      return true;
    }
    if (drawn && !keepUp(ms)) return false;
    const text = words(where);
    const hushed = !text || scene.hush(text, document.querySelector("header")!.getBoundingClientRect().bottom, where === "home" && drawn ? 1 - Math.exp(-seconds * 8) : 1);
    scene.draw(state, mounted ? null : (frozen ?? (matches() ? rectangle() : null)));
    drawn = true;
    if (!hushed) wake();
    return true;
  }

  function lower(): void {
    off.abort();
    cancelAnimationFrame(loop);
    if (mounted) mounted = false;
    else video.pause();
    scene.dispose();
    canvas.remove();
    main().classList.remove("coming", "opening");
  }

  canvas.addEventListener("webglcontextlost", () => fall(), listen);
  addEventListener("resize", resize, listen);
  addEventListener("scroll", () => wake(), { ...listen, passive: true });
  resize();
  travel({ leave, arrive }, off.signal);

  // La entrada: la única animación que nadie pidió. Espera a la primera imagen para no mostrar una pantalla vacía.
  void (async () => {
    Object.assign(state, { list: view() === "list" ? 1 : 0, about: view() === "about" ? 1 : 0 });
    void arrive();
    const first = document.querySelector<HTMLImageElement>(".screen img");
    await Promise.race([first?.decode().catch(() => {}), pause(1200)]);
    if (off.signal.aborted) return;
    loop = requestAnimationFrame((now) => {
      before = now;
      void tweens.to("intro", 1, 1700, out, now);
      frame(now);
      if (!off.signal.aborted) root.classList.add("live");
    });
  })();
  return lower;
}
