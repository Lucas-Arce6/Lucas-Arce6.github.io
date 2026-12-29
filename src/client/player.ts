/** El único video del sitio: pasa de una pantalla a otra, y de la galería a la página del proyecto. */

export const calm = matchMedia("(prefers-reduced-motion: reduce)");
/** Pantalla angosta: el mismo corte que en el CSS. */
export const narrow = matchMedia("(max-width: 760px) and (min-height: 521px), (max-width: 560px), (max-aspect-ratio: 95/100)");

export const video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true });
video.setAttribute("aria-hidden", "true");

/** Con movimiento reducido, un video arranca solo si la persona lo pide. */
export const playback = { paused: calm.matches };

export function play(clip: string): void {
  if (video.src !== clip) video.src = clip;
  video.play().catch(() => {}); // el navegador puede no dejar: queda la imagen
}

/** El botón de pausa dice lo que va a pasar al tocarlo. */
export function label(button: HTMLButtonElement): void {
  button.classList.toggle("paused", playback.paused);
  button.ariaLabel = (playback.paused ? button.dataset.play : button.dataset.pause)!;
}
