# Portfolio, etapa 3: una grabación nueva por proyecto (plan de implementación)

> **Para agentes:** usar superpowers:executing-plans (ejecución nativa) tarea por tarea, con tests primero. Los pasos
> usan casillas (`- [x]`) para seguir el avance.

**Objetivo:** cada proyecto se presenta con un video nítido de su demo, en inglés para quien mira en inglés y en
castellano para quien mira en castellano. Se pueden volver a hacer con una orden cuando cambie una demo.

**Arquitectura:** los archivos de un proyecto van por idioma, igual que sus textos, y el sitio elige los de la página que
se mira. Las grabaciones salen de las demos andando de verdad, no de un montaje: una cámara maneja el reloj del
navegador y saca un cuadro cada 1/30 de segundo, así el resultado es fluido en cualquier computadora.

**Stack:** el de siempre. Para grabar, aparte del sitio: Node, `chrome-headless-shell` y ffmpeg. Ninguna librería nueva.

**Spec:** `docs/diseno.md`, "Grabaciones nuevas".

## Decisiones técnicas
- **Cuatro archivos por proyecto:** `clip.en.mp4`, `clip.es.mp4`, `poster.en.jpg` y `poster.es.jpg`. Los cuatro son
  obligatorios y tienen la misma forma. Sin plan B en el otro idioma: así no se escapa un video en castellano.
- **Todos de 16:10.** Es la forma de la pantalla del centro de la galería: nada queda recortado.
- **La imagen es el primer cuadro del video, y también el último.** Cada video abre con el resultado a la vista, hace un
  fundido al principio y termina donde abrió. La imagen pasa a video sin salto, y la repetición no se nota.
- **Cambiar de idioma cambia los videos** sin recargar la página, y las imágenes viejas se borran de la placa de video.

## Restricciones globales
- Video de hasta 1,5 MB e imagen de hasta 150 KB. La portada, hasta 400 KB sin contar video.
- Sin datos personales, rutas ni nombres de máquinas en ningún cuadro.
- Nada público: se graba en local.

## Lo que más puede fallar sin que lo note una tarea (Review Focus)
1. **Cambiar de idioma dos veces seguidas:** quedan las imágenes del último, no las que llegaron más tarde.
2. **Cambiar de idioma en la página de un proyecto,** con el video andando: sigue el video del idioma nuevo.
3. **Un proyecto nuevo con un solo idioma grabado:** el control dice cuál falta, con nombre y apellido.
4. **Volver a la galería desde el otro idioma:** cada pantalla muestra lo suyo y no crece la memoria.
5. **Un texto que en castellano ocupa más** y empuja fuera de cuadro lo que el video quería mostrar.

## Guion de cada video (de 10 a 20 segundos, sin rótulos ni sonido)
| Proyecto | Qué se ve |
| --- | --- |
| quixote-gpt | Se escriben tres letras y las apuestas cambian con cada una. Después el modelo sigue solo |
| digit-lens | Un 9 a mano: la red duda con el 0 hasta que baja el palo. Después, los filtros que se encendieron |
| text-to-sql-qlora | La misma pregunta antes y después del ajuste: una consulta que falla y una que anda |
| invoice-inbox | Una factura con un texto escondido que engañó a la IA: el aviso, la fecha corregida y la firma. Abre y cierra con la de la cuenta de banco cambiada |
| neuroevolution-cars | Las generaciones 1, 3, 10 y 30: de chocar en la primera curva a dar la vuelta |
| rl-vs-evolution-cars | La largada y la pelea entre el auto que evolucionó y el que aprendió por premios |

## Tareas
### Tarea 1: imágenes y videos por idioma
**Produce:** `Project.poster` y `Project.clip` pasan a ser `Record<Lang, Media | null>`; `Assets.file(project, name, lang)`.
**Archivos:** `src/content/{types,load,check}.ts`, `src/plugin.ts`, `src/pages/pages.ts`, `scripts/{new,share}.ts`, `README.md`,
`tests/fixtures/`, `tests/{check,new,pages}.test.ts`.
- [x] Tests que fallan: falta `clip.es.mp4` y lo dice por su nombre; una imagen con otra forma que las demás; un
  `clip.mp4` viejo "sobra"; la página en castellano pide los archivos `.es.` y la inglesa, los `.en.`, en las cuatro vistas.
- [x] Implementarlo y mover el contenido actual y el de prueba a los nombres nuevos.
- [x] `npx vitest run tests/check.test.ts tests/new.test.ts tests/pages.test.ts tests/real.test.ts` en verde. Commit.

### Tarea 2: cambiar de idioma con la galería abierta
**Archivos:** `src/client/stage/{stage,scene}.ts`, `tests/stage.test.ts`.
- [x] Tests que fallan: al tocar "ES" el video de la pantalla del centro es el `.es.`, también en la página de un
  proyecto; ir y volver de idioma no deja más texturas en la placa que antes.
- [x] `learn()` compara la dirección del video y no solo el nombre del proyecto; `picture()` borra la imagen anterior; una
  imagen que llega tarde no pisa a la del idioma nuevo.
- [x] Los tests en verde. Commit.

### Tarea 3: la cámara (es una herramienta aparte: no viaja con el sitio)
**Produce:** `camara.mjs` (navegador cuadro a cuadro, puntero visible, ffmpeg), `portfolio_grabar.mjs <proyecto> <dirección> [carpeta] [en|es]`
y `portfolio_autos.py` para los dos proyectos que dibujan con Pygame.
- [x] Test que falla: una página de prueba con una caja que avanza un punto por cuadro da un video de 1600x1000, a 30
  cuadros por segundo, del largo pedido, y su imagen es igual al primer y al último cuadro.
- [x] Implementarla. Commit.

### Tarea 4: las doce grabaciones
- [x] Grabar cada proyecto en los dos idiomas, mirar los cuadros uno por uno y repetir lo que no se lea.
- [x] Sumarlas a `content/projects/`. `npm run check` y las pruebas en verde. Commit.

### Cierre
- [x] Todas las pruebas juntas, una revisión final y la vista privada.
