# Portfolio, etapa 1: contenido y páginas (plan de implementación)

> **Para agentes:** usar superpowers:executing-plans (ejecución nativa) tarea por tarea, con tests primero. Los pasos
> usan casillas (`- [x]`) para seguir el avance.

**Objetivo:** el portfolio completo y navegable sin animación, en inglés y castellano, armado desde archivos: sumar un
proyecto o una experiencia es cargar una carpeta o un archivo, sin tocar el código.

**Arquitectura:** `content/` guarda los datos y los medios. Un cargador los lee, un control dice qué falta, y unas
funciones puras arman el HTML de cada página. Un plugin de Vite sirve esas páginas en `npm run dev` y las escribe en
`dist/` en `npm run build`. El JavaScript del navegador solo mejora lo que ya funciona sin él.

**Stack:** Vite 8.4.4, TypeScript 7.1.2 y Vitest 5.1.2 (las versiones de los proyectos 6 y 7) y `@types/node`, los tipos
de Node para TypeScript. Las pruebas en navegador manejan el Chrome o el Edge ya instalado, sin sumar
Playwright. Three.js entra en la etapa 2.

**Spec:** `docs/diseno.md`, en esta carpeta.

## Decisiones técnicas
- **JSON con un control propio,** no YAML ni una librería de validación: cero dependencias, y los mensajes del control
  dicen qué falta con palabras.
- **El orden sale solo.** Primero el proyecto de portada (`opensWith`) y después del más nuevo al más viejo, por fecha de
  publicación. En la etapa 2 la cinta reparte ese mismo orden a los dos lados.
- **Lo que se puede calcular no se carga:** el color del texto (el que más contrasta), la proporción del video (la de su
  imagen), la cantidad de proyectos en los títulos, las fechas escritas y la lista de herramientas.
- **Páginas de verdad,** una por dirección, con su título, descripción e imagen para compartir. La etapa 2 les pone la
  galería encima sin cambiar las direcciones.
- **El paisaje de fondo es un SVG** calculado con una fórmula. En la etapa 2 queda como
  fondo de quien no tiene 3D.

## Restricciones globales
- Comentarios y mensajes del control en castellano, nombres de código en inglés.
- Direcciones: `/`, `/list/`, `/about/`, `/work/<id>/` y las mismas bajo `/es/`. Además `404.html`, `sitemap.xml` y
  `robots.txt`. Dirección del sitio: `https://lucas-arce6.github.io`.
- Inglés por defecto. Los links a las demos llevan `?lang=en` o `?lang=es`.
- Colores: fondo `#052a33` y `#0b4a52`, texto claro `#f3fbf7`, texto oscuro `#052a33`. Letra: Archivo, desde el sitio.
- Contraste AA (4,5). Hasta 400 KB para ver la portada, sin contar video. Video: hasta 1,5 MB. Imagen: hasta 150 KB.
- Sin teléfono, sin mail y sin proyectos que todavía no son públicos. Nada se publica en esta etapa.
- Se usa entero con teclado y se lee desde 320 px de ancho. Con movimiento reducido no arranca ningún video solo.

## Lo que más puede fallar sin que lo note una tarea (Review Focus)
1. **Se suma el séptimo proyecto y un texto sigue diciendo "seis",** o queda fuera de la lista, del mapa del sitio o del
   "siguiente proyecto" (tarea 6: se suma uno de prueba y se arma el sitio entero).
2. **Un borrador se escapa:** su página no está, pero su video, su nombre en el mapa del sitio o su herramienta sí
   (tarea 3, `a draft leaves no trace`).
3. **Se carga la misma herramienta con otro nombre** ("Pytorch" y "PyTorch") y sale dos veces (tarea 1).
4. **Un texto trae `<`, `&` o comillas:** se ve escrito y no rompe la página (tarea 3).
5. **Un título largo o una palabra larga** en un celular angosto ensancha la página (tarea 5, a 320 px).

## Archivos
```
content/site.json                      quién sos, textos generales, links, idiomas, proyecto de portada
content/projects/<id>/                 project.json, poster.jpg, clip.mp4
content/experience/<id>.json           un trabajo o un estudio
src/content/{types,load,check,derive}.ts   leer, controlar y calcular
src/pages/{html,layout,pages,words,terrain}.ts   el HTML de cada página, en dos idiomas
src/client/{main.ts,style.css,fonts/}  lo que corre en el navegador
src/plugin.ts                          las páginas dentro de Vite
scripts/{check,new,share}.ts           controlar, sumar algo nuevo, imágenes para compartir
tests/                                 *.test.ts (sin navegador) y browser.test.ts (con navegador)
```

## Tareas

### Tarea 1: el contenido y su control (`src/content/{types,load,check}.ts`, `scripts/check.ts`, `content/`)
**Produce:**
- `type Lang = "en" | "es"`; `Project { id, published: "AAAA-MM-DD", draft?, featured?, color, demo, code, stack: string[],
  en: ProjectText, es: ProjectText }`; `ProjectText { title, result, topic, what, how, found, facts: [string, string][] }`;
  `Entry { id, kind: "work" | "study", draft?, start, end: string | null, place, link?, stack?, en: EntryText, es: EntryText }`
  con `EntryText { role, points: string[] }`; `Site { name, url, opensWith, linkedin, github, alsoUses: string[], en, es }`.
- `loadContent(dir): { site, projects, entries }`: lee todo, con el `id` de la carpeta o del archivo, y las medidas de cada imagen.
- `checkContent(content): string[]`: un mensaje por problema, con el archivo y qué hacer; vacío si está todo bien.
- `contrast(a, b): number` e `inkOn(color): string`.
- [x] Tests que fallan (`tests/check.test.ts`): el contenido real no tiene problemas; falta el castellano de un título;
  una cantidad distinta de datos o de puntos entre idiomas; un campo mal escrito; un video de 1,6 MB; falta la imagen; un
  color donde ningún texto llega a 4,5; un teléfono, un mail, una ruta de Windows y una clave dentro de un texto;
  "Pytorch" junto a "PyTorch"; una fecha que no existe y un final anterior al comienzo; `opensWith` que no existe o es un
  borrador; un JSON roto nombra el archivo; más de ocho proyectos sin destacados.
- [x] Implementar, cargar los seis proyectos con los textos del prototipo y tres entradas (TallyParcel, VCP y UNL) con los
  datos del CV. `npm run check` dice cuántos hay y termina bien. Commit.

### Tarea 2: lo que se calcula (`src/content/derive.ts`)
**Produce:** `visible(content)` (sin borradores); `ordered(content): Project[]`; `gallery(content): Project[]` (hasta ocho);
`next(content, id): Project`; `tools(content): { name, projects: string[] }[]`; `timeline(content, kind): Entry[]`;
`period(entry, lang): string`; `count(n, lang): string`.
- [x] Tests que fallan (`tests/derive.test.ts`): el orden real es quixote-gpt, invoice-inbox, text-to-sql-qlora,
  rl-vs-evolution-cars, digit-lens, neuroevolution-cars; uno nuevo queda segundo; el siguiente del último es el primero;
  con nueve, la galería usa los destacados y `ordered` trae los nueve; lo vigente va antes que lo terminado y después lo
  más nuevo; "February 2026 to today" y "Febrero de 2026 a hoy"; `count(6)` da "Six" y "Seis", `count(13)` da "13".
  Implementar. Commit.

### Tarea 3: las páginas (`src/pages/`, `src/plugin.ts`, `vite.config.ts`)
**Consume:** todo lo de las tareas 1 y 2. **Produce:** `html` (etiqueta de plantilla que escapa lo que se inserta);
`routes(content): Route[]` con `Route { path, lang, view: "home" | "list" | "about" | "work", id? }`;
`render(content, route, assets): string`; `sitemap(content): string`; `portfolio(): Plugin`.
- [x] Tests que fallan (`tests/pages.test.ts`): cada proyecto visible tiene su página en los dos idiomas; cada página tiene
  un solo `h1`, título y descripción propios, dirección canónica, su par en el otro idioma e imagen para compartir; todos
  los links internos llegan a una página que existe; `<`, `&` y comillas salen escritos; las demos llevan el idioma;
  `a draft leaves no trace` (arma el sitio con un borrador y busca su nombre en todo `dist/`).
- [x] Implementar. `npm run build` escribe `dist/`; `npm run dev` muestra lo mismo y recarga al cambiar un contenido. Commit.

### Tarea 4: el aspecto y lo que corre en el navegador (`src/client/`, `src/pages/terrain.ts`)
- Inicio: fila de paneles que se desliza, con el nombre y el resultado de cada uno, botones, flechas del teclado y video en
  el que está a la vista. Lista: el video del señalado al costado. Proyecto: el color de su sala. "Sobre mí": quién sos,
  experiencia, estudios, idiomas y herramientas, sobre el descenso por gradiente.
- [x] Implementar y mirar las cuatro páginas a 1440x900, 820x1180 y 390x844, en los dos idiomas. Commit.

### Tarea 5: el recorrido en navegador (`tests/chrome.ts`, `tests/browser.test.ts`)
**Produce:** `openChrome(): Promise<{ page(url, { width, height, reduced? }), close() }>`, sobre el Chrome o Edge instalado.
- [x] Tests, en 1440x900, 820x1180 y 390x844 y en los dos idiomas: ninguna página es más ancha que la pantalla (también a
  320 px); inicio → proyecto → siguiente → "Sobre mí" → el otro idioma, con teclado; un solo video andando, y ninguno con
  movimiento reducido; sin errores en la consola; contraste de cada texto; la portada pesa hasta 400 KB. Commit.

### Tarea 6: sumar algo nuevo (`scripts/new.ts`, `scripts/share.ts`, `README.md`)
**Produce:** `npm run new project <id>` y `npm run new experience <id>`: crean el borrador con todos los campos y dicen qué
completar. `npm run build` termina con las imágenes para compartir (1200x630), una por proyecto e idioma.
- [x] Test que falla (`tests/new.test.ts`): en una copia del contenido se crea un proyecto y una experiencia, se completan,
  y el sitio armado los muestra en inicio, lista, mapa del sitio, "siguiente", "Sobre mí" y herramientas, con "Seven" y
  "Siete" en los títulos. Sin completar, el control los nombra. Implementar. README en inglés con resumen en castellano. Commit.

### Tarea 7: mostrarlo y cerrar
- [x] Revisión del código terminado. Vista privada para que Lucas la recorra.
