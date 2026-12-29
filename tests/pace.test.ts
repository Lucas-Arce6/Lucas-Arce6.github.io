/** Cuándo la galería en 3D baja la nitidez, cuándo se rinde y cuándo aguanta. */
import { expect, test } from "vitest";

import { createPace } from "../src/client/stage/pace.ts";

/** Lo que decide con esos cuadros, sin repetir. */
function verdicts(frames: number[], { canLower = true, patience = 1 } = {}): string[] {
  const pace = createPace(patience);
  return [...new Set(frames.map((ms) => pace(ms, canLower)))].sort();
}
const steady = (ms: number) => Array<number>(200).fill(ms);

test("si anda fluida, sigue igual", () => {
  expect(verdicts(steady(16))).toEqual(["keep"]);
});

test("unos tirones sueltos, como los de una computadora ocupada, no la cambian", () => {
  expect(verdicts(steady(16).map((ms, index) => (index % 3 ? ms : 400)))).toEqual(["keep"]);
  expect(verdicts([60_000, ...steady(16)])).toEqual(["keep"]); // una pestaña que vuelve
});

test("si va lenta, baja la nitidez, y si ya no puede bajar más, se rinde", () => {
  expect(verdicts(steady(50))).toEqual(["keep", "lower"]);
  expect(verdicts(steady(50), { canLower: false })).toEqual(["keep"]);
  expect(verdicts(steady(80))).toEqual(["keep", "lower"]);
  expect(verdicts(steady(80), { canLower: false })).toEqual(["fall", "keep"]);
});

test("si no hay caso, se rinde sin probar con menos nitidez", () => {
  expect(verdicts(steady(300))).toEqual(["fall", "keep"]);
});

test("con paciencia, los límites se agrandan", () => {
  expect(verdicts(steady(300), { patience: 50 })).toEqual(["keep"]);
});
