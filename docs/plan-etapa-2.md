# Portfolio, etapa 2: la galería en 3D (plan de implementación)

> **Para agentes:** usar superpowers:executing-plans (ejecución nativa) tarea por tarea, con tests primero. Los pasos
> usan casillas (`- [x]`) para seguir el avance.

**Objetivo:** la galería del prototipo aprobado, encima de las páginas de la etapa 1: la cinta curva, las montañas que
cada pantalla ilumina y el proyecto que se abre desde la cinta, sin perder nada de lo que ya funciona sin 3D.

**Arquitectura:** las páginas siguen siendo HTML de verdad. Un solo lienzo (`canvas`) vive detrás del texto y se
conserva al pasar de una página a otra: el navegador pide la página nueva, cambia el contenido y la dirección, y la
escena se anima mientras tanto. Si algo de eso no se puede, el link hace lo de siempre: abrir la página.

**Stack:** lo de la etapa 1 más Three.js 0.187.0 (elegida en el diseño) y `@types/three`, sus tipos para TypeScript.

**Spec:** `docs/diseno.md`. El prototipo es la referencia del aspecto y del movimiento.

## Decisiones técnicas
- **El 3D es un agregado.** Se baja aparte y después del texto. Mientras llega, la primera pantalla ya está donde va a
  estar la cinta: el lienzo aparece encima sin saltos.
- **Quién ve la versión plana:** quien pidió menos movimiento, quien no tiene WebGL, quien lo pierde a mitad de camino, y
  un equipo donde la escena no llega a 15 cuadros por segundo aun bajando la resolución.
- **El texto y los links son HTML.** El nombre del proyecto centrado es un link que cubre su pantalla: sirven el click, el
  botón del medio, el teclado y un lector de pantalla. La escena no tiene texto.
- **El orden de la vuelta** reparte el de la lista a los dos lados: el segundo a la derecha, el tercero a la izquierda.
- **Las cuentas del movimiento van aparte** (`motion.ts`), sin navegador, para poder probarlas solas.
- **Un video a la vez.** Los de al lado muestran su imagen. Al abrir un proyecto, el mismo video pasa de la cinta a la
  página sin cortarse.
- **La pausa** frena el video y el vaivén de la cinta.

## Restricciones globales
- Las de la etapa 1. Hasta 400 KB para ver el inicio, sin contar video y ya comprimido como lo manda GitHub Pages.
- Contraste de 4,5 medido sobre lo que se ve: las líneas de las montañas pasan por atrás del texto.
- Una sola entrada animada, al abrir el sitio. El resto se mueve cuando la persona hace algo.

## Lo que más puede fallar sin que lo note una tarea (Review Focus)
1. **Tocar atrás, adelante o dos links seguidos en medio de una animación:** termina en la página que dice la dirección.
2. **Entrar directo a un proyecto,** desde un link compartido: se ve entero sin bajar el 3D, y volver a la galería anda.
3. **La computadora no puede con el 3D o la tarjeta se reinicia:** aparece la galería plana y sigue andando.
4. **Más de ocho proyectos, o tres:** la lista muestra uno que no está en la cinta, y la vuelta no deja huecos ni repite.
5. **Girar el teléfono o achicar la ventana** con un proyecto abierto.
6. **Ir y volver muchas veces** no acumula videos ni memoria.

## Archivos
```
src/client/main.ts            arranque: decide entre 3D y plana
src/client/flat.ts            la galería plana (lo que hoy está en main.ts)
src/client/stage/motion.ts    orden de la vuelta, imán, inercia y transiciones (sin navegador)
src/client/stage/shaders.ts   los programas de la placa de video
src/client/stage/scene.ts     la escena: cielo, montañas, pantallas y descenso
src/client/stage/stage.ts     estado, cuadro a cuadro, videos y controles
src/client/stage/travel.ts    pasar de una página a otra sin recargar
tests/motion.test.ts · tests/stage.test.ts
```

## Tareas
### Tarea 1: las cuentas del movimiento (`motion.ts`)
**Produce:** `ring<T>(items: T[]): T[]`, `around(delta, count): number` (distancia más corta en la vuelta),
`rest(from, to): number` (dónde frena), `class Tweens` (`to(key, value, ms, ease)`, `step(now)`, `busy`).
- [x] Test que falla: con seis, la vuelta es quixote, facturas, RL, autos, dígitos, SQL; de 1 a 9 están todos una vez.
  Un gesto chico vuelve a su lugar, uno claro avanza al menos uno, uno largo avanza varios, y siempre frena en un entero.
  Una transición interrumpida sigue desde donde estaba. Implementar. Commit.

### Tarea 2: la escena
**Produce:** `createScene(canvas): Scene` con `arrange(panels)`, `resize()`, `draw(state, rect)`, `hit(x, y, state)`,
`picture(id, source)`, `film(id, video)`, `dispose()`. Las lomas y el descenso salen de `src/pages/terrain.ts`.
- [x] Portarla del prototipo a TypeScript, comentada. `stage.ts` con la cinta en el inicio: rueda, arrastre, dedo, flechas,
  botones y Tab. Marcadores de cuántos hay y dónde estás. Mirarla en compu, tablet y celular contra el prototipo. Commit.

### Tarea 3: pasar de una página a otra (`travel.ts`)
- [x] Test que falla: abrir desde la cinta, seguir al próximo, volver con el botón atrás, lista, "Sobre mí" e idioma. En
  cada paso: dirección, título, idioma, foco en el título nuevo y un solo video. Atrás en medio de una animación. Entrada
  directa a cada página. Ctrl+click y links de afuera, como siempre. Implementar. Commit.

### Tarea 4: la versión plana y lo que puede faltar
- [x] Test que falla: sin WebGL, con movimiento reducido, si no baja la escena, si se pierde la tarjeta y si va lenta, la
  galería plana queda andando y sin errores. Implementar. Commit.

### Tarea 5: medir
- [x] Contraste de los textos sobre la escena, con una foto de cada pantalla sin sus letras. Peso del inicio, comprimido.
  Ida y vuelta repetida. Cambio de tamaño. Con 3, 6 y 9 proyectos. Commit.

### Tarea 6: mostrarlo y cerrar
- [x] Revisión del código terminado. Vista privada nueva. README.
