/** Las cuentas del movimiento de la cinta. No tocan la pantalla, así se prueban solas. */

/** El orden de la cinta, que da la vuelta: el primero al centro, el segundo a su derecha, el tercero a su izquierda... */
export function ring<T>(items: T[]): T[] {
  const [first, ...others] = items;
  if (first === undefined) return [];
  return [first, ...others.filter((_, i) => i % 2 === 0), ...others.filter((_, i) => i % 2 === 1).reverse()];
}

/** Cuánto falta para llegar por el camino más corto, en una vuelta de `count` proyectos. */
export const around = (delta: number, count: number): number => ((((delta + count / 2) % count) + count) % count) - count / 2;

/** Dónde frena la cinta cuando la sueltan: siempre en un proyecto. Un roce no la mueve; un gesto claro avanza al menos uno. */
export function rest(from: number, to: number): number {
  const moved = to - from;
  return Math.abs(moved) < 0.08 ? from : from + Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved)));
}

export interface Ribbon {
  pos: number; // qué proyecto está al centro; con decimales, mientras pasa de uno a otro
  target: number;
  speed: number; // de -1 a 1: cuánto ondula
}

const FOLLOW = { held: 16, free: 6.5 }; // qué tan pegada va al dedo, y qué tan rápido llega sola
const RIPPLE = 7;

/** Un paso de la cinta hacia su destino. Da lo mismo con pocos o muchos cuadros por segundo. */
export function glide(ribbon: Ribbon, seconds: number, held: boolean): void {
  const before = ribbon.pos;
  ribbon.pos += (ribbon.target - ribbon.pos) * (1 - Math.exp(-seconds * (held ? FOLLOW.held : FOLLOW.free)));
  if (Math.abs(ribbon.target - ribbon.pos) < 5e-4) ribbon.pos = ribbon.target;
  const speed = Math.max(-1, Math.min(1, ((ribbon.pos - before) / Math.max(seconds, 0.004)) * 0.32));
  ribbon.speed += (speed - ribbon.speed) * (1 - Math.exp(-seconds * RIPPLE));
}

export type Ease = (t: number) => number;
export const inOut: Ease = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
export const out: Ease = (t) => 1 - (1 - t) ** 4;

interface Tween {
  from: number;
  to: number;
  start: number;
  ms: number;
  ease: Ease;
  done: () => void;
}

/** Lleva los números de un estado de un valor a otro, de a poco. Un pedido nuevo sigue desde donde haya quedado. */
export class Tweens<Key extends string> {
  private running = new Map<Key, Tween>();
  private state: Record<Key, number>;

  constructor(state: Record<Key, number>) {
    this.state = state;
  }

  get busy(): boolean {
    return this.running.size > 0;
  }

  to(key: Key, to: number, ms: number, ease: Ease = inOut, now = performance.now()): Promise<void> {
    this.running.get(key)?.done();
    return new Promise((done) => this.running.set(key, { from: this.state[key], to, start: now, ms, ease, done }));
  }

  step(now: number): void {
    for (const [key, one] of this.running) {
      const progress = Math.max(0, Math.min(1, (now - one.start) / one.ms));
      this.state[key] = one.from + (one.to - one.from) * one.ease(progress);
      if (progress < 1) continue;
      this.running.delete(key);
      one.done();
    }
  }
}
