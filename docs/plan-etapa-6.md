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
