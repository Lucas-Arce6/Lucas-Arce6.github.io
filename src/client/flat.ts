/** La galería plana: una fila que se desliza. Es la de quien no tiene 3D o pidió menos movimiento. */
import { calm, label, narrow, play, playback, video } from "./player.ts";

let screen: HTMLElement | null = null;
video.addEventListener("playing", () => video.classList.add("ready"));

/** El video, sobre la imagen de la pantalla que se le diga. */
function show(next: HTMLElement | null): void {
  if (next !== screen) {
    video.classList.remove("ready");
    video.pause();
    video.remove();
    screen = next;
  }
  if (!screen) return;
  if (playback.paused) return video.pause();
  if (!video.isConnected) screen.append(video);
  play(new URL(screen.dataset.clip!, location.href).href);
}

function pausing(button: HTMLButtonElement): void {
  button.addEventListener("click", () => {
    playback.paused = !playback.paused;
    label(button);
    show(screen);
  });
  label(button);
}

function gallery(reel: HTMLElement): void {
  const panels = [...reel.children] as HTMLElement[];
  const controls = document.querySelector<HTMLElement>(".controls")!;
  const steps = [...controls.querySelectorAll<HTMLButtonElement>("[data-step]")];
  const ticks = [...controls.querySelectorAll<HTMLElement>("[data-tick]")];
  controls.hidden = false;
  let here = -1; // el que está adelante
  let goal = 0; // al que va la fila: es el de adelante, salvo mientras se desliza
  let sliding = false;

  const left = (at: number) => panels[at]!.offsetLeft - parseFloat(getComputedStyle(reel).scrollPaddingLeft);

  function settle(): void {
    const near = panels.map((_, at) => Math.abs(left(at) - reel.scrollLeft));
    const now = near.indexOf(Math.min(...near));
    if (now === goal) sliding = false;
    if (!sliding) goal = now;
    if (now === here) return;
    here = now;
    panels.forEach((panel, at) => panel.classList.toggle("here", at === here));
    ticks.forEach((tick, at) => tick.classList.toggle("on", at === here));
    for (const step of steps) step.disabled = !panels[here + Number(step.dataset.step)];
    show(panels[here]!.querySelector<HTMLElement>(".screen"));
  }

  function go(to: number): void {
    if (!panels[to]) return;
    goal = to;
    sliding = to !== here;
    reel.scrollTo({ left: left(to), behavior: calm.matches ? "auto" : "smooth" });
  }

  for (const step of steps) step.addEventListener("click", () => go(goal + Number(step.dataset.step)));
  ticks.forEach((tick, at) => tick.addEventListener("click", () => go(at)));
  addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    go(goal + step);
  });

  // Si la persona la agarra con el dedo o llega con Tab, manda ella y no el último botón.
  const byHand = () => void (sliding = false);
  reel.addEventListener("pointerdown", byHand);
  reel.addEventListener("focusin", byHand);

  // La rueda común (arriba y abajo) también avanza: de a un proyecto por gesto.
  let quiet = 0;
  reel.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.ctrlKey) return byHand();
    if (document.documentElement.scrollHeight > innerHeight + 1) return; // si la página baja, la rueda es para eso
    event.preventDefault();
    const now = performance.now();
    if (now - quiet > 160) go(goal + Math.sign(event.deltaY));
    quiet = now;
  }, { passive: false });

  reel.addEventListener("scroll", settle, { passive: true });
  addEventListener("resize", settle);
  pausing(controls.querySelector("[data-pause]")!);
  settle();
}

function rows(list: HTMLElement): void {
  const pick = (event: Event) => {
    const row = (event.target as HTMLElement).closest("li");
    if (row) show(row.querySelector<HTMLElement>(".screen"));
  };
  const first = () => show(list.querySelector<HTMLElement>(".screen"));
  list.addEventListener("pointerover", pick);
  list.addEventListener("focusin", pick);
  list.addEventListener("pointerleave", first);
  first();
  const controls = document.querySelector<HTMLElement>(".controls")!;
  controls.hidden = false;
  pausing(controls.querySelector("[data-pause]")!);
}

export function flat(): void {
  const reel = document.querySelector<HTMLElement>(".reel");
  const list = document.querySelector<HTMLElement>(".rows");
  const recording = document.querySelector<HTMLVideoElement>(".work > video");
  if (reel) gallery(reel);
  if (list && !narrow.matches) rows(list);
  if (recording && !playback.paused) recording.play().catch(() => {});
}
