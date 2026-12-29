/** Pasar de una página a otra sin recargar: así la escena sigue viva en el medio.
 *
 * Pide la página de verdad, cambia el contenido y la dirección. Ante cualquier problema, abre el link como siempre. */

interface Stage {
  leave(): void; // la página se está yendo
  arrive(): Promise<void>; // la nueva ya está puesta
}

const FADE_MS = 180; // lo que tarda en irse el texto: igual que en el CSS

const root = document.documentElement;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const plain = (url: string) => url.split("#")[0]!;

export function travel(stage: Stage, signal: AbortSignal): void {
  const pages = new Map<string, Promise<Document>>();
  let shown = plain(location.href);
  let turn = 0;

  function page(url: string): Promise<Document> {
    const known = pages.get(url);
    if (known) return known;
    const asked = fetch(url).then(async (answer) => {
      if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
      const found = new DOMParser().parseFromString(await answer.text(), "text/html");
      if (!found.querySelector("main")) throw new Error(`${url} no es una página del sitio`);
      return found;
    });
    asked.catch(() => pages.delete(url));
    pages.set(url, asked);
    return asked;
  }

  /** Cambia lo que se lee, y deja el lienzo donde está. */
  function swap(next: Document): void {
    const ink = getComputedStyle(document.querySelector("header")!).color;
    document.title = next.title;
    root.lang = next.documentElement.lang;
    root.style.cssText = next.documentElement.style.cssText;
    const color = 'meta[name="theme-color"]';
    document.querySelector(color)!.setAttribute("content", next.querySelector(color)!.getAttribute("content")!);
    for (const old of [...document.body.children]) if (old.id !== "scene") old.remove();
    document.body.prepend(...[...next.body.children].map((one) => document.importNode(one, true)));
    const header = document.querySelector("header")!;
    header.animate([{ color: ink }, { color: getComputedStyle(header).color }], 500);
  }

  /** El foco va al título nuevo, para que un lector de pantalla lo diga y Tab siga desde ahí. */
  function focus(language: boolean): void {
    const main = document.querySelector("main")!;
    const target = language
      ? document.querySelector<HTMLElement>("a[hreflang]")!
      : (main.querySelector<HTMLElement>(".reel li.here a") ?? main.querySelector<HTMLElement>("h1, .reel a")!);
    if (target.tagName === "H1") target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }

  async function visit(url: string, push: boolean, language = false): Promise<void> {
    const mine = ++turn;
    root.classList.add("leaving");
    stage.leave();
    try {
      const [next] = await Promise.all([page(url), wait(FADE_MS)]);
      if (mine !== turn) return;
      signal.throwIfAborted(); // la galería pasó a la plana en el medio: se abre como un link común
      if (push) {
        history.replaceState({ y: scrollY }, "");
        history.pushState({ y: 0 }, "", url);
      }
      shown = plain(location.href);
      swap(next);
    } catch {
      if (mine === turn) push ? location.assign(url) : location.reload();
      return;
    }
    const work = document.querySelector("main")!.classList.contains("work");
    scrollTo(0, work ? 0 : ((history.state as { y?: number } | null)?.y ?? 0));
    root.classList.remove("leaving");
    void stage.arrive();
    focus(language);
  }

  const inside = (event: Event) => (event.target as Element).closest?.<HTMLAnchorElement>("a[data-go]");

  addEventListener("click", (event) => {
    const link = inside(event);
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (plain(link.href) !== shown || root.classList.contains("leaving")) void visit(plain(link.href), true, link.hasAttribute("hreflang"));
  }, { signal });
  addEventListener("popstate", () => {
    if (plain(location.href) !== shown || root.classList.contains("leaving")) void visit(plain(location.href), false);
  }, { signal });

  // La página que probablemente siga se pide antes: son 3 KB.
  for (const kind of ["pointerover", "focusin"])
    addEventListener(kind, (event) => {
      const link = inside(event);
      if (link) page(plain(link.href)).catch(() => {});
    }, { signal });

  history.scrollRestoration = "manual";
  signal.addEventListener("abort", () => (history.scrollRestoration = "auto"));
  // Un link que se abrió como siempre deja esta página a medio irse. Si el navegador la guardó así, al volver se arma de nuevo.
  addEventListener("pageshow", (event) => {
    if (event.persisted && root.classList.contains("leaving")) location.reload();
  }, { signal });
}
