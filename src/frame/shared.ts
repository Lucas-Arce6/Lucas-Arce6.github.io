/** Lo que comparten la barra y la espera: qué proyecto es, dónde está cada cosa y en qué idioma está la página. */
import type { Lang } from "../content/types.ts";
import type { FrameData } from "./data.ts";

declare const DATA: FrameData;
export const site = DATA; // una sola vez: el armado copia los datos en cada lugar donde se los nombra

const script = document.currentScript as HTMLScriptElement;
export const id = script.dataset.project!;
export const project = site.projects[id]!; // no está si la página no es de un proyecto publicado: frame.ts no arranca nada

/** Una dirección de este sitio, vista desde cualquier demo. */
export const at = (path: string) => new URL(path, script.src).href;

const root = document.documentElement;
export const readLang = (text: string): Lang => (text.toLowerCase().startsWith("es") ? "es" : "en");
export const pageLang = (): Lang => readLang(root.lang);

/** Avisa cada vez que la página cambia de idioma. Devuelve cómo dejar de escuchar. */
export function onLang(todo: () => void): () => void {
  const watcher = new MutationObserver(todo);
  watcher.observe(root, { attributeFilter: ["lang"] });
  return () => watcher.disconnect();
}

export function make<K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] {
  const one = Object.assign(document.createElement(tag), more);
  one.append(...inside);
  return one;
}

/** Una pieza aislada de los estilos de la demo, con el color del proyecto en `inner`. */
export function isolate(name: string, css: string, inner: HTMLElement): HTMLElement {
  const host = document.createElement(name);
  inner.style.cssText = `--room:${project.color};--ink:${project.ink}`;
  host.attachShadow({ mode: "open" }).append(make("style", { textContent: css }), inner);
  return host;
}
