/** `npm run links`: ¿andan los links que salen del sitio? Va aparte de las pruebas, porque depende de sitios ajenos. */
import { join } from "node:path";
import { visible } from "../src/content/derive.ts";
import { loadContent } from "../src/content/load.ts";
import type { Content } from "../src/content/types.ts";

export interface Link {
  url: string;
  from: string; // dónde está, para saber qué corregir
}

const TRIES = 3; // un servidor gratis que duerme tarda en despertar
const NO_ROBOTS = [401, 403, 405, 429, 999]; // contesta, pero solo a personas: LinkedIn dice 999

export function outside(content: Content): Link[] {
  const { site, projects, entries } = visible(content);
  const all = [
    { url: site.linkedin, from: "el perfil de LinkedIn" },
    { url: site.github, from: "el perfil de GitHub" },
    ...projects.flatMap(({ id, demo, code }) => [{ url: demo, from: `la demo de ${id}` }, { url: code, from: `el código de ${id}` }]),
    ...entries.flatMap(({ id, link }) => (link ? [{ url: link, from: `la experiencia ${id}` }] : [])),
  ];
  return [...new Map(all.map((one) => [one.url, one])).values()];
}

/** Una frase por cada link roto (`broken`) y por cada uno que no se deja comprobar (`closed`): ese hay que abrirlo a mano.
 * `pause` es la espera entre intentos y `patience`, cuánto se espera la respuesta. */
export async function look(links: Link[], { pause = 20_000, patience = 30_000 } = {}): Promise<{ broken: string[]; closed: string[] }> {
  const broken: string[] = [];
  const closed: string[] = [];
  await Promise.all(links.map(async ({ url, from }, at) => {
    let answer = "";
    for (let i = 0; i < TRIES; i++) {
      if (i) await new Promise((done) => setTimeout(done, pause));
      try {
        const { ok, status, body } = await fetch(url, { signal: AbortSignal.timeout(patience) });
        await body?.cancel();
        if (ok) return;
        answer = `contesta ${status}`;
        if (NO_ROBOTS.includes(status)) return void (closed[at] = `${from}: ${url} ${answer}`);
      } catch {
        answer = "no contesta";
      }
    }
    broken[at] = `${from}: ${url} ${answer}`;
  }));
  return { broken: broken.filter(Boolean), closed: closed.filter(Boolean) }; // en el orden en que vinieron
}

if (process.argv[1] === import.meta.filename) {
  const links = outside(loadContent(join(import.meta.dirname, "../content")));
  const { broken, closed } = await look(links);
  for (const one of broken) console.error(`  ✗ ${one}`);
  for (const one of closed) console.log(`  ? ${one}: no se deja comprobar, abrilo a mano`);
  console.log(`De ${links.length} links que salen del sitio, andan ${links.length - broken.length - closed.length}.`);
  if (broken.length) process.exit(1);
}
