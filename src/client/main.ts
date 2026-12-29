/** Lo que el navegador suma. Sin esto, el sitio se recorre igual: son páginas, links y una fila que se desliza. */
import "./style.css";
import { flat } from "./flat.ts";
import { calm, playback } from "./player.ts";

const PATIENCE_MS = 6000; // cuánto se espera al 3D antes de mostrar la galería plana

const root = document.documentElement;
root.classList.add("js");

let lower: (() => void) | null = null; // cómo desarmar la escena, si está
let read = location.pathname; // la página que se está leyendo

// Las direcciones que puso la galería en 3D no traen su página solas. Si ella ya no está, atrás y adelante recargan.
addEventListener("popstate", () => {
  if (!lower && location.pathname !== read) location.reload();
});

/** La galería plana, desde el comienzo o porque el 3D no pudo seguir. */
function fall(): void {
  lower?.();
  lower = null;
  read = location.pathname;
  root.classList.remove("stage", "live", "leaving");
  flat();
}

const late = (ms: number) => new Promise<never>((_, fail) => setTimeout(() => fail(new Error("El 3D tardó demasiado")), ms));

// La clase "stage" la pone la página, antes de pintar, si el navegador puede con el 3D.
if (!root.classList.contains("stage")) flat();
else {
  try {
    const { raise } = await Promise.race([import("./stage/stage.ts"), late(PATIENCE_MS)]);
    lower = raise(fall);
    calm.addEventListener("change", () => {
      if (!calm.matches || !lower) return;
      playback.paused = true;
      fall();
    });
  } catch {
    fall();
  }
}
