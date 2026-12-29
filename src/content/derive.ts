/** Todo lo que se calcula a partir de `content/`, para no cargarlo a mano ni dejarlo viejo. */
import { MAX_GALLERY } from "./check.ts";
import type { Content, Entry, Lang, Project } from "./types.ts";

/** El contenido sin borradores: lo único que las páginas pueden ver. */
export const visible = (content: Content): Content => ({
  ...content,
  projects: content.projects.filter((one) => !one.draft),
  entries: content.entries.filter((one) => !one.draft),
});

/** Primero el de portada; después, del más nuevo al más viejo. */
export function ordered(content: Content): Project[] {
  const opens = (one: Project) => Number(one.id === content.site.opensWith);
  return visible(content).projects.sort(
    (a, b) => opens(b) - opens(a) || b.published.localeCompare(a.published) || a.id.localeCompare(b.id),
  );
}

export function gallery(content: Content): Project[] {
  const all = ordered(content);
  if (all.length <= MAX_GALLERY) return all;
  return all.filter((one) => one.featured || one.id === content.site.opensWith).slice(0, MAX_GALLERY);
}

/** El que sigue en la lista; después del último, vuelve al primero. */
export function next(content: Content, id: string): Project {
  const all = ordered(content);
  return all[(all.findIndex((one) => one.id === id) + 1) % all.length]!;
}

export interface Tool {
  name: string;
  projects: string[]; // en cuáles se usó
}

export function tools(content: Content): Tool[] {
  const found = new Map<string, Tool>();
  const add = (name: string, project?: string) => {
    const tool = found.get(name) ?? { name, projects: [] };
    if (project) tool.projects.push(project);
    found.set(name, tool);
  };
  for (const project of ordered(content)) for (const name of project.stack) add(name, project.id);
  for (const entry of visible(content).entries) for (const name of entry.stack ?? []) add(name);
  for (const name of content.site.alsoUses) add(name);
  return [...found.values()].sort((a, b) => b.projects.length - a.projects.length); // empate: como fueron apareciendo
}

/** Lo que sigue hasta hoy va primero. Una fecha sin mes cuenta como el final de ese año. */
export function timeline(content: Content, kind: Entry["kind"]): Entry[] {
  const key = (date: string | null) => (date === null ? "9999-12" : date.length === 4 ? `${date}-12` : date);
  return visible(content)
    .entries.filter((one) => one.kind === kind)
    .sort((a, b) => key(b.end).localeCompare(key(a.end)) || key(b.start).localeCompare(key(a.start)));
}

export function period({ start, end }: Pick<Entry, "start" | "end">, lang: Lang): string {
  const write = (date: string) =>
    date.length === 4
      ? date
      : new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}-01T00:00:00Z`));
  const [to, today] = lang === "en" ? ["to", "today"] : ["a", "hoy"];
  const all = start === end ? write(start) : `${write(start)} ${to} ${end === null ? today : write(end)}`;
  return all[0]!.toUpperCase() + all.slice(1);
}

const NUMBERS: Record<Lang, string[]> = {
  en: ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"],
  es: ["Ningún", "Un", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve", "Diez", "Once", "Doce"],
};

export const count = (n: number, lang: Lang): string => NUMBERS[lang][n] ?? String(n);
