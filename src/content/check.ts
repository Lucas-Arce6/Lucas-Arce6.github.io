/** El control de `content/`: una frase por cada cosa que falta o está mal. Sin problemas, una lista vacía. */
import { contrast, inkOn } from "./color.ts";
import { clipName, PORTRAIT, posterName } from "./load.ts";
import { type Content, type Entry, LANGS, type Media, type Project } from "./types.ts";

export const MAX_GALLERY = 8;
const MAX_CLIP = 1_500_000;
const MAX_POSTER = 150_000;
const MIN_CONTRAST = 4.5;
/** El nombre de una carpeta de proyecto o de un archivo de experiencia. */
export const VALID_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** ¿Hay un teléfono? Con "+" adelante, seguro. Sin él, como se escriben en Argentina: diez números, con el 54, el 0 o
 * el 15 de más. No alcanza con contar: "1000 1500 2000" son tres cantidades. */
function hasPhone(text: string): boolean {
  if (/\+\d[\d\s().-]{7,}\d/.test(text)) return true;
  return [...text.matchAll(/(?<![\d.,])\(?\d[\d\s()-]{8,}\d(?![.,]?\d)/g)].some(([found]) => {
    const groups = found.split(/\D+/).filter(Boolean);
    const digits = groups.join("").replace(/^549?(?=\d{10}$)/, "");
    const local = digits.replace(/^0(?=\d{10}(\d\d)?$)/, "");
    if (local.length === 10) return groups.at(-1)!.length >= 4;
    return /^\d{2,4}15\d{6,8}$/.test(local) && local.length === 12 && (local !== digits || groups.includes("15"));
  });
}

const has = (pattern: RegExp) => (text: string) => pattern.test(text);
const PERSONAL: [string, (text: string) => boolean][] = [
  ["un mail", has(/[\w.+-]+@([\w-]+\.)+[a-z]{2,}/i)],
  ["un teléfono", (text) => !text.startsWith("https://") && hasPhone(text)],
  ["una ruta de tu compu", has(/\b[A-Z]:[\\/]+\w|\/c\/Users\//i)],
  ["una clave", has(/gh[pousr]_\w{30,}|github_pat_\w{20,}|hf_\w{25,}|sk-[\w-]{20,}|A[KS]IA[0-9A-Z]{16}|AIza[\w-]{35}|-----BEGIN/)],
];

/** Dice qué está mal en un valor, o nada si está bien. */
type Rule = (value: unknown) => string | undefined;

const text: Rule = (value) => (typeof value === "string" && value.trim() ? undefined : "falta el texto");
const flag: Rule = (value) => (typeof value === "boolean" ? undefined : "tiene que ser true o false");
const hex: Rule = (value) =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? undefined : 'tiene que ser un color como "#14539c"';
const link: Rule = (value) =>
  typeof value === "string" && /^https:\/\/[^\s"<>]+$/.test(value) ? undefined : "tiene que ser un link que empiece con https://";
const month: Rule = (value) =>
  typeof value === "string" && /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(value) ? undefined : 'tiene que ser "2026" o "2026-02"';
const day: Rule = (value) => {
  const date = typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value) ? new Date(`${value}T00:00:00Z`) : null;
  const real = date && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value as string);
  return real ? undefined : 'tiene que ser una fecha como "2026-12-27"';
};
const oneOf = (...options: string[]): Rule => (value) =>
  options.includes(value as string) ? undefined : `tiene que ser ${options.map((one) => `"${one}"`).join(" o ")}`;
const orNull = (rule: Rule): Rule => (value) => (value === null ? undefined : rule(value));
const listOf = (rule: Rule): Rule => (value) => {
  if (!Array.isArray(value) || value.length === 0) return "tiene que ser una lista con algo adentro";
  const bad = value.findIndex((one) => rule(one));
  return bad < 0 ? undefined : `el número ${bad + 1} de la lista: ${rule(value[bad])}`;
};
const pair: Rule = (value) =>
  Array.isArray(value) && value.length === 2 && value.every((one) => !text(one)) ? undefined : 'tiene que ser ["qué", "cuánto"]';

type Shape = { [field: string]: Rule | Shape };

const PROJECT_TEXT: Shape = { title: text, result: text, topic: text, what: text, how: text, found: text, facts: listOf(pair) };
const PROJECT: Shape = {
  published: day, color: hex, demo: link, code: link, stack: listOf(text), en: PROJECT_TEXT, es: PROJECT_TEXT,
};
const ENTRY_TEXT: Shape = { role: text, points: listOf(text) };
const ENTRY: Shape = {
  kind: oneOf("work", "study"), start: month, end: orNull(month), place: text, en: ENTRY_TEXT, es: ENTRY_TEXT,
};
const SITE_TEXT: Shape = { role: text, headline: text, about: listOf(text), languages: listOf(text) };
const SITE: Shape = {
  name: text, url: link, place: text, opensWith: text, linkedin: link, github: link, alsoUses: listOf(text), en: SITE_TEXT, es: SITE_TEXT,
};
const PROJECT_EXTRAS: Shape = { draft: flag, featured: flag };
const ENTRY_EXTRAS: Shape = { draft: flag, link, stack: listOf(text) };
const ADDED = ["id", "poster", "clip", "extra"]; // lo pone el cargador, no el archivo

function checkShape(value: Record<string, unknown>, shape: Shape, optional: Shape = {}, at = ""): string[] {
  const missing = Object.entries(shape).flatMap(([field, rule]) => {
    const inside = value[field];
    if (inside === undefined) return [`falta "${at}${field}"`];
    if (typeof rule !== "function")
      return typeof inside === "object" && inside
        ? checkShape(inside as Record<string, unknown>, rule, {}, `${at}${field}.`)
        : [`"${at}${field}" tiene que ser un objeto { }`];
    const wrong = rule(inside);
    return wrong ? [`"${at}${field}": ${wrong}`] : [];
  });
  const unknown = Object.entries(value).flatMap(([field, inside]) => {
    if (field in shape || (!at && ADDED.includes(field))) return [];
    const rule = optional[field];
    if (typeof rule !== "function") return [`"${at}${field}" no es un campo conocido: ¿está bien escrito?`];
    const wrong = rule(inside);
    return wrong ? [`"${at}${field}": ${wrong}`] : [];
  });
  return [...missing, ...unknown];
}

/** Datos personales en cualquier texto, por más adentro que esté. Los links no se miran como teléfono. */
function personal(value: unknown, at = ""): string[] {
  if (typeof value === "string")
    return PERSONAL.filter(([, found]) => found(value)).map(([what]) => `"${at}" tiene ${what}, y esto es público`);
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value)
    .filter(([field]) => at || !["poster", "clip", "extra"].includes(field))
    .flatMap(([field, inside]) => personal(inside, at ? `${at}.${field}` : field));
}

const sameLength = (field: string, en: unknown, es: unknown): string[] =>
  Array.isArray(en) && Array.isArray(es) && en.length !== es.length
    ? [`"${field}" tiene ${en.length} en inglés y ${es.length} en castellano`]
    : [];

const decimal = (value: number): string => value.toFixed(1).replace(".", ",");

function checkMedia(name: string, file: Media | null, max: number): string[] {
  if (!file) return [`falta ${name}`];
  if (!file.width || !file.height) return [`${name} no se puede leer: ¿es de verdad un ${name.split(".").at(-1)}?`];
  if (file.bytes <= max) return [];
  const size = (bytes: number) => (max >= 1e6 ? `${decimal(bytes / 1e6)} MB` : `${Math.round(bytes / 1e3)} KB`);
  return [`${name} pesa ${size(file.bytes)}, y el máximo es ${size(max)}`];
}

function checkProject(project: Project, today: Date): string[] {
  const said = checkShape(project as unknown as Record<string, unknown>, PROJECT, PROJECT_EXTRAS);
  said.push(...sameLength("facts", project.en?.facts, project.es?.facts));
  if (!VALID_ID.test(project.id))
    said.push("el nombre de la carpeta es su dirección: solo minúsculas, números y guiones");
  if (!day(project.published) && new Date(`${project.published}T00:00:00Z`) > today)
    said.push(`"published" es una fecha que todavía no llegó (${project.published})`);
  if (!hex(project.color) && contrast(project.color, inkOn(project.color)) < MIN_CONTRAST)
    said.push(`sobre "color" ${project.color} no se lee bien ningún texto (contraste menor a 4,5): uno más claro o más oscuro`);
  const files = LANGS.flatMap((lang) => [
    { name: posterName(lang), file: project.poster[lang], max: MAX_POSTER },
    { name: clipName(lang), file: project.clip[lang], max: MAX_CLIP },
  ]);
  said.push(...files.flatMap(({ name, file, max }) => checkMedia(name, file, max)));
  // Todos se ven en la misma pantalla: la primera imagen que hay da la forma de los demás.
  const [first, ...rest] = files.flatMap(({ name, file }) => (file?.width && file.height ? [{ name, ...file }] : []));
  for (const one of rest)
    if (Math.abs((one.width / one.height) * (first!.height / first!.width) - 1) > 0.02)
      said.push(`${one.name} (${one.width}x${one.height}) y ${first!.name} (${first!.width}x${first!.height}) no tienen la misma forma`);
  said.push(...project.extra.map((name) => `sobra ${name}: el sitio no lo usa`));
  return said;
}

function checkEntry(entry: Entry): string[] {
  const said = checkShape(entry as unknown as Record<string, unknown>, ENTRY, ENTRY_EXTRAS);
  said.push(...sameLength("points", entry.en?.points, entry.es?.points));
  if (!month(entry.start) && entry.end && !month(entry.end)) {
    const shared = Math.min(entry.start.length, entry.end.length); // "2026" contra "2026-02": se compara el año
    if (entry.end.slice(0, shared) < entry.start.slice(0, shared)) said.push('"end" es anterior a "start"');
  }
  return said;
}

/** La misma herramienta con dos nombres saldría dos veces en "Sobre mí". */
function twiceNamed(content: Content): string[] {
  const names = new Map<string, Set<string>>();
  const used = [content.site.alsoUses, ...[...content.projects, ...content.entries].map((one) => one.stack)];
  for (const name of used.flatMap((list) => (Array.isArray(list) ? list : []))) {
    const key = String(name).toLowerCase().replace(/[^a-z0-9+#]/g, "");
    names.set(key, (names.get(key) ?? new Set()).add(name));
  }
  return [...names.values()]
    .filter((ways) => ways.size > 1)
    .map((ways) => `la misma herramienta está escrita de ${ways.size} maneras: ${[...ways].join(", ")}`);
}

export function checkContent(content: Content, today = new Date()): string[] {
  const { site, projects, entries } = content;
  const siteSaid = [
    ...checkShape(site as unknown as Record<string, unknown>, SITE),
    ...LANGS.slice(1).flatMap((lang) => sameLength("about", site.en?.about, site[lang]?.about)),
    ...personal(site),
  ];
  // A un borrador se le perdona lo que falta, pero no un dato personal: el archivo ya está en el repo.
  const named = <T extends { draft?: boolean }>(kind: string, id: string, one: T, check: (one: T) => string[]) =>
    [...(one.draft === true ? [] : check(one)), ...personal(one)].map((said) => `${kind} ${id}: ${said}`);

  const shown = projects.filter((one) => !one.draft);
  const general = twiceNamed(content);
  if (site.opensWith && !shown.some((one) => one.id === site.opensWith))
    general.push(`site.json: "opensWith" nombra a ${site.opensWith}, que no es un proyecto a la vista`);
  const featured = shown.filter((one) => one.featured || one.id === site.opensWith).length;
  if (shown.length > MAX_GALLERY && (featured < 3 || featured > MAX_GALLERY))
    general.push(`hay ${shown.length} proyectos: marcá con "featured": true los que van en la galería (de 3 a ${MAX_GALLERY})`);

  return [
    ...content.unreadable,
    ...(content.portrait ? checkMedia(PORTRAIT, content.portrait, MAX_POSTER) : []),
    ...siteSaid.map((said) => `site.json: ${said}`),
    ...projects.flatMap((one) => named("proyecto", one.id, one, (project) => checkProject(project, today))),
    ...entries.flatMap((one) => named("experiencia", one.id, one, checkEntry)),
    ...general,
  ];
}
