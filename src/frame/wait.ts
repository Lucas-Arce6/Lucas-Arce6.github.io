/** La espera: mientras algo carga, la grabación del proyecto y cuánto falta, en lugar de una pantalla vacía. */
import { at, isolate, make, onLang, pageLang, project } from "./shared.ts";
import css from "./wait.css?inline";
import { WORDS } from "./words.ts";

/** Lo que se tarda de costumbre, en segundos: medido con las demos publicadas. */
const USUAL = { python: 15, server: 45 };
export type What = keyof typeof USUAL;

export interface Waiting {
  done(): void; // ya está: se ve la demo
  fail(): void; // no arrancó: se cuenta, y la grabación queda
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** Tapa `box`, que tiene que estar posicionado. Sin grabación es un renglón más, al final de `box`. */
export function wait(box: HTMLElement, what: What, { film = true } = {}): Waiting {
  const began = performance.now();
  let failed = false;

  const screen = film ? (calm.matches ? make("img", { alt: "" }) : make("video", { muted: true, loop: true, playsInline: true })) : null;
  screen?.setAttribute("aria-hidden", "true");
  const says = make("p");
  says.setAttribute("role", "status"); // lo lee un lector de pantalla; la cuenta no, que cambia cada segundo
  const left = make("p", { className: "left", ariaHidden: "true" });
  const line = make("i");
  const band = make("section", {}, says, left, line);
  const host = isolate("demo-wait", css, make("div", { className: film ? "film" : "line" }, ...(screen ? [screen] : []), band));
  host.toggleAttribute("over", film);

  const count = () => {
    const words = WORDS[pageLang()];
    const passed = (performance.now() - began) / 1000;
    const missing = Math.ceil(USUAL[what] - passed);
    left.textContent = missing > 3 ? words.left(missing) : passed < USUAL[what] * 1.5 ? words.almost : words.slow;
    // Hasta lo que se tarda de costumbre avanza parejo. Después frena, y nunca llega sola al final.
    const share = missing > 0 ? (0.9 * passed) / USUAL[what] : 1 - 0.1 * Math.exp(1 - passed / USUAL[what]);
    line.style.scale = `${share.toFixed(3)} 1`;
  };
  const say = () => {
    const lang = pageLang();
    const words = WORDS[lang];
    const [start, end] = failed ? words.failed[what] : [words.waiting[what], ""];
    says.textContent = [start, film && words.recording, end].filter(Boolean).join(" ");
    if (!failed) count();
    if (screen instanceof HTMLVideoElement) {
      const clip = at(project.clip[lang]);
      if (screen.src === clip) return;
      screen.poster = at(project.poster[lang]);
      screen.src = clip;
      screen.play().catch(() => {}); // si no baja o el navegador no deja, queda la imagen
    } else if (screen) screen.src = at(project.poster[lang]);
  };

  const clock = setInterval(count, 1000);
  const unhear = onLang(say);
  say();
  box.append(host);
  // Un lector de pantalla avisa lo que cambia, no lo que ya estaba escrito al aparecer.
  const aloud = setTimeout(say, 200);

  return {
    done() {
      clearTimeout(aloud);
      clearInterval(clock);
      unhear();
      if (!film || calm.matches) return host.remove();
      host.classList.add("gone");
      setTimeout(() => host.remove(), 400);
    },
    fail() {
      failed = true;
      clearInterval(clock);
      left.remove();
      line.remove();
      say();
    },
  };
}
