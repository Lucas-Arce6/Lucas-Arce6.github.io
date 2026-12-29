/** Las montañas de la portada de LinkedIn, con su misma fórmula, dibujadas una vez como SVG al armar el sitio. */

const WIDTH = 1584;
const HEIGHT = 396;
const ROWS = 64;

// Cada loma: altura, dónde está su punta (x, y) y qué tan ancha es para cada lado.
export const HILLS = [
  [3.2, -8.9, 6, 1.9, 2], [1.5, -6, 8.4, 1, 1.4], [0.7, -9.5, 3.6, 1.8, 1.4], [3.7, 10.6, 6, 1.75, 2.1],
  [1.7, 8.2, 8.8, 0.85, 1.3], [0.8, 9.8, 3.2, 1.7, 1.3], [-1.05, 0.9, 3.9, 2.4, 1.5], [0.42, 4.9, 1.9, 1.3, 1.1],
  [0.35, 0.6, -0.6, 3.5, 1.1], [0.4, -3.4, 3.6, 1.4, 1.2],
] as const;

/** La altura del terreno en cada punto. */
export function height(x: number, y: number): number {
  const [dx, dy] = [x - 0.9, y - 3.6];
  let z = 0.02 + 0.0125 * dx * dx + 0.012 * dy * dy * (dy > 0 ? 1 : 0.25);
  for (const [tall, cx, cy, sx, sy] of HILLS) z += tall * Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
  return z + 0.07 * Math.sin(1.25 * x + 0.6 * y) * Math.cos(y - 0.4 * x) + 0.035 * Math.sin(2.3 * x - 1.3 * y);
}

/** De un punto del terreno a su lugar en el dibujo: lo lejano, más chico y más arriba. */
function project(x: number, y: number, z: number): [number, number] {
  const near = 760 / (5.2 + y);
  return [792 + x * near * 0.92, 190 + (2.15 - z) * near * 0.62];
}

/** Descenso por gradiente con impulso: una bolita que siempre da el próximo paso cuesta abajo. */
export function descent(): [number, number][] {
  let [x, y, vx, vy] = [10, 5, 0, 0];
  const step = 1e-3;
  const path: [number, number][] = [[x, y]];
  for (let i = 0; i < 1500; i++) {
    vx = 0.9 * vx - (0.012 * (height(x + step, y) - height(x - step, y))) / (2 * step);
    vy = 0.9 * vy - (0.012 * (height(x, y + step) - height(x, y - step))) / (2 * step);
    [x, y] = [x + vx, y + vy];
    const [lastX, lastY] = path.at(-1)!;
    if (Math.hypot(x - lastX, y - lastY) > 0.12) path.push([x, y]);
  }
  return [...path, [x, y]];
}

/** Una línea suave que pasa por todos los puntos (Catmull-Rom escrita como curvas de SVG). */
function smooth(points: [number, number][]): string {
  const n = (value: number) => String(Math.round(value * 10) / 10);
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]!;
  let line = `M${n(at(0)[0])} ${n(at(0)[1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const first = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6] as const;
    const second = [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6] as const;
    line += `C${n(first[0])} ${n(first[1])} ${n(second[0])} ${n(second[1])} ${n(c[0])} ${n(c[1])}`;
  }
  return line;
}

// El color cambia con la altura: aguamarina abajo, naranja en las puntas.
const RAMP: [number, string][] = [
  [-0.6, "#96ffe2"], [0.1, "#3ccdbe"], [0.6, "#269298"], [1.15, "#789696"], [1.8, "#f08e62"], [3, "#ffb25c"], [4.4, "#ffe8b0"],
];

export function terrain({ path = false } = {}): string {
  const [low, high] = [RAMP[0]![0], RAMP.at(-1)![0]];
  const stops = RAMP.map(([z, color]) => `<stop offset="${((z - low) / (high - low)).toFixed(3)}" stop-color="${color}"/>`).join("");
  const gradients: string[] = [];
  const rows: string[] = [];
  for (let row = 0; row < ROWS; row++) {
    const t = row / (ROWS - 1);
    const y = 13.6 * (1 - t) ** 1.2 - 3.1; // de lo más lejano a lo más cercano: cada fila tapa a las de atrás
    const reach = ((WIDTH / 2 + 60) * (5.2 + y)) / (760 * 0.92);
    const count = Math.round(26 + 34 * (1 - t));
    const points = Array.from({ length: count }, (_, i) => {
      const x = -reach + (2 * reach * i) / (count - 1);
      return project(x, y, height(x, y));
    });
    const [bottom, top] = [project(0, y, low)[1].toFixed(1), project(0, y, high)[1].toFixed(1)];
    gradients.push(`<linearGradient id="g${row}" href="#r" x1="0" x2="0" y1="${bottom}" y2="${top}"/>`);
    const fade = (0.42 + 0.58 * Math.min(1, t * 1.6)).toFixed(2);
    rows.push(`<path d="${smooth(points)}V${HEIGHT + 9}H-60Z" stroke="url(#g${row})" stroke-opacity="${fade}" stroke-width="${(0.75 + t).toFixed(2)}"/>`);
  }
  let ball = "";
  if (path) {
    const points = descent().map(([x, y]) => project(x, y, height(x, y) + 0.03));
    const [x, y] = points.at(-1)!.map((value) => value.toFixed(1)) as [string, string];
    ball =
      `<path d="${smooth(points)}" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>` +
      `<circle cx="${x}" cy="${y}" r="46" fill="url(#b)"/><circle cx="${x}" cy="${y}" r="8" fill="#fff"/>`;
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMax slice"><defs>` +
    `<linearGradient id="r" gradientUnits="userSpaceOnUse">${stops}</linearGradient>${gradients.join("")}` +
    `<linearGradient id="f" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="60" y2="${HEIGHT}"><stop stop-color="#0f4c52"/><stop offset="1" stop-color="#062b33"/></linearGradient>` +
    `<radialGradient id="b"><stop stop-color="#beffee" stop-opacity=".85"/><stop offset="1" stop-color="#78ffe1" stop-opacity="0"/></radialGradient>` +
    `</defs><g fill="url(#f)">${rows.join("")}</g>${ball}</svg>`
  );
}
