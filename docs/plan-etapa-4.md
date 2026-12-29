# Portfolio, etapa 4: la salida (plan de implementación)

> **Para agentes:** usar superpowers:executing-plans (ejecución nativa) tarea por tarea, con tests primero. Los pasos
> usan casillas (`- [x]`) para seguir el avance.

**Objetivo:** todo listo para que el sitio salga en `lucas-arce6.github.io`: un CV en versión web que se actualiza solo,
un repositorio que se entiende al visitarlo y una revisión de que nada privado viaja. Hacerlo público es un paso aparte,
con aprobación explícita.

**Arquitectura:** el CV es una página más, armada con el mismo `content/`, y al construir el sitio el navegador la imprime
en PDF. GitHub prueba, arma y publica en cada cambio de `main`, y una vez por semana mira que los links de afuera anden.

**Stack:** el de siempre. Ninguna librería nueva.

**Spec:** `docs/diseno.md`, "Salida del portfolio".

## Decisiones técnicas
- **Un solo lugar para los datos.** El CV sale de `content/`: sumar un proyecto lo suma también al CV y a su PDF.
- **Sin teléfono ni mail.** El contacto es LinkedIn y GitHub, escritos con su dirección para que sirvan impresos.
- **Texto de verdad, en una columna:** se puede copiar, buscar y leer con los programas que filtran CV.
- **Una hoja mientras se lea bien:** con más proyectos el PDF se achica solo, y pasa a dos hojas antes que quedar ilegible.
- **El CV no lleva la galería en 3D.** Es una hoja clara, que abre como página común.
- **Un borrador no viaja al repositorio público:** lo deja afuera la herramienta que arma la copia, no la memoria de nadie.
  Si no queda claro que algo esté listo, o si otro archivo nombra a un borrador, no arma nada.
- **Los links de afuera se controlan aparte** de las pruebas: si un sitio ajeno se cae, no frena un cambio.

## Restricciones globales
- Las de las etapas anteriores. El CV entra en una hoja A4 con seis proyectos.
- Nada se hace público en este plan.

## Lo que más puede fallar sin que lo note una tarea (Review Focus)
1. **Llegar al CV desde la galería en 3D y volver con el botón Atrás:** las dos páginas se ven enteras.
2. **Un borrador o un proyecto privado se escapa** en la copia pública: su texto, su video o su nombre.
3. **El PDF sale con los botones, el menú o el fondo** de la página, o parte un trabajo entre dos hojas.
4. **Un sitio que rechaza robots,** como LinkedIn, hace fallar el control de links todas las semanas.
5. **La copia pública no se arma sola:** le falta un archivo que estaba en otra carpeta.

## Tareas
### Tarea 1: el CV en versión web
**Produce:** `Route.view` suma `"cv"` (`/cv/` y `/es/cv/`); `Site.place`; `cvFile(site): string`.
**Archivos:** `src/pages/{pages,words}.ts`, `src/content/{types,check}.ts`, `src/client/style.css`, `content/site.json`,
`tests/fixtures/content/site.json`, `tests/{pages,browser,stage}.test.ts`.
- [x] Tests que fallan: el CV tiene los proyectos, los trabajos, los estudios, las herramientas y los idiomas; "Sobre mí" lo
  enlaza; un proyecto nuevo aparece y un borrador no; desde la galería en 3D se abre y se vuelve con Atrás.
- [x] Implementarlo y mirarlo en compu y celular. Los tests en verde. Commit.

### Tarea 2: el CV en PDF
**Produce:** `scripts/cv.ts` con `printCv(content, outDir)`; `Page.pdf()` en `scripts/chrome.ts`; `npm run build` lo suma.
- [x] Test que falla: al armar el sitio queda un PDF por idioma, de una hoja A4, con los links activos y sin el menú.
- [x] Implementarlo y mirar los dos PDF. Commit.

### Tarea 3: GitHub y los links
**Archivos:** `.github/workflows/{site,links}.yml`, `scripts/links.ts`, `LICENSE`, `package.json`, `tests/links.test.ts`.
- [x] Test que falla: un link roto se nombra con su lugar; uno que rechaza robots no cuenta como roto; uno lento se reintenta.
- [x] Implementarlo. Commit.

### Tarea 4: la copia pública
**Archivos:** `README.md`, `docs/`, y la herramienta que arma la copia, con sus pruebas (no viaja con el sitio).
- [x] Test que falla: un proyecto y una experiencia en borrador no están en la copia, ni sus archivos.
- [x] README con el sitio a la vista. Documentos releídos con ojos de quien visita. Commit.
- [x] La copia sola, en una carpeta nueva: `npm ci`, pruebas y sitio armado.

### Tarea 5: revisión de seguridad de la copia
- [x] Claves, mails, teléfonos, rutas, nombres de proyectos privados y datos escondidos en imágenes, videos, PDF y letra.
- [x] Librerías contra fallas conocidas. Ninguna página pide nada a otro sitio, ni guarda cookies.
- [x] Lo que muestra cada video, cuadro por cuadro.

### Cierre
- [x] Todas las pruebas juntas, una revisión final y la vista privada. Pedir la aprobación para publicar.
