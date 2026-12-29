/** Arma el sitio y lo sirve, para probarlo en un navegador de verdad. */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, preview, type PreviewServer } from "vite";
import type { View } from "../scripts/chrome.ts";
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

/** Devuelve la dirección del sitio armado con ese contenido. */
export async function serve(content: Content): Promise<string> {
  const outDir = mkdtempSync(join(tmpdir(), "portfolio-"));
  outDirs.push(outDir);
  const shared = { root: ROOT, configFile: false as const, logLevel: "error" as const, plugins: [portfolio(() => content)] };
  await build({ ...shared, build: { outDir, emptyOutDir: true } });
  const server = await preview({ ...shared, build: { outDir }, preview: { port: 0, host: "127.0.0.1" } });
  servers.push(server);
  return server.resolvedUrls!.local[0]!.replace(/\/$/, "");
}

export async function tidy(): Promise<void> {
  for (const server of servers.splice(0)) await server.close();
  for (const folder of outDirs.splice(0)) rmSync(folder, { recursive: true, force: true });
}
