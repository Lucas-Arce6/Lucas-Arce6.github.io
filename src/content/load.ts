/** Lee `content/`. No juzga: lo que falta o está mal lo dice `check.ts`. */
import { type Dirent, existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Content, type Entry, type Lang, LANGS, type Media, type Project, type Site } from "./types.ts";

/** Los archivos de un proyecto que cambian con el idioma, como sus textos. */
export const posterName = (lang: Lang) => `poster.${lang}.jpg`;
export const clipName = (lang: Lang) => `clip.${lang}.mp4`;
export const PORTRAIT = "portrait.webp";

/** Ancho y alto de un JPEG: están en el bloque que abre la imagen comprimida (SOF). */
function jpegSize(bytes: Buffer): [number, number] {
  let at = 2;
  while (at + 9 < bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1]!;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)];
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return [0, 0];
}

/** Ancho y alto de un MP4: los últimos ocho bytes de la ficha de cada pista (tkhd). El audio dice 0. */
function mp4Size(bytes: Buffer): [number, number] {
  for (let at = bytes.indexOf("tkhd"); at > 0; at = bytes.indexOf("tkhd", at + 4)) {
    const end = at - 4 + bytes.readUInt32BE(at - 4);
    if (end > bytes.length) break;
    const size: [number, number] = [bytes.readUInt32BE(end - 8) / 65536, bytes.readUInt32BE(end - 4) / 65536];
    if (size[0] && size[1]) return size;
  }
  return [0, 0];
}

/** Ancho y alto de un WebP con transparencia: están en su primer bloque (VP8X), menos uno. */
function webpSize(bytes: Buffer): [number, number] {
  return bytes.toString("latin1", 8, 16) === "WEBPVP8X" ? [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1] : [0, 0];
}

function media(path: string, size: (bytes: Buffer) => [number, number]): Media | null {
  if (!existsSync(path)) return null;
  const bytes = readFileSync(path);
  const [width, height] = size(bytes);
  return { path, bytes: bytes.length, width, height };
}

const visible = (folder: string): Dirent[] =>
  existsSync(folder) ? readdirSync(folder, { withFileTypes: true }).filter(({ name }) => !name.startsWith(".")) : [];

/** Los nombres de una carpeta, ordenados: los que son lo que se busca y los que están de más. */
function sorted(folder: string, wanted: (one: Dirent) => boolean): { names: string[]; strays: string[] } {
  const all = visible(folder);
  const names = (list: Dirent[]) => list.map(({ name }) => name).sort();
  return { names: names(all.filter(wanted)), strays: names(all.filter((one) => !wanted(one))) };
}

export function loadContent(folder: string): Content {
  const unreadable: string[] = [];

  function read<T extends object>(name: string): T | null {
    try {
      const value: unknown = JSON.parse(readFileSync(join(folder, name), "utf8").replace(/^\uFEFF/, ""));
      if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("tiene que ser un objeto { }");
      return value as T;
    } catch (error) {
      unreadable.push(`${name}: no se puede leer (${(error as Error).message})`);
      return null;
    }
  }

  const homes = sorted(join(folder, "projects"), (one) => one.isDirectory());
  const files = sorted(join(folder, "experience"), (one) => one.isFile() && one.name.endsWith(".json"));
  for (const name of homes.strays) unreadable.push(`sobra projects/${name}: cada proyecto es una carpeta`);
  for (const name of files.strays) unreadable.push(`sobra experience/${name}: cada experiencia es un archivo .json`);

  const projects = homes.names.flatMap((id): Project[] => {
    const data = read<Project>(`projects/${id}/project.json`);
    const home = join(folder, "projects", id);
    const known = ["project.json", ...LANGS.flatMap((lang) => [posterName(lang), clipName(lang)])];
    const extra = sorted(home, (one) => known.includes(one.name)).strays;
    const each = (name: (lang: Lang) => string, size: (bytes: Buffer) => [number, number]) =>
      Object.fromEntries(LANGS.map((lang) => [lang, media(join(home, name(lang)), size)])) as Record<Lang, Media | null>;
    return data ? [{ ...data, id, poster: each(posterName, jpegSize), clip: each(clipName, mp4Size), extra }] : [];
  });
  const entries = files.names.flatMap((name): Entry[] => {
    const data = read<Entry>(`experience/${name}`);
    return data ? [{ ...data, id: name.replace(/\.json$/, "") }] : [];
  });
  return { site: read<Site>("site.json") ?? ({} as Site), portrait: media(join(folder, PORTRAIT), webpSize), projects, entries, unreadable };
}
