/** El contenido de los tests: seis proyectos y tres experiencias que no cambian nunca, en `fixtures/content/`.
 *
 * Así, sumar un proyecto o terminar un trabajo en el `content/` de verdad no rompe ningún test. Lo que se le
 * pide al de verdad, tenga lo que tenga, está en `real.test.ts` y en las pantallas de `browser.test.ts`. */
import { join } from "node:path";
import { loadContent } from "../src/content/load.ts";
import type { Content, Project } from "../src/content/types.ts";

export const ROOT = join(import.meta.dirname, "..");
export const CONTENT = join(import.meta.dirname, "fixtures/content");

const fixed = loadContent(CONTENT);

/** Una copia que cada test puede romper. */
export const copy = (): Content => structuredClone(fixed);
/** El contenido que se publica. */
export const real = (): Content => loadContent(join(ROOT, "content"));

export function project(content: Content, id: string): Project {
  const found = content.projects.find((one) => one.id === id);
  if (!found) throw new Error(`No hay un proyecto ${id}`);
  return found;
}

/** Un proyecto más, copiado de otro, con su propio nombre y fecha. */
export function addProject(content: Content, id: string, changes: Partial<Project> = {}): Project {
  const added = { ...structuredClone(project(content, "digit-lens")), id, published: "2027-02-01", ...changes };
  content.projects.push(added);
  return added;
}
