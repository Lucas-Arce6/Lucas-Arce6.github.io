# Diseño del portfolio web

**Aprobado por Lucas el 29/12/2026.** Plan de cada etapa: `docs/plan-etapa-N.md`, que se escribe al empezarla.

El portfolio es una galería curva con los proyectos de Lucas, flotando sobre las montañas de su portada de LinkedIn. Vive en lucas-arce6.github.io, sin costo, y las seis demos pasan a compartir su aspecto. Antes de escribir el sitio hubo un prototipo, que Lucas recorrió y aprobó.

## Para qué es

Que quien abra la dirección entienda en segundos qué hace Lucas y termine probando una demo.

**Tiene que lograr**

- Mostrar los seis proyectos andando, cada uno con su resultado medido.
- Que se recuerde: el movimiento es parte de lo que se muestra.
- Ordenar lo suelto: cada demo vivía por su lado, y no había una página que las juntara.
- Funcionar igual en celular, en inglés (por defecto) y en castellano.

**Queda afuera**

- Blog, formulario de contacto, estadísticas de visitas y dominio pago.
- Teléfono y mail personal a la vista.
- Los proyectos que todavía no son públicos.

**Sería un fracaso si** la animación tapa los proyectos, si tarda en cargar o si parece una copia del sitio de Landberg.

## La inspiración, y lo que es propio

La referencia es el sitio de [Jesper Landberg](https://jesperlandberg.com/). De ahí vienen las ideas de la tabla, y ninguna pieza: el código, los dibujos y los textos son de este proyecto.

| Idea | En su sitio | En este |
| --- | --- | --- |
| Trabajos en una cinta curva | Paneles que ondulan sobre una grilla plana, en negro | Paneles que ondulan sobre montañas de líneas, en verde petróleo |
| Luz | Piso oscuro con una grilla tenue | Cada pantalla ilumina las líneas que tiene debajo, con los colores de su video |
| Abrir un proyecto | Se abre una ficha blanca | El paisaje entero toma el color del proyecto |
| Índice rápido | Los nombres juntos en el centro | Lista con el resultado de cada proyecto y el video al costado |
| Perfil | Una lente deforma la pantalla | La cámara baja a las montañas y aparece el descenso por gradiente |
| Celular | Fichas apiladas | La misma cinta, de a un proyecto por vez |

## Las pantallas

| Pantalla | Qué muestra | Cómo se mueve |
| --- | --- | --- |
| Galería (inicio) | La cinta de proyectos. Abajo, el nombre y el resultado del que está al centro | Rueda, arrastre, flechas o dedo. La cinta ondula según la velocidad y siempre termina centrada en un proyecto |
| Lista | Los seis con su resultado y su tema, para quien tiene un minuto | Al pasar por un nombre, su video aparece al costado |
| Sobre mí | Quién es, qué busca, herramientas, estudios, LinkedIn, GitHub y CV | La cámara baja a las montañas y una línea blanca recorre el descenso por gradiente |
| CV | Lo mismo que ya está cargado, en una hoja clara que se descarga en PDF | Quieta: es para leer y para imprimir |
| Proyecto | Video, qué hace, cómo está hecho, qué descubrió, cuatro datos y con qué se hizo | El panel se estira hasta su lugar y el paisaje toma el color del proyecto. Al final se encadena el siguiente |

Cada proyecto va a tener su propia dirección, como lucas-arce6.github.io/work/quixote-gpt, con su imagen al compartirla.

Hay una sola entrada animada, al abrir el sitio. El resto se mueve cuando la persona hace algo.

## Cómo se actualiza

Un proyecto o una experiencia nueva se suma cargando un archivo, sin tocar el código del sitio.

| Qué se suma | Qué se carga | Dónde aparece solo |
| --- | --- | --- |
| Un proyecto | Una carpeta con sus textos en inglés y castellano, su color, su imagen y su video | Galería, lista, su propia página, el CV y el “siguiente proyecto” |
| Un trabajo, un curso o un estudio | Una entrada con fechas, lugar y qué se hizo | “Sobre mí” y el CV, ordenado del más nuevo al más viejo |
| Una herramienta nueva | Nada: sale de los proyectos que la usan | “Sobre mí” y el CV |

- **Un control antes de publicar:** si falta un idioma, el video pesa demasiado, el texto no se lee sobre el color o aparece un dato personal, el sitio no se actualiza y dice qué falta.
- **Borradores:** un proyecto en marcha se puede dejar cargado sin que se vea en público.
- **Cuando sean muchos:** hasta ocho van en la galería. De ahí en más la galería muestra los marcados como destacados, y la lista los muestra todos.

## Estética

La base: verde petróleo, líneas de aguamarina a naranja y letra Archivo. Cada proyecto suma un color propio.

| Proyecto | Color | Texto encima |
| --- | --- | --- |
| Base del sitio | Petróleo #052a33 y #0b4a52 | #f3fbf7 |
| quixote-gpt | Bordó #7b2820 | Claro |
| invoice-inbox | Rojo #b3200f | Claro |
| rl-vs-evolution-cars | Azul #14539c | Claro |
| neuroevolution-cars | Verde #2f4c27 | Claro |
| digit-lens | Naranja #d9772a | Oscuro |
| text-to-sql-qlora | Celeste #8fb4dc | Oscuro |

- **Letra:** solo Archivo. Ancha y firme en los títulos, normal en el texto.
- **Textos:** frases cortas, con números medidos. Salen del README de cada repo.
- **Un solo gesto fuerte:** la cinta con su luz sobre las montañas. Todo lo demás queda quieto y ordenado.

## Las seis demos

Las demos pasan a verse como partes de un mismo sitio, sin perder su carácter. Es el trabajo de las etapas 5 y 6.

**Igual en las seis**

- Una barra arriba con el nombre (vuelve al portfolio), el proyecto, “Sobre este proyecto”, el código y el idioma.
- El color del proyecto de fondo y la demo en un panel al centro.
- Archivo en títulos, textos y botones.
- Mientras algo carga, una grabación y cuánto falta, en lugar de una pantalla vacía.
- El idioma elegido se mantiene al pasar del portfolio a una demo.

**Lo propio de cada una**

| Demo | Qué se conserva | Qué se corrige |
| --- | --- | --- |
| quixote-gpt | Hoja rayada y letra de novela en lo que escribe el modelo | Marco, botones y espera del servidor |
| digit-lens | Papel cuadriculado y trazo azul | Hoy abre con los cuadros vacíos: va a abrir con un número ya dibujado |
| neuroevolution-cars | La pista y el panel de la red | Hoy muestra un rectángulo verde unos 15 segundos: va a mostrar la grabación |
| rl-vs-evolution-cars | La carrera y sus dos colores | También carga Python en el navegador: lleva la misma pantalla de espera |
| text-to-sql-qlora | La hoja de examen corregida | Hoy no enlaza con las otras |
| invoice-inbox | El papel al centro y los círculos rojos | Hoy no enlaza con las otras |

Los modelos, los servidores y los resultados no se tocan: solo cambia lo que se ve.

## Con qué se construye

| Opción | A favor | En contra |
| --- | --- | --- |
| **Three.js con Vite y TypeScript (elegida)** | Da la curva, la luz y la transición del prototipo. invoice-inbox ya usa TypeScript | Suma unos 150 KB y necesita una versión simple para equipos sin 3D |
| Solo CSS 3D | Más liviana | Los paneles quedan planos y no hay luz sobre las montañas |
| Next.js o Astro | Ordenan bien sitios con muchas páginas | Agregan una capa que cuatro pantallas no necesitan |

- **Dónde vive:** GitHub Pages, gratis, desde un repo público nuevo llamado Lucas-Arce6.github.io.
- **La barra de las demos** se guarda una sola vez en ese repo y las seis la cargan de ahí. Si falla, la demo anda igual sin barra.
- **Peso:** hasta 400 KB para ver la portada. Cada video baja recién cuando su proyecto está cerca del centro.
- **Sin 3D o con movimiento reducido:** la misma galería, plana o quieta.
- **Accesible:** se usa entera con teclado, los textos son HTML real y el contraste cumple el nivel AA.
- **Pruebas en cada cambio:** un recorrido automático en compu, tablet y celular, en los dos idiomas, más un control de peso y de enlaces rotos.
- **Un proyecto nuevo** no pide programar: está en “Cómo se actualiza”.

## Etapas

Cada etapa termina con algo que Lucas puede abrir y aprobar.

1. **Contenido y páginas.** Los seis proyectos y la experiencia cargados como archivos, con su control, en dos idiomas. La lista, “Sobre mí” y una dirección por proyecto. Ya sirve sin animación.
2. **Galería.** La cinta, las montañas con luz y la apertura de cada proyecto.
3. **Grabaciones nuevas.** Un clip por proyecto, filmado de la demo andando, en inglés y en castellano.
4. **Salida del portfolio.** Revisión de seguridad, CV en versión web y repo público.
5. **Marco de las demos.** La barra y las pantallas de espera, con un pull request por repo.
6. **Rediseño de cada demo.** De a dos: dígitos y Quijote, los dos de autos, SQL y facturas.
7. **Cierre.** El link nuevo en GitHub, LinkedIn, el CV y los README.

## Decisiones

- **Abre con quixote-gpt.** Es el que mejor se entiende de un vistazo. Al lado quedan facturas y SQL, y los dos de autos quedan del otro lado de la vuelta.
- **Contacto por LinkedIn y GitHub,** sin mail ni teléfono a la vista, tampoco en el CV.
- **TallyParcel** va como experiencia en “Sobre mí”, no en la galería: los proyectos de la galería tienen el código a la vista.
- **Claude Code se nombra** en “Sobre mí”: es parte de cómo se trabajó.
- **El portfolio sale antes que el rediseño de las demos:** sirve desde el primer día, y cada demo mejora por su lado.
