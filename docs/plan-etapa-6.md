# Portfolio, etapa 6: el rediseño de cada demo (plan de implementación)

> **Para agentes:** usar superpowers:executing-plans (ejecución nativa) tarea por tarea, con tests primero. Los pasos
> usan casillas (`- [ ]`) para seguir el avance.

**Objetivo:** que al pasar del portfolio a una demo se siga en la misma sala: el color del proyecto de fondo, la demo en un
panel al centro y Archivo en todo lo que dice la página. Cada demo conserva lo suyo y suma algo que se mueva con sentido.

**Spec:** `docs/diseno.md`, "Las seis demos". Los modelos, los servidores y los resultados no se tocan.

**Orden:** de a una, cada una con su OK antes de publicarla. Primero quixote-gpt; las otras cinco suman acá su parte.

## Lo que vale para las seis
- **La barra y el fondo son una sola cosa:** el color del proyecto sale de `content/`, y un test compara que sea el mismo.
- **Dos letras, dos voces.** Archivo es la página; la letra propia de cada demo es solo para lo que hace el modelo.
- **Archivo se baja una vez:** con la barra puesta, la demo usa la que ella ya trajo ("Archivo Frame"); sola, la suya.
- **Un solo gesto fuerte por demo,** y que muestre algo que antes había que explicar.
- **Se prueba con un navegador de verdad,** sin librerías nuevas: los tests abren la página en Chrome y miden adentro.

## quixote-gpt
**Hoy:** toda la pantalla es la hoja, con la letra que tenga cada compu (Palatino en Windows, otra en un celular). Los botones
quedan lejos en el celular: primero están las diez apuestas.

**La idea:** sala bordó y, al centro, una hoja del libro. La hoja sigue rayada como la rayaba un copista, pero en rosa viejo
(la tinta roja aguada con que se rayaban) en vez de beige, y la letra pasa a ser una de imprenta antigua, IM Fell Double Pica,
que viaja con la página.

**El gesto: las letras que cuelgan.** La pregunta es "¿qué letra sigue?", y la respuesta aparece ahí mismo: después de la última
letra cuelgan las candidatas, una por renglón, con más tinta cuanto más probable. Mientras escribe, esa fila corre con él; en
un sorteo, la que salió queda en rojo arriba y debajo se ven las que perdieron.

```
 ¿Qué letra sigue?                      Este GPT chiquito aprendió a escribir…
 ┌ Don Quijote, en castellano ┐ Don Quixote, en inglés
 ├───────────────────────────────────────────┬──────────────────────────┤
 │ El caballero levantó la lanza contra el go│ Sus apuestas             │
 │                                          r│ o ▇▇▇▇▇▇▇▇        57 %   │
 │                                          a│ r ▇▇▇             18 %   │
 │ [Que siga] [Sortear una letra] Empezar…   │ Temperatura ───▮─── 0,8  │
 ├───────────────────────────────────────────┴──────────────────────────┤
 │ A dónde miró                                Sus 36 cabezas           │
 └──────────────────────────────────────────────────────────────────────┘
 Cómo aprendió a escribir (otra hoja, con su perilla)
 Qué es y qué no es (sobre el bordó)
```

**Lo que más puede fallar sin que lo note una tarea (Review Focus)**
1. **Las dos capas de la hoja** (el campo de texto y su espejo) se corren si cambia la letra, o si la letra propia tarda en bajar.
2. **Las letras que cuelgan** no pueden tapar texto, empujar renglones, ni leerse dos veces en un lector de pantalla.
3. **En el celular,** "Frenar" tiene que quedar a mano aunque la hoja crezca mientras escribe.
4. **Sin la barra** (en la compu, o publicada en otra cuenta) la página está completa: nombre, idioma, links y Archivo.
5. **Con menos movimiento** no hay entrada animada ni nada que corra solo.

### Tarea 1: probar en un navegador de verdad
**Archivos:** `tests/test_p04_page.py`.
- [x] Una prueba que levanta la app con el modelo de juguete, la abre en Chrome y mide adentro. Sin Chrome, se saltea.
- [x] La primera medida, sobre lo que hay hoy: las dos capas de la hoja coinciden letra por letra.

### Tarea 2: la sala, la hoja y las letras
**Archivos:** `minigpt/app/static/{index.html,styles.css,app.js,fonts/}`, tests.
- [x] Tests que fallan: el fondo es el color del proyecto; no hay desborde en 320, 390, 768 y 1440, en los dos idiomas; todo texto se
  lee (4,5 de contraste); en 390 "Que siga" entra en la primera pantalla; con la barra no se repite nada, sin ella está todo.
- [x] Implementarlo y mirarlo. Commit.

### Tarea 3: las letras que cuelgan
**Archivos:** `app.js`, `styles.css`, tests.
- [x] Tests que fallan: cuelgan del final del texto, una por renglón y en el orden de las apuestas; en un sorteo no se repite la que
  salió; no mueven ningún renglón; hoja vacía o letra desconocida, no hay ninguna; son invisibles para un lector de pantalla.
- [x] Implementarlo y mirarlo escribiendo, en compu y celular. Commit.

### Cierre
- [x] Tests del proyecto, `ruff`, revisión independiente y arreglos.
- [x] Mostrárselo a Lucas andando. Con su OK: la imagen para compartir, el GIF del README y el video del portfolio nuevos, el pull
  request de la demo, y mirarla online.

## digit-lens
**Hoy:** toda la pantalla es la hoja cuadriculada y abre vacía: tres cuadros sin nada adentro. Todo va en la misma letra, la
manuscrita, y lo más importante del proyecto (que el dibujo se recorta, se achica y se centra) está en un renglón de texto.

**La idea:** sala naranja y, al centro, una hoja de cuaderno blanca. Todo se apoya en sus cuadraditos: el lienzo mide 14, cada
barra vale un 10 % por cuadradito, y los mapas de adentro van a escala (los de 14 × 14 miden la mitad que los de 28 × 28).
Archivo es la página; la manuscrita (Recursive) queda solo para los números.

**El gesto: la lupa.** Mientras se dibuja, un recuadro sigue al número, y de sus puntas salen dos rayas hasta el cuadro de lo que
ve la red. Se ve el recorte sin leer nada: con un número chiquito en una esquina, las rayas se abren.

**Al abrir:** se dibuja solo un 9 chico y corrido. Con el círculo, la red dice 0; con el palo, 9. El primer trazo de la persona lo
borra.

```
 Dibujá un número                                   Una red neuronal chica lo lee mientras dibujás…
 ┌─────────────────────────────────────────────────────────────────────────────────────┐
 │ Un ejemplo   Deshacer Borrar     Lo que ve la red            Su respuesta            │
 │ ┌───────────────────┐            ┌───────────────────┐       9  Es un 9: 99 %        │
 │ │                   │     _______│    ▒▓▓▓▒          │       0 ▏                     │
 │ │  ┌───┐____________│____/       │    ▓▒ ▒▓          │       …                       │
 │ │  │ 9 │____________│__          │    ▒▓▓▓▓          │       9 ▇▇▇▇▇▇▇▇▇▇            │
 │ │  └───┘            │  \_________│       ▓▒          │                               │
 │ └───────────────────┘            └───────────────────┘                               │
 ├─────────────────────────────────────────────────────────────────────────────────────┤
 │ Lo que se enciende adentro:  16 lupitas (4 × 4)          32 lupitas (8 × 4)           │
 └─────────────────────────────────────────────────────────────────────────────────────┘
 Qué tan bien lee (sobre el naranja)
```

**Lo que más puede fallar sin que lo note una tarea (Review Focus)**
1. **El ejemplo no es un dibujo de la persona:** no se guarda, no entra al examen y no pisa lo que alguien ya empezó a dibujar.
2. **La lupa tiene que decir la verdad:** el recuadro es lo que se recorta, también después de girar el celular o con el preparado
   apagado (ahí va el lienzo entero).
3. **El examen no puede mostrar nada de la red,** tampoco la lupa.
4. **En el celular,** el lienzo, lo que ve la red y la respuesta entran juntos en la primera pantalla.
5. **Sin la barra, sin servidor o con menos movimiento,** la página está completa.

### Tarea 1: la hoja, la lupa y el ejemplo
**Archivos:** `app/static/{index.html,styles.css,app.js,fonts/}`, `tests/test_p02_page.py`.
- [x] Tests en un navegador de verdad (como los de quixote-gpt), y que fallen: el fondo es el color del proyecto, no hay desborde en
  320, 390, 768 y 1440, todo texto se lee; el ejemplo abre dibujado y el primer trazo lo borra; la lupa une el recorte con la grilla.
- [x] Implementarlo y mirarlo, también el examen y el boletín, que solo están en la compu. Commit.

### Cierre
- [x] Tests del proyecto, `ruff`, revisión independiente y arreglos.
- [x] Mostrárselo a Lucas. Con su OK: imagen para compartir, GIF y capturas del README, video del portfolio, pull request, y mirarla online.
