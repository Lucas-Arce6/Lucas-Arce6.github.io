/** Arma el sitio y lo sirve, para probarlo en un navegador de verdad. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { build, preview, type PreviewServer } from "vite";
import type { Page, View } from "../scripts/chrome.ts";
import type { Content } from "../src/content/types.ts";
import { portfolio } from "../src/plugin.ts";
import { ROOT } from "./content.ts";

export const SIZES = {
  compu: { width: 1440, height: 900 },
  tablet: { width: 820, height: 1180 },
  celular: { width: 390, height: 844 },
} satisfies Record<string, View>;

const servers: PreviewServer[] = [];
const outDirs: string[] = [];

/** Devuelve la dirección del sitio armado con ese contenido. `extra` son páginas de al lado, como las de las demos. */
export async function serve(content: Content, extra: Record<string, string> = {}): Promise<string> {
  const outDir = mkdtempSync(join(tmpdir(), "portfolio-"));
  outDirs.push(outDir);
  const shared = { root: ROOT, configFile: false as const, logLevel: "error" as const, plugins: [portfolio(() => content)] };
  await build({ ...shared, build: { outDir, emptyOutDir: true } });
  for (const [path, text] of Object.entries(extra)) {
    mkdirSync(dirname(join(outDir, path)), { recursive: true });
    writeFileSync(join(outDir, path), text);
  }
  const server = await preview({ ...shared, build: { outDir }, preview: { port: 0, host: "127.0.0.1" } });
  servers.push(server);
  return server.resolvedUrls!.local[0]!.replace(/\/$/, "");
}

export async function tidy(): Promise<void> {
  for (const server of servers.splice(0)) await server.close();
  for (const folder of outDirs.splice(0)) rmSync(folder, { recursive: true, force: true });
}

/** Espera a que la escena se quede quieta, tres fotos seguidas iguales y distintas de `old`, y devuelve esa foto. */
export async function still(page: Page, old = ""): Promise<string> {
  let before = "";
  for (let i = 0, same = 0; i < 40; i++) {
    const now = (await page.photo()).toString("base64");
    same = now === before && now !== old ? same + 1 : 0;
    if (same === 2) return now;
    before = now;
    await page.run("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))).then(() => true)"); // dos cuadros, tarden lo que tarden
  }
  throw new Error("La escena nunca se queda quieta");
}
