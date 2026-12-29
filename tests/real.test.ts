/** El contenido que se publica, tenga los proyectos que tenga. Sus pantallas se prueban en `browser.test.ts`. */
import { expect, test } from "vitest";
import { checkContent } from "../src/content/check.ts";
import { real } from "./content.ts";

test("no tiene problemas", () => {
  expect(checkContent(real())).toEqual([]);
});
