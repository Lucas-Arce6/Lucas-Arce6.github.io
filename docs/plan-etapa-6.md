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

## neuroevolution-cars
**Hoy:** 15 segundos de un rectángulo verde y después la ventana de `train.py` entera, achicada: el panel de números no se lee.
Muestra la generación 1, que choca en 5 segundos, y ver a la 20 pide 15 minutos (o un turbo que no se explica solo).

**La idea:** el fondo de la página es el pasto. Python dibuja solo la pista, con el mismo verde y las mismas franjas, así que no hay
recuadro: el circuito está pintado en la página, con "Generación 1" escrito adentro como el número de una cancha. Los textos y la
red del que va primero pasan a ser de la página: se leen en cualquier pantalla y cambian de idioma sin perder la carrera.

**El gesto: las 30 generaciones.** Una tira con una columna por generación y un punto por auto, a la altura de lo que recorrió. Se ve
de un vistazo cómo aprendieron, y está antes de que cargue Python. Se elige una y vuelve a correr en vivo, con sus puntos subiendo.
Para eso no hacen falta los cerebros: con los puntajes anotados y la misma semilla nacen los mismos hijos (`web/tape.py`).

**La espera:** la grabación del portfolio cae justo donde después va la pista, con el mismo pasto. Al terminar de cargar no salta nada.

```
   ╭──────╮   ╭────────╮              200 autos
  ╭╯ ╭──╮ ╰╮ ╭╯ ╭────╮ ╰╮             aprenden a manejar
  │  │  │  ╰─╯  │    │  │             Cada auto tiene de cerebro una red neuronal chiquita…
  │  ╰╮ ╰───────╯   ╭╯ ╭╯             ┌──────────────────────────────────────────┐
  │   │ Generación 20 ╰╮ ╰╮            │ El cerebro del que va primero            │
  │   │ Siguen 155 de 200 │           │  izquierda ○══○                          │
  ╰╮  ╰──────────────╯  ╭╯            │  adelante  ○──○══○ Volante izq. 42 %     │
   ╰───▒────────────────╯             │  velocidad ○──○──○ Acelerador 71 %       │
  ▮ El primero  ▯ Los demás  [Pausa]  └──────────────────────────────────────────┘
  Elegí una generación   5 vueltas ─ ·  :  ::  ▒▒  ▒▒  ▒▒ ┌▒▒┐ ▒▒  ▒▒  ▒▒
  Generación 20: 155…     1 vuelta ─ :  :: ::  ··  ··  ·· │··│ ··  ··  ··
                                     1      5      10     └20┘     25      30
```

**Lo que más puede fallar sin que lo note una tarea (Review Focus)**
1. **Elegir la 20 tiene que ser la 20 de verdad:** mismos cerebros que en el entrenamiento, y lo que sigue, la misma evolución.
2. **Arrastrar por la tira** no puede armar 20 generaciones en el camino, ni devolver la perilla a la que todavía corre.
3. **La pista y la página** se corren si cambia una medida: las franjas de afuera siguen a las de adentro, y la grabación también.
4. **`autos/` no se toca:** es la misma copia que usa rl-vs-evolution-cars.
5. **Sin la barra, sin el cuaderno, con menos movimiento o si Python no arranca,** la página está completa y dice qué pasa.

### Tarea 1: la carrera
**Archivos:** `web/{main,tape,build}.py`, `web/page/training.json`, `tests/test_p01_web.py`.
- [x] Tests que fallan: el cuaderno da los números del README; una generación armada con él corre como en el entrenamiento; la página
  puede pedir cualquiera, la pausa y los sensores, y se entera de cómo va la carrera; el pasto es el de la página.
- [x] Implementarlo. Commit.

### Tarea 2: la página
**Archivos:** `web/page/{index.html,page.css,page.js,fonts/}`, `tests/test_p01_page.py`.
- [x] Tests en un navegador de verdad, con una carrera de mentira que cada test maneja a gusto.
- [x] Implementarlo y mirarlo con la carrera corriendo, en compu y celular. Commit.

### Cierre
- [x] Tests del proyecto, `ruff`, revisión independiente y arreglos.
- [x] Mirarla con Python en el navegador, como se publica. Mostrársela a Lucas. Con su OK: pull request y mirarla online.

## rl-vs-evolution-cars
**Hoy:** la ventana de `duel.py` entera, achicada: el panel no se lee y en el celular se copia abajo. Los botones son letras (F, P, R, V),
y lo mejor que tiene, que con un auto más rápido chocan los dos en la misma curva, está escondido detrás de la F.

**La idea:** un plano. El circuito está dibujado en líneas blancas sobre el azul del proyecto, sin pasto ni recuadro. Los dos autos son lo
único de color, y cada uno tiene su renglón en grande: cuántas vueltas lleva, a cuánto viene el otro y el tiempo de cada vuelta.

**El gesto: la vuelta desenrollada.** Una tira de papel cruza la pantalla de lado a lado con una vuelta estirada, y sobre ella la línea de lo que
PPO espera cobrar en cada punto. Está desde antes de que cargue Python (la primera vuelta, anotada en `web/laps.py`) y se escribe en vivo
encima. Con el auto más rápido, la línea se cae de golpe y ahí mismo chocan. Pasar el puntero por la tira marca ese punto en la pista.

**La espera:** la grabación del portfolio, sobre el mismo azul, cae justo donde después va la pista.

```
   ╭──────╮   ╭────────╮              Evolución contra
  ╭╯ ╭──╮ ╰╮ ╭╯ ╭────╮ ╰╮             aprendizaje por premios
  │  │  │  ╰─╯  │   [Evolución]       El mismo auto y la misma red neuronal chiquita, entrenados…
  │  ╰╮ ╰───────╯   ▮▮ ╭╯             ▮ Evolución                               2,41 vueltas
  │   │ Vuelta 3   [PPO]              Los que llegaban más lejos tenían hijos.    va primero
  │   │ 0:21,4 de 0:45  │             ▮ PPO           9,60 s  8,68 s            2,40 vueltas
  ╰╮  ╰──────────────╯  ╭╯            Aprendizaje por premios: una moneda por…       a 0,12 s
   ╰───▒────────────────╯             Pista [Parque, donde aprendieron] [Costanera, nueva]
              [Pausa] [Sensores]      Auto  [El que conocen] [Uno 12,5 % más rápido]
▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
  Lo que PPO espera cobrar    70 ─ ╭─────────────╮  ╭────● 69
  Una segunda red, que no…    50 ─ │  ░░   ░░    ╰──╯  ░░
▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
```

**Lo que más puede fallar sin que lo note una tarea (Review Focus)**
1. **Los resultados no cambian:** las cuatro carreras (dos pistas, dos autos) terminan como en `duel.py --headless` y en el README.
2. **Elegir mientras algo pasa:** cargando, en pausa, con el resultado en pantalla, o la que ya corre (larga de nuevo).
3. **La línea:** al cambiar de carrera se borra la anterior; al cruzar la largada empieza otra; si PPO choca, queda ahí con su marca.
4. **No decir de más:** es una carrera, no una alarma probada. Los textos dicen lo que se ve.
5. **`autos/` no se toca, y la ventana de `duel.py` sigue igual** (los GIF del README salen de ahí).

### Tarea 1: la carrera
**Archivos:** `rl/render_duel.py`, `web/{main,laps,build}.py`, `web/page/laps.json`, `tests/test_p03_web.py`.
- [x] Tests que fallan: la página elige pista y auto y se entera de todo; las cuatro carreras terminan como en el README; lo anotado es lo que sale
  al correr; lo que se dibuja es solo la pista, sobre el azul de la página.
- [x] Implementarlo. Commit.

### Tarea 2: la página
**Archivos:** `web/page/{index.html,page.css,page.js,fonts/}`, `tests/test_p03_page.py`.
- [x] Tests en un navegador de verdad, con una carrera de mentira.
- [x] Implementarlo y mirarlo con la carrera corriendo, en compu y celular. Commit.

### Cierre
- [x] README, imagen para compartir y video del portfolio con el diseño nuevo.
- [x] Tests del proyecto, `ruff`, revisión independiente y arreglos.
- [x] Mirarla con Python en el navegador, como se publica. Mostrársela a Lucas. Con su OK: pull request y mirarla online.

## text-to-sql-qlora
**Hoy:** un informe largo. Arriba, una pregunta corregida; más abajo, la hoja con las cien de una parte, de a dos marcas por pregunta, y tres
párrafos para explicar que en las preguntas públicas mejoró de verdad y que en el café arregló 26 y rompió 16. Las letras se piden a Google.

**La idea:** la hoja de examen entera. Las 300 preguntas en una sola hoja, una marca de birome por pregunta, en tres cuadros de diez por diez:
las públicas comunes, las públicas difíciles y el café. Debajo, el cuadernillo abierto en la pregunta elegida, con sus dos respuestas.

**El gesto: la regla.** Quien corrige baja una regla renglón por renglón. Acá la regla es el curso: arriba de ella, la hoja como quedó después;
abajo, como estaba antes. Al bajarla, cada marca que cambió se vuelve a hacer y queda resaltada: en verde las que arregló, en rosa las que
rompió. En los dos cuadros públicos casi todo lo resaltado es verde; en el café se mezcla. Es lo que antes contaban los párrafos.

**La espera:** la hoja está desde el primer momento, sin corregir. Las marcas llegan con el examen, y la regla baja una vez sola.

```
El mismo examen de SQL, antes y después          Le di a un modelo abierto un curso corto para pasar preguntas a SQL…
┌──────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Nombre (Qwen3-1.7B) (Qwen3-8B)       Curso  Fine-tuning con QLoRA, 15.000 ejercicios, 64 minutos      │
│ Públicas, comunes               Públicas, difíciles             El café                              │
│ Como las que estudió            Varias tablas a la vez          Una base distinta a las que estudió  │
│ 1✓ 2✓ 3✓ 4▓✓ 5✓ …              1✓ 2▓✓ 3✓ …                    1✓ 2▓✓ 3▒✗ …                       │
╞═╤═╤═╤═╤═╤═ Arriba, después del curso. Abajo, antes. ═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╤═╡
│ 11✓ 12✗ …                       11✗ …                           11✗ …                                │
│ antes 80  después 94            antes 71  después 89            antes 52  después 62                 │
│ Resaltar  [Las arregló 63] [Las rompió 21] [Bien las dos 182] [Mal las dos 34]                       │
└──────────────────────────────────────────────────────────────────────────────────────────────────────┘
┌ Which country has the most customers? Give only its name.          El café, pregunta 53 de 100 ──────┐
│ ✗ Antes del curso                               │ ✓ Después del curso                                │
└─────────────────────────────────────────────────┴────────────────────────────────────────────────────┘
Boletín (los dos modelos, de tres formas) · Cuánto puede ser suerte (un trazo por comparación, contra el cero)
Preguntas para Lucas (cinco, sobre el celeste; se abren de a una)
```
En el celular, un cuadro por vez, con sus tres solapas.

**Lo que más puede fallar sin que lo note una tarea (Review Focus)**
1. **Las notas y las cuentas no cambian:** salen de `exam.json`, y lo que está a cada lado de la regla es lo que dio el examen.
2. **Con la regla a mitad de camino no hay nota:** esa mezcla no la sacó nadie. Se ven las dos de verdad.
3. **La regla en el celular:** arrastrarla no mueve la página, y tocar la hoja sí la deja moverse. Con teclado y lector de pantalla, igual.
4. **Con el modelo en vivo** (`serve.py`) se sigue pudiendo preguntar, y lo que viene del modelo o de quien pregunta se ve escrito, nunca se ejecuta.
5. **Sin la barra, sin el examen o con menos movimiento,** la página está completa y dice qué pasa.

### Tarea 1: la hoja y la regla
**Archivos:** `text2sql/app/static/{index.html,styles.css,app.js,fonts/}`, `tests/test_p05_screen.py`.
- [x] Tests en un navegador de verdad que fallan: las 300 marcas de cada lado de la regla son las del examen, con los dos modelos; se mueve
  arrastrando, con un toque y con el teclado; no hay desborde en 320, 390, 768 y 1440, en los dos idiomas; todo texto se lee.
- [x] Implementarlo y mirarlo. Commit.

### Tarea 2: el cuadernillo, el boletín y las preguntas
**Archivos:** los mismos.
- [x] Tests que fallan: elegir una pregunta la abre y la deja a la vista; el resaltado manda en "siguiente"; en vivo contesta, y un texto con
  etiquetas se ve escrito; cada trazo de la suerte está donde dicen los números.
- [x] Implementarlo y mirarlo, en compu y celular. Commit.

### Cierre
- [x] README, imagen para compartir y video del portfolio con el diseño nuevo.
- [x] Tests del proyecto, `ruff`, revisión independiente y arreglos.
- [x] Mostrársela a Lucas. Con su OK: pull request y mirarla online.

## invoice-inbox

**Qué está mal hoy.** La página es buena pero no es de esta casa: arriba hay cuatro franjas (roja, negra, blanca y celeste) antes de ver una
factura, el celeste no tiene nada que ver con la sala, y los motivos en bloques rojos gritan más que el papel. En el celular, el papel empieza a
media pantalla. Y nada une lo que dice la ficha ("el vencimiento") con el lugar del papel donde habría que mirar.

**La idea.** El escritorio es de la gama del lápiz con el que se corrige, pero oscuro y apagado. En el centro hay un solo objeto: la
**carpeta** rosa (el rosa de las copias en papel carbónico), con la factura abrochada encima y la ficha al lado. A la izquierda, la pila; la que
está abierta es la solapa de la carpeta.

**El gesto: el lápiz.** Al abrir una factura, el lápiz rodea en el papel lo dudoso y tira una línea desde el círculo hasta su casilla en la ficha.
Al elegir otro dato, la línea va para allá, y si el lugar no estaba a la vista, el papel se corre solo. Es lo único que se mueve.

| Pieza | Decisión |
|---|---|
| Color | Escritorio `#6b2236`, papel `#fff`, carpeta rosa `#f3dbd8`, tinta `#1d1210`, lápiz `#c0282c`, sello azul `#1d3fae`. El primero fue un rojo vivo (`#b3200f`): cansaba la vista. Adentro de la carpeta el rojo sigue queriendo decir una sola cosa: esto hay que mirarlo |
| Firmar | El botón es del azul del sello: apretarlo es apoyar el sello |
| Letra | Solo Archivo. Acá no hay nada escrito por un modelo que necesite otra letra: lo que leyó la IA son datos en casillas |
| Arriba | En la demo, el título dice de qué se trata ("La IA lee la factura. La firma una persona.") y al lado, qué probar con la que está abierta. Que es una grabación se dice ahí mismo, sin franja aparte. En la bandeja de verdad, el título es "Bandeja de facturas" y nada más |
| Computadora | Pila, papel y ficha en una pantalla. El papel ocupa el alto que hay y se lee: no se achica, se corre |
| Entre 900 y 1240 | La pila es una fila arriba; papel y ficha, uno al lado del otro |
| Celular | La fila, y la carpeta de borde a borde: el papel de cerca, siempre a la vista, y abajo la ficha. Sin línea: el dato y su lugar están pegados |

**Lo que no se toca:** qué se puede firmar y qué no, los textos de los controles, la grabación, la API y el circuito.

**Cómo se prueba**
1. **La línea va de verdad del dato a su casilla,** medida en un Chrome: con cada duda de la muestra, al correr el papel y al cambiar el tamaño.
2. **Se puede hacer todo:** corregir y firmar la 16 con el teclado, rechazar la 19, y que aparezca el sello.
3. **Nada se sale** en 320, 390, 768, 1024, 1366 y 1440, en los dos idiomas; todo texto se lee sobre su fondo; los botones entran en un dedo.
4. **La bandeja de verdad** (sin la demo) y la demo sin la barra están completas.
5. **Con menos movimiento** no se dibuja nada de a poco: ya está dibujado.

### Tarea 1: la carpeta, la pila y el lápiz
**Archivos:** `web/src/{App,Sheet,InvoicePage,InvoiceForm,List,Tie,recorded}.tsx`, `styles.css`, `words.*.ts`, `web/tests/{chrome,screen.test}.ts`.
- [x] Tests en un navegador de verdad que fallan: la línea, los tamaños, el contraste, firmar y rechazar.
- [x] Implementarlo y mirarlo, en compu y celular, en los dos idiomas, y con la API de verdad. Commit.

### Cierre
- [x] README, imagen para compartir y video del portfolio con el diseño nuevo.
- [x] Tests del proyecto, `ruff`, revisión independiente y arreglos.
- [x] Mostrársela a Lucas. Con su OK: pull request y mirarla online.
