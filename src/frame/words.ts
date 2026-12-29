/** Lo que dicen la barra y la pantalla de espera de las demos, en los dos idiomas. */
import type { Lang } from "../content/types.ts";

const en = {
  back: "back to all my projects",
  page: "About this project",
  pageShort: "About",
  code: "Code",
  other: "ES",
  otherName: "Ver en castellano",
  waiting: { python: "Loading Python in your browser.", server: "Waking up the free server." },
  recording: "This is a recording.",
  left: (seconds: number) => `About ${seconds} seconds left`,
  almost: "Almost there",
  slow: "Taking longer than usual",
  /** Lo que pasó, y qué se puede hacer. En el medio va que lo que se ve es una grabación. */
  failed: {
    python: ["The demo didn’t start in this browser.", ""],
    server: ["The server didn’t wake up.", "Reload the page in a few minutes to try the demo."],
  },
};

const es: typeof en = {
  back: "volver a todos mis proyectos",
  page: "Sobre este proyecto",
  pageShort: "Proyecto",
  code: "Código",
  other: "EN",
  otherName: "See it in English",
  waiting: { python: "Cargando Python en tu navegador.", server: "Despertando el servidor gratis." },
  recording: "Esto es una grabación.",
  left: (seconds) => `Faltan unos ${seconds} segundos`,
  almost: "Ya casi",
  slow: "Está tardando más de lo normal",
  failed: {
    python: ["La demo no arrancó en este navegador.", ""],
    server: ["El servidor no despertó.", "Recargá la página en unos minutos para probar la demo."],
  },
};

export const WORDS: Record<Lang, typeof en> = { en, es };
