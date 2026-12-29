/** El marco de las demos: la barra de arriba y la pantalla de espera. Sale como un solo archivo, /frame.js, y cada demo
 * lo carga de acá, como lo primero de <body>:
 *
 *   <script src="/frame.js" data-project="quixote-gpt"></script>
 *
 * Bloquea a propósito: así la barra aparece junto con la página, y no la empuja después. Si el archivo no está (la demo
 * corriendo en una compu, o publicada en otra cuenta), la demo anda igual, con su propio encabezado.
 *
 * Lo que le deja a la demo:
 * - `data-framed` en <html>, para que esconda lo que la barra repite, y `--frame-bar`, el alto de la barra.
 * - El evento "demo:lang", con "en" o "es", cuando alguien aprieta el botón del idioma. La demo sigue siendo la dueña de su
 *   idioma: la barra y la espera miran el `lang` de <html>.
 * - `demoFrame.wait(lugar, "python" | "server")`, para cuando algo tarda. Devuelve `done()` y `fail()`. */
import { bar } from "./bar.ts";
import { at, project, site } from "./shared.ts";
import { wait } from "./wait.ts";

const HEIGHT = 60;

if (project) {
  const root = document.documentElement;
  document.fonts.add(new FontFace("Archivo Frame", `url("${at(site.font)}")`, { weight: "100 900", stretch: "62% 125%", display: "swap" }));
  root.insertBefore(bar(), document.body); // afuera de <body>: sus márgenes y su ancho son de la demo
  root.style.setProperty("--frame-bar", `${HEIGHT}px`);
  root.dataset.framed = ""; // recién con la barra puesta: la demo esconde su encabezado
  Object.assign(self, { demoFrame: { wait } });
}
