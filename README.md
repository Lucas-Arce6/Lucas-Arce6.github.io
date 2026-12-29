# Lucas Arce, portfolio

**[lucas-arce6.github.io](https://lucas-arce6.github.io)** · [en castellano](https://lucas-arce6.github.io/es/) ·
[CV](https://lucas-arce6.github.io/cv/) · [LinkedIn](https://www.linkedin.com/in/arce-lucas)

The site where my projects live: a gallery you walk through, one page per project in its own color, my background and a CV.
Every page exists in English and Spanish.

[![The gallery: a curved ribbon of project recordings floating over mountains drawn with lines, which take the colors of each screen](docs/media/gallery.jpg)](https://lucas-arce6.github.io)

**Resumen en español:** el sitio que muestra mis proyectos y mi experiencia, en inglés y castellano. Cada proyecto es una
carpeta con sus textos, una captura y un video corto, y sumar uno no toca el código. Los pasos están en
[Cómo sumar algo](#cómo-sumar-algo).

## How it works

- **Content is files.** Each project is a folder in `content/projects/`, each job or course a file in `content/experience/`.
  Order, counts, dates, the list of tools, "next project" and the share images are worked out from them.
- **Nothing incomplete goes out.** `npm run check` reads every file and says, in one sentence each, what is missing or wrong:
  a text without its translation, a color where text can't be read, a heavy video, a phone number in a public page.
- **The CV writes itself.** It is one more page built from the same files, and the build prints it as a PDF, so a new project
  reaches the CV without anybody editing it. It shrinks to stay on one page, down to a size that still reads well.
- **Plain pages first.** The HTML is written at build time, so it reads and navigates without JavaScript. Text and links are
  never drawn by the 3D scene: the keyboard, a screen reader and "open in a new tab" work as on any page.
- **The 3D gallery is an extra.** A curved ribbon of projects hangs over a landscape, and each screen casts its own colors on
  the ground. Opening a project stretches its screen into the next page while the browser fetches it, without a reload.
- **It steps aside when it can't keep up.** Reduced motion, no WebGL, a graphics card that resets or a slow computer all get a
  flat gallery with the same content. Whoever asks for reduced motion sees no video until they press play.
- **The demos wear the same frame.** The build also makes [`/frame.js`](src/frame/frame.ts), which each demo loads from its own
  repo: a bar in the project's color that leads back here, to the project's page and to its code, and changes the language.
  While a demo loads Python or wakes up a free server, it shows the project's recording and about how long is left. A demo
  that can't find the file works on its own.
- **The mountains are drawn by a formula,** not by an image editor. On the About page, the white line is a real gradient
  descent running down that same surface: the way a model learns.

## Run it

Needs Node 22.18 or newer, and Chrome or Edge for the tests and the share images.

```bash
npm install
npm run dev      # the site, reloading as you edit content/
npm test         # content rules, pages, and a real browser at nine screen sizes
npm run build    # the finished site, in dist/, with its share images and the CV in PDF
npm run links    # do the demos, repos and profiles it links to answer?
```

GitHub runs the tests on every change and publishes what reaches `main` on GitHub Pages. If a test fails, the site that was
online stays. Once a week it also checks the links to the outside; after 60 days without
changes, GitHub pauses that check until somebody turns it back on.

## How it is tested

The tests build the site and open it in a real browser, on a desktop, a tablet and two phone sizes, in both languages. They
walk it with the keyboard alone and check that nothing is cut or wider than the screen, that only one video plays, and that
the home page needs less than 400 KB before the video, 3D included. Another test adds a project and a job from scratch and
looks for them on every page where they belong.

They also check that no page asks another site for anything, and that nothing is stored in the browser: no trackers, no
cookies.

The 3D gallery has its own: going back in the middle of an animation, a drag that ends on a link, losing the graphics card,
coming and going without piling up memory. To check that text can be read over a moving landscape, a test takes a picture of
the page without its letters and measures the contrast of each line against what is really behind it: at least 4.5.

## Cómo sumar algo

```bash
npm run new project nombre-del-proyecto
npm run new experience nombre-del-lugar
```

La orden crea el archivo en borrador, con todos sus campos, y dice qué completar. Un borrador no se muestra ni frena nada.

1. Completá los textos en inglés y en castellano. En un proyecto, elegí el color de su sala y sumá su imagen y su video en los
   dos idiomas: `poster.en.jpg`, `clip.en.mp4`, `poster.es.jpg` y `clip.es.mp4`. Todos van de 16:10, como la pantalla de la
   galería, y la imagen es el primer cuadro del video: así uno pasa al otro sin salto.
2. Borrá la línea `"draft": true` y corré `npm run check`: nombra lo que falte.
3. Miralo con `npm run dev`.
4. Si el proyecto tiene una demo en este mismo dominio, ponele la barra. Va lo primero de `<body>`, y solo en la versión
   publicada: `<script src="/frame.js" data-project="nombre-del-proyecto"></script>`. Lo que la demo tiene que hacer con ella
   está contado en [`src/frame/frame.ts`](src/frame/frame.ts).

El retrato de "Sobre mí" es `content/portrait.webp`, una foto con el fondo transparente. Es opcional: sin ese archivo, la página
va sin foto.

Para terminar un trabajo o un estudio, se le pone la fecha en `"end"`. Con más de ocho proyectos, la galería muestra los que
tengan `"featured": true`, y la lista los muestra todos.

## Built with

TypeScript, Vite, Vitest and [Three.js](https://threejs.org), the only library the site loads. The typeface is
[Archivo](https://github.com/Omnibus-Type/Archivo), under the [SIL Open Font License](src/client/fonts/Archivo-OFL.txt).
The idea of a gallery that bends as you move it comes from [Jesper Landberg](https://jesperlandberg.com)'s site; the code,
the drawings and the texts are mine.

I built it with [Claude Code](https://claude.com/claude-code): I decide what gets built and how it should look, and every
stage goes through a written plan, tests and a review. The design and the plans are in [docs/](docs), in Spanish.

The code is under the [MIT license](LICENSE). The texts, recordings and images in `content/` are about me and my projects:
please replace them with yours.
