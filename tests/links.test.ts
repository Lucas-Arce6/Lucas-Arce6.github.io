/** El control de los links que salen del sitio, contra un servidor de prueba. */
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, test } from "vitest";
import { look, outside } from "../scripts/links.ts";
import { addProject, copy } from "./content.ts";

let base: string;
const asked = new Map<string, number>();
const server = createServer((request, response) => {
  const path = request.url!;
  const times = (asked.get(path) ?? 0) + 1;
  asked.set(path, times);
  if (path === "/muda") return; // nunca contesta
  if (path === "/dormida" && times < 3) return void response.writeHead(503).end();
  if (path === "/mudada") return void response.writeHead(302, { Location: "/bien" }).end();
  response.writeHead({ "/no-esta": 404, "/sin-robots": 999, "/caida": 500 }[path] ?? 200).end("hola");
});
const quick = { pause: 10, patience: 200 };

beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const ask = (...paths: string[]) => look(paths.map((path) => ({ url: base + path, from: `en ${path}` })), quick);

test("un link roto se nombra, con dónde está y qué contestó", async () => {
  expect(await ask("/bien", "/no-esta", "/caida", "/muda", "/mudada")).toEqual({
    broken: [`en /no-esta: ${base}/no-esta contesta 404`, `en /caida: ${base}/caida contesta 500`, `en /muda: ${base}/muda no contesta`],
    closed: [],
  });
});

test("un sitio que rechaza robots no cuenta como roto ni como que anda, y al que tarda en despertar se le pregunta de nuevo", async () => {
  expect(await ask("/sin-robots", "/dormida")).toEqual({ broken: [], closed: [`en /sin-robots: ${base}/sin-robots contesta 999`] });
  expect(asked.get("/dormida")).toBe(3);
});

test("mira la demo y el código de cada proyecto a la vista, los trabajos y los perfiles, una vez cada uno", () => {
  const content = copy();
  addProject(content, "secreto", { draft: true, demo: "https://example.com/secreto/" });
  const all = outside(content);
  const urls = all.map(({ url }) => url);
  for (const url of ["https://lucas-arce6.github.io/digit-lens/", "https://github.com/Lucas-Arce6/digit-lens", "https://tallyparcel.com", content.site.linkedin])
    expect(urls).toContain(url);
  expect(urls).not.toContain("https://example.com/secreto/");
  expect(new Set(urls).size).toBe(urls.length);
  expect(all.find(({ url }) => url.endsWith("/digit-lens/"))!.from).toBe("la demo de digit-lens");
});
