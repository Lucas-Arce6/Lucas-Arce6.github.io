import { expect, test } from "vitest";
import { ordered } from "../src/content/derive.ts";
import { around, glide, rest, ring, type Ribbon, Tweens } from "../src/client/stage/motion.ts";
import { copy } from "./content.ts";

test("la vuelta reparte la lista a los dos lados del que abre", () => {
  expect(ring(ordered(copy())).map((one) => one.id)).toEqual([
    "quixote-gpt", "invoice-inbox", "rl-vs-evolution-cars", "neuroevolution-cars", "digit-lens", "text-to-sql-qlora",
  ]);
  for (let count = 0; count <= 12; count++) {
    const items = Array.from({ length: count }, (_, i) => i);
    expect(ring(items).toSorted((a, b) => a - b)).toEqual(items);
    if (count) expect(ring(items)[0]).toBe(0);
  }
});

test("la distancia en la vuelta es la más corta, para el lado que sea", () => {
  expect([around(1, 6), around(5, 6), around(-7, 6), around(12, 6)]).toEqual([1, -1, -1, 0]);
  expect(around(0.4, 1)).toBeCloseTo(0.4);
  expect(Math.abs(around(1, 2))).toBe(1);
});

test("un gesto siempre termina en un proyecto", () => {
  expect(rest(3, 3.05)).toBe(3); // un roce no cuenta
  expect(rest(3, 3.2)).toBe(4); // uno claro avanza, aunque sea corto
  expect(rest(3, 2.8)).toBe(2);
  expect(rest(3, 5.6)).toBe(6); // uno largo avanza varios
});

test("la cinta llega a su lugar y se queda quieta, tenga los cuadros por segundo que tenga", () => {
  for (const fps of [15, 60, 144]) {
    const ribbon: Ribbon = { pos: 0, target: 2, speed: 0 };
    let fastest = 0;
    for (let t = 0; t < 2.5; t += 1 / fps) {
      glide(ribbon, 1 / fps, false);
      expect(ribbon.pos).toBeLessThanOrEqual(2);
      fastest = Math.max(fastest, ribbon.speed);
    }
    expect(ribbon.pos, `${fps} fps`).toBe(2);
    expect(Math.abs(ribbon.speed)).toBeLessThan(0.01);
    expect(fastest).toBeGreaterThan(0.2);
  }
});

test("una transición interrumpida sigue desde donde estaba, y avisa cuando termina", async () => {
  const state = { open: 0, room: 0 };
  const tweens = new Tweens(state);
  let first = false;
  void tweens.to("open", 1, 1000, undefined, 0).then(() => (first = true));
  tweens.step(500);
  expect(state.open).toBeCloseTo(0.5);
  const back = tweens.to("open", 0, 1000, undefined, 500);
  tweens.step(500);
  expect(state.open).toBeCloseTo(0.5);
  await Promise.resolve();
  expect(first).toBe(true); // quien esperaba a la primera no queda colgado
  tweens.step(1600);
  await back;
  expect(state).toEqual({ open: 0, room: 0 });
  expect(tweens.busy).toBe(false);
});
