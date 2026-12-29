/** Si la computadora da abasto con el 3D: mira cuánto tarda cada cuadro y, cada tanto, decide. */

/** Cuadros de más de 36 ms: menos píxeles. De más de 66, y ya sin escalones: la plana. De más de 200, la plana directamente. */
const SLOW_MS = { step: 36, give: 66, hopeless: 200 };
const SAMPLE = { frames: 40, ms: 2500 }; // cuánto se mide antes de decidir
const LONGEST_MS = 400; // una pestaña que vuelve trae un cuadro larguísimo

export type Verdict = "keep" | "lower" | "fall";

/** Decide por el cuadro típico, el del medio: unos tirones sueltos, porque baja un video o el equipo está en otra cosa, no
 * son una placa lenta. `patience` agranda los límites. */
export function createPace(patience = 1): (ms: number, canLower: boolean) => Verdict {
  const frames: number[] = []; // cuánto tardó cada cuadro, desde la última decisión
  return (ms, canLower) => {
    frames.push(Math.min(ms, LONGEST_MS));
    if (frames.length < SAMPLE.frames && frames.reduce((sum, one) => sum + one) < SAMPLE.ms) return "keep";
    const typical = frames.sort((a, b) => a - b)[frames.length >> 1]! / patience;
    frames.length = 0;
    if (typical > SLOW_MS.hopeless) return "fall";
    if (typical > SLOW_MS.step && canLower) return "lower";
    return typical > SLOW_MS.give ? "fall" : "keep";
  };
}
