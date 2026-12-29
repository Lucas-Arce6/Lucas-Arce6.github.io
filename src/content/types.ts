/** Qué trae cada archivo de `content/`. Los textos van siempre en los dos idiomas. */

export const LANGS = ["en", "es"] as const;
export type Lang = (typeof LANGS)[number];

export interface ProjectText {
  title: string;
  result: string; // una frase con el número que se midió
  topic: string;
  what: string;
  how: string;
  found: string;
  facts: [string, string][];
}

export interface Media {
  path: string;
  bytes: number;
  width: number;
  height: number;
}

export interface Project {
  id: string; // el nombre de su carpeta: también es su dirección, /work/<id>/
  published: string; // AAAA-MM-DD
  draft?: boolean;
  featured?: boolean; // va en la galería cuando los proyectos son más de ocho
  color: string;
  demo: string;
  code: string;
  stack: string[];
  en: ProjectText;
  es: ProjectText;
  poster: Record<Lang, Media | null>;
  clip: Record<Lang, Media | null>;
  extra: string[]; // archivos de la carpeta que el sitio no usa
}

export interface EntryText {
  role: string;
  points: string[];
}

/** Un trabajo o un estudio. */
export interface Entry {
  id: string;
  kind: "work" | "study";
  draft?: boolean;
  start: string; // AAAA o AAAA-MM
  end: string | null; // null: sigue hasta hoy
  place: string;
  link?: string;
  stack?: string[];
  en: EntryText;
  es: EntryText;
}

export interface SiteText {
  role: string;
  headline: string;
  about: string[];
  languages: string[];
}

export interface Site {
  name: string;
  url: string;
  place: string; // dónde vivís, para el CV
  opensWith: string; // el proyecto que abre la galería
  linkedin: string;
  github: string;
  alsoUses: string[]; // herramientas de todos los días, que ningún proyecto nombra
  en: SiteText;
  es: SiteText;
}

export interface Content {
  portrait: Media | null; // tu foto, sin fondo: si no está, "Sobre mí" va sin ella
  site: Site;
  projects: Project[];
  entries: Entry[];
  unreadable: string[]; // los archivos que no se pudieron leer o que están de más, con el motivo
}
