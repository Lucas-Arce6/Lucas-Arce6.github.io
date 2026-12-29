# Portfolio, etapa 5: el marco de las demos (plan de implementación)

> **Para agentes:** usar superpowers:executing-plans (ejecución nativa) tarea por tarea, con tests primero. Los pasos
> usan casillas (`- [ ]`) para seguir el avance.

**Objetivo:** que las seis demos se sientan parte del mismo sitio. Arriba, la misma barra: vuelve al portfolio, dice qué
proyecto es, lleva a su página y a su código, y cambia el idioma. Y mientras algo carga, una grabación y cuánto falta.

**Arquitectura:** el sitio publica un archivo más, `/frame.js`, sin librerías, armado con los datos de `content/`. Cada demo
publicada lo carga como lo primero de su página. Las demos y el portfolio comparten dominio, así que no se le pide nada a
nadie más. En la compu, o en la copia que publique otra persona, ese archivo no está y la demo anda igual que siempre.

**Stack:** el de siempre. Ninguna librería nueva.

**Spec:** `docs/diseno.md`, "Las seis demos". El color de fondo, la letra y el orden de cada demo son de la etapa 6.

## Decisiones técnicas
- **Un solo lugar.** La barra y la espera viven acá: cambiar un título o un color no pide tocar las seis demos.
- **Aislada** (shadow DOM): los estilos de la demo no la desarman, ni ella a la demo.
- **Antes de pintar.** El script bloquea y está primero en `<body>`: la barra aparece con la página, no la empuja después.
- **La demo es la dueña de su idioma.** La barra avisa (`demo:lang`) y mira el `lang` de la página; no guarda nada.
- **El mismo encabezado que la página del proyecto:** mismo color, mismo nombre, misma letra. Al pasar de una a la otra, queda.
- **Cuánto falta es una estimación medida,** y al pasarse lo dice. Nunca muestra que terminó algo que no terminó.

## Lo que le ofrece a una demo
```ts
// <script src="/frame.js" data-project="quixote-gpt"></script>, primero en <body>
// Deja data-framed y --frame-bar (el alto de la barra) en <html>.
addEventListener("demo:lang", (event) => event.detail /* "en" | "es" */);
window.demoFrame?.wait(box: HTMLElement, what: "python" | "server", options?: { film?: boolean }): { done(): void; fail(): void };
```

## Lo que más puede fallar sin que lo note una tarea (Review Focus)
1. **La demo escucha el teclado** (los autos con la barra espaciadora, los números con las cifras): escribir o apretar Enter
   sobre la barra no tiene que hacer nada en la demo, y un click en la barra no le saca el teclado a la demo.
2. **Cambiar de idioma con la demo a medio cargar:** una sola pantalla de espera, en el idioma nuevo.
3. **La demo contesta antes que baje la grabación,** o la grabación no baja: la espera se va o sigue, sin errores.
4. **Alguien copia el repo de una demo y lo publica en su cuenta:** no hay barra, ni nada roto a la vista.
5. **Celular de 320 en castellano,** que es donde los textos de la barra son más largos.

## Tareas
### Tarea 1: la barra
**Archivos:** `src/frame/{frame,shared,bar,data,words}.ts`, `src/frame/bar.css`, `src/plugin.ts`, `tests/frame.test.ts`, `tests/site.ts`.
**Produce:** `frame.js` en el sitio armado; en la página, `<demo-bar>`, `data-framed`, `--frame-bar` y el aviso `demo:lang`.
- [x] Tests que fallan: a dónde lleva cada link en cada idioma; sigue al `lang` de la página y avisa al apretar; estilos ajenos
  no la tocan; el teclado no se escapa; sin proyecto o con uno en borrador no hace nada; 320, 390 y 1440 sin desbordar; pesa
  menos de 20 KB; está antes que el contenido.
- [x] Implementarla y mirarla. Commit.

### Tarea 2: la espera
**Archivos:** `src/frame/{wait.ts,wait.css,words.ts}`, `tests/frame.test.ts`.
**Produce:** `window.demoFrame.wait(box, what, { film })`.
- [x] Tests que fallan: muestra la grabación y cuánto falta; al pasarse lo dice; `done()` la saca y `fail()` lo cuenta y deja la
  grabación; con menos movimiento queda la imagen quieta; sin grabación, solo el renglón con su barra; cambia de idioma.
- [x] Implementarla y mirarla. Commit.

### Tarea 3: los dos de autos
**Archivos:** `web/page/{index.html,page.css,page.js}` de cada uno (la misma hoja y el mismo script en los dos), y sus tests.
- [x] Tests que fallan: la página carga el marco con su nombre; la espera es la del marco si está; lo repetido se esconde.
- [x] Implementarlo y mirarlo con una carrera de mentira que tarda. Commit.

### Tarea 4: dígitos y Quijote
**Archivos:** `build_page.py`, `app.js`, `styles.css` y los tests de cada uno.
- [x] Tests que fallan: el marco va solo en la página publicada; `?lang=` manda sobre lo guardado.
- [x] Dígitos: la espera del servidor con grabación. Quijote: ya abre con la primera visita guardada, así que solo el renglón.
- [x] Mirarlos con el servidor dormido, y despertándolo. Commit.

### Tarea 5: SQL y facturas
**Archivos:** `build_page.py`, `app.js`, `styles.css` (SQL); `vite.config.ts`, `src/lang.ts`, `src/styles.css` (facturas); tests.
- [x] Tests que fallan: lo mismo que en la tarea 4. No esperan a nadie, así que no llevan pantalla de espera.
- [x] Implementarlo y mirarlo. Commit.

### Cierre
- [ ] Las seis en compu y celular, en los dos idiomas, desde el portfolio y de vuelta. Tests de cada proyecto y revisión final.
- [ ] Mostrárselo a Lucas. Con su OK: primero el portfolio (tiene que estar `/frame.js`), después un pull request por demo.
