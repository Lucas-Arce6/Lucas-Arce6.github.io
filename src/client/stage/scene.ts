/** La escena: el cielo, las montañas, la cinta de proyectos y el descenso por gradiente.
 *
 * Solo dibuja. Qué se ve en cada momento lo dice el estado que le pasan en cada cuadro (`stage.ts`). */
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace,
  PerspectiveCamera, PlaneGeometry, Scene as World, ShaderMaterial, Texture, Vector2, Vector3, Vector4, VideoTexture, WebGLRenderer,
} from "three";
import { descent, height } from "../../pages/terrain.ts";
import { narrow } from "../player.ts";
import { around } from "./motion.ts";
import { ball, land, panel, path, RADIUS, RELIEF, RIBBON_Y, sky } from "./shaders.ts";

export interface State {
  pos: number; // el proyecto que está al centro, contado en la vuelta
  speed: number;
  time: number;
  intro: number; // de 0 a 1: la entrada
  about: number; // de 0 a 1: la cámara baja a las montañas
  list: number; // de 0 a 1: la cinta se corre al costado
  open: number; // de 0 a 1: la pantalla del centro pasa a su lugar en la página
  room: number; // de 0 a 1: el paisaje toma el color del proyecto
  tint: number; // de 0 a 1: el color de una sala pasa al de la siguiente
  sink: number; // cuánto baja el terreno para dejarle lugar al texto
  draw: number; // de 0 a 1: hasta dónde se dibujó el descenso
  mouseX: number;
  mouseY: number;
}

export interface Panel {
  id: string;
  color: string;
  shape: number; // ancho sobre alto de su imagen y de su video
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const FIELD = Math.tan((38 * Math.PI) / 360); // media pantalla de alto, a un metro de la cámara
const CAMERA = { height: 1.45, distance: 6.2 };
const PAGE_DEPTH = 2.4; // a qué distancia queda una pantalla ya abierta
/** Según la forma de la pantalla: apaisada o parada. El CSS de `.stage .screen` dice lo mismo en porcentajes. */
const LAYOUT = {
  wide: { share: 0.5, shape: 1.6, up: 0.13, upAbout: -0.2, shift: -1.5, stretch: 0.7, tall: 1, sink: 0.35 },
  narrow: { share: 0.84, shape: 1.25, up: 0.24, upAbout: -0.36, shift: -1.25, stretch: 0.26, tall: 0.8, sink: 0.2 },
};
const MAX_WIDTH = 3.5;
const GAP = 0.085;
const FADE_MS = 300;
const HUSH_EDGE = 110; // píxeles que tarda el paisaje en volver a su brillo, alrededor del texto

// Los programas ya trabajan con el color como se ve: no hay que convertirlo.
const seen = (hex: string): Color => new Color(hex).convertLinearToSRGB();

const attribute = (values: number[], size: number) => new BufferAttribute(new Float32Array(values), size);

/** Una tira de triángulos entre dos filas de puntos: los pares arriba y los impares abajo. */
const strip = (from: number): number[] => [from, from + 1, from + 2, from + 1, from + 3, from + 2];

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = "srgb-linear";
  const world = new World();
  const camera = new PerspectiveCamera(38, 1, 0.1, 60);
  const none = new Texture();

  const all = {
    uTime: { value: 0 }, uIntro: { value: 0 }, uAbout: { value: 0 }, uScroll: { value: 0 }, uSink: { value: 0 },
    uRoom: { value: new Color() }, uInk: { value: new Color() }, uRoomAmount: { value: 0 },
    uText: { value: new Vector4() }, uSoft: { value: 1 }, uHead: { value: 0 }, uDraw: { value: 0 }, uSpeed: { value: 0 }, uGroup: { value: new Vector3(0, 0, 1) },
    uScreen0: { value: none as Texture }, uScreen1: { value: none as Texture },
    uGlow0: { value: new Vector3() }, uGlow1: { value: new Vector3() },
    uScreen: { value: new Vector2() }, uShift: { value: 0 }, uWide: { value: 1 }, uTall: { value: 1 },
    uBall: { value: new Vector3() },
  };

  const add = (geometry: BufferGeometry, material: ShaderMaterial, order: number) => {
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false; // los programas mueven los puntos: Three.js no puede saber cuáles se ven
    mesh.renderOrder = order;
    world.add(mesh);
    return mesh;
  };

  add(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: all, vertexShader: sky.vertex, fragmentShader: sky.fragment, depthTest: false, depthWrite: false,
  }), -1);

  const landMaterial = new ShaderMaterial({
    uniforms: all, vertexShader: land.vertex, fragmentShader: land.fragment, side: DoubleSide,
  });
  let ground: Mesh | null = null;
  function plough(rows: number, columns: number, reach: number): void {
    if (ground) {
      world.remove(ground);
      ground.geometry.dispose();
    }
    const [places, corners]: [number[], number[]] = [[], []];
    for (let row = rows - 1; row >= 0; row--) {
      const z = 3.1 - 13.6 * (1 - row / (rows - 1)) ** 1.2; // más filas cerca de la cámara
      for (let column = 0; column < columns; column++) {
        if (column < columns - 1) corners.push(...strip(places.length / 3));
        const x = -reach + (2 * reach * column) / (columns - 1);
        places.push(x, z, 0, x, z, 1);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("place", attribute(places, 3));
    geometry.setAttribute("position", geometry.getAttribute("place"));
    geometry.setIndex(corners);
    ground = add(geometry, landMaterial, 0);
  }

  // El mismo descenso que dibuja la versión plana.
  const steps = descent().map(([x, y]) => new Vector3(x, height(x, y) * RELIEF + 0.03, -y));
  {
    const [position, following, side, progress, corners]: number[][] = [[], [], [], [], []];
    steps.forEach((at, i) => {
      const [before, after] = [steps[Math.max(0, i - 1)]!, steps[Math.min(steps.length - 1, i + 1)]!];
      for (const one of [-1, 1]) {
        position!.push(...at);
        following!.push(...at.clone().add(after).sub(before));
        side!.push(one);
        progress!.push(i / (steps.length - 1));
      }
      if (i < steps.length - 1) corners!.push(...strip(i * 2));
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", attribute(position!, 3));
    geometry.setAttribute("following", attribute(following!, 3));
    geometry.setAttribute("side", attribute(side!, 1));
    geometry.setAttribute("progress", attribute(progress!, 1));
    geometry.setIndex(corners!);
    const see = { uniforms: all, transparent: true, depthTest: false, side: DoubleSide };
    add(geometry, new ShaderMaterial({ ...see, vertexShader: path.vertex, fragmentShader: path.fragment }), 5);
    add(new PlaneGeometry(1, 1), new ShaderMaterial({ ...see, vertexShader: ball.vertex, fragmentShader: ball.fragment }), 6);
  }

  // La cinta.
  const sheet = new PlaneGeometry(1, 1, 48, 16);
  const size = new Vector2(1, 1);
  const ribbon = new Map<string, ReturnType<typeof hang>>();
  let order: string[] = [];

  function hang({ color, shape }: Panel) {
    const own = {
      uPicture: { value: none as Texture }, uFilm: { value: none as Texture }, uFilmAmount: { value: 0 }, uHasPicture: { value: 0 },
      uShape: { value: shape }, uSize: { value: size }, uX: { value: 0 }, uOpen: { value: 0 }, uLit: { value: 1 }, uFade: { value: 1 },
      uColor: { value: seen(color) }, uPage: { value: new Vector3() }, uPageSize: { value: new Vector2(1, 1) },
    };
    const material = new ShaderMaterial({
      uniforms: { ...all, ...own }, vertexShader: panel.vertex, fragmentShader: panel.fragment, transparent: true, side: DoubleSide,
    });
    return { own, material, mesh: add(sheet, material, 3) };
  }

  function arrange(panels: Panel[]): void {
    order = panels.map(({ id }) => id);
    for (const one of panels) if (!ribbon.has(one.id)) ribbon.set(one.id, hang(one));
  }

  function picture(id: string, image: HTMLImageElement): void {
    const texture = new Texture(image);
    texture.colorSpace = NoColorSpace;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    const { uPicture } = ribbon.get(id)!.own;
    if (uPicture.value !== none) uPicture.value.dispose(); // la del otro idioma
    uPicture.value = texture;
  }

  let film: { id: string | null; texture: VideoTexture; video: HTMLVideoElement } | null = null;
  /** El video que se ve, y en qué pantalla. */
  function project(id: string | null, video: HTMLVideoElement): void {
    if (!film) {
      const texture = new VideoTexture(video);
      texture.colorSpace = NoColorSpace;
      texture.minFilter = texture.magFilter = LinearFilter;
      texture.generateMipmaps = false;
      film = { id, texture, video };
    }
    film.id = id;
  }

  let [width, tall, layout, view, wide, space] = [1, 1, LAYOUT.wide, 1, 1, 1];
  function resize(sharpness: number): void {
    [width, tall] = [canvas.clientWidth, canvas.clientHeight];
    layout = narrow.matches ? LAYOUT.narrow : LAYOUT.wide;
    renderer.setPixelRatio(sharpness);
    renderer.setSize(width, tall, false);
    camera.aspect = width / tall;
    view = 2 * CAMERA.distance * FIELD * camera.aspect; // lo que entra a lo ancho, a la distancia de la cinta
    wide = Math.min(MAX_WIDTH, view * layout.share);
    space = wide * (1 + GAP);
    size.set(wide, wide / layout.shape);
    all.uScreen.value.set(width, tall);
    all.uWide.value = layout.stretch;
    all.uTall.value = layout.tall;
    const small = layout === LAYOUT.narrow;
    plough(small ? 46 : 66, small ? 140 : 240, 17.5 * FIELD * Math.max(camera.aspect, 0.4) * 1.12 + 0.5);
  }

  const goal = new Vector4();
  const tint = { from: [new Color(), new Color()], to: [new Color(), new Color()] };
  let up = 0;
  let last = performance.now();
  function draw(state: State, page: Box | null): void {
    const { about, open } = state;
    const isWide = layout === LAYOUT.wide;
    const list = isWide ? state.list : 0;
    const now = performance.now();
    const fade = Math.min(1, (now - last) / FADE_MS);
    last = now;

    const sway = 0.16 * Math.min(1, camera.aspect / 1.5); // en una ventana angosta, el mismo vaivén sacaría la pantalla de cuadro
    camera.position.set(state.mouseX * sway * (1 - open), CAMERA.height + state.mouseY * 0.05, CAMERA.distance - about);
    up = layout.up * (1 - about) + layout.upAbout * about;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = -up; // corre la imagen sin inclinar la cámara
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    all.uTime.value = state.time;
    all.uIntro.value = state.intro;
    all.uAbout.value = about;
    all.uScroll.value = state.pos * space;
    all.uRoomAmount.value = state.room;
    all.uRoom.value.lerpColors(tint.from[0]!, tint.to[0]!, state.tint);
    all.uInk.value.lerpColors(tint.from[1]!, tint.to[1]!, state.tint);
    all.uSink.value = state.sink * layout.sink;
    all.uDraw.value = state.draw;
    all.uShift.value = layout.shift * about;
    all.uSpeed.value = state.speed;
    all.uBall.value.copy(steps[Math.round(state.draw * (steps.length - 1))]!);
    // En "Sobre mí" la cinta sale por arriba. En la lista va al costado, más chica; en un teléfono, no entra.
    const group = all.uGroup.value.set(list * view * 0.262, about * 4.4 + (isWide ? 0 : state.list * 4.4), 1 - list * 0.25);

    const spread = 1 + 0.7 * (1 - state.intro); // en la entrada, las de los costados llegan desde afuera
    const near: { far: number; of: string }[] = [];
    for (const [id, { own, material, mesh }] of ribbon) {
      const at = order.indexOf(id);
      const from = at < 0 ? Infinity : around(at - state.pos, order.length);
      const far = Math.abs(from);
      const center = far < 0.5;
      if (at >= 0) near.push({ far, of: id });
      own.uX.value = from * space * spread + (center ? 0 : Math.sign(from) * open * 3.2); // las otras le hacen lugar a la que se abre
      own.uLit.value = 1 - 0.62 * Math.min(1, far);
      own.uFade.value = (center && page ? 1 : 1 - open) * (1 - list * Math.min(1, far * 1.6));
      own.uHasPicture.value = own.uPicture.value === none ? 0 : Math.min(1, own.uHasPicture.value + fade);
      const playing = film?.id === id && film.video.readyState >= 2;
      if (playing) own.uFilm.value = film!.texture;
      own.uFilmAmount.value = Math.max(0, Math.min(1, own.uFilmAmount.value + (playing ? fade : -fade)));
      own.uOpen.value = center && page ? open : 0;
      mesh.renderOrder = center && open ? 10 : 3 - far;
      material.depthTest = !(center && open);
      mesh.visible = far < 2.4 && own.uFade.value > 0.01 && about < 0.98;
      if (center && open && page) {
        const half = PAGE_DEPTH * FIELD;
        own.uPageSize.value.set((page.width / width) * 2 * half * camera.aspect, (page.height / tall) * 2 * half);
        own.uPage.value.set(
          (((page.left + page.width / 2) / width) * 2 - 1) * half * camera.aspect,
          (1 - ((page.top + page.height / 2) / tall) * 2 - up) * half,
          -PAGE_DEPTH,
        );
      }
    }

    // Las dos pantallas más cercanas iluminan el piso.
    near.sort((a, b) => a.far - b.far);
    for (const [screen, glow, one] of [[all.uScreen0, all.uGlow0, near[0]], [all.uScreen1, all.uGlow1, near[1]]] as const) {
      const own = one && ribbon.get(one.of)!.own;
      screen.value = !own ? none : own.uFilmAmount.value > 0.5 ? own.uFilm.value : own.uPicture.value;
      const x = own ? Math.sin((own.uX.value * group.z) / RADIUS) * RADIUS + group.x : 0;
      const amount = own ? Math.max(0, 1 - one.far * 0.75) * 0.9 * own.uHasPicture.value : 0;
      glow.value.set(x, wide * group.z, amount * (1 - about) * (1 - open) * state.intro * (isWide ? 1 : 1 - state.list));
    }
    renderer.render(world, camera);
  }

  /** De un punto de la cinta a la pantalla. */
  function onScreen(x: number, y: number): [number, number] {
    const [group, angle] = [all.uGroup.value, x / RADIUS];
    const depth = camera.position.z - (1 - Math.cos(angle)) * RADIUS;
    const across = (Math.sin(angle) * RADIUS + group.x - camera.position.x) / (depth * FIELD * camera.aspect);
    const above = (RIBBON_Y + y + group.y - camera.position.y) / (depth * FIELD) + up;
    return [((across + 1) * width) / 2, ((1 - above) * tall) / 2];
  }

  /** El rectángulo que ocupa una pantalla de la cinta. */
  function box(id: string, pos: number): Box {
    const x = around(order.indexOf(id) - pos, order.length) * space;
    const [a, b] = [onScreen(x - size.x / 2, size.y / 2), onScreen(x + size.x / 2, size.y / 2)];
    const [c, d] = [onScreen(x - size.x / 2, -size.y / 2), onScreen(x + size.x / 2, -size.y / 2)];
    const [left, top] = [Math.min(a[0], c[0]), Math.min(a[1], b[1])];
    return { left, top, width: Math.max(b[0], d[0]) - left, height: Math.max(c[1], d[1]) - top };
  }

  /** Qué proyecto hay en un punto de la pantalla. */
  function hit(x: number, y: number, pos: number): string | null {
    const found = order.filter((id) => {
      const { left, top, width, height } = box(id, pos);
      return Math.abs(around(order.indexOf(id) - pos, order.length)) < 1.6 && x > left && x < left + width && y > top && y < top + height;
    });
    const far = (id: string) => Math.abs(around(order.indexOf(id) - pos, order.length));
    return found.sort((a, b) => far(a) - far(b))[0] ?? null;
  }

  function dispose(): void {
    for (const { own, material } of ribbon.values()) {
      own.uPicture.value.dispose();
      material.dispose();
    }
    film?.texture.dispose();
    renderer.dispose();
  }

  return {
    arrange, picture, project, resize, draw, hit, box, dispose,
    /** El color de la próxima sala y el de sus líneas. Va del anterior al nuevo a medida que `tint` pasa de 0 a 1. */
    paint(room: string, ink: string) {
      tint.from = [all.uRoom.value.clone(), all.uInk.value.clone()];
      tint.to = [seen(room), seen(ink)];
    },
    /** Dónde hay texto: ahí el dibujo se atenúa. Con `amount` menor que 1 se acerca de a poco, y avisa si ya llegó. */
    hush({ left, top, width, height }: Box, header: number, amount: number): boolean {
      const ratio = renderer.getPixelRatio();
      goal.set(left, tall - top - height, left + width, tall - top).multiplyScalar(ratio);
      const arrived = all.uText.value.clone().sub(goal).length() < 1;
      all.uText.value.lerp(goal, arrived ? 1 : amount);
      all.uSoft.value = HUSH_EDGE * ratio;
      all.uHead.value = (tall - header) * ratio;
      return arrived;
    },
    isWide: () => layout === LAYOUT.wide,
    /** Cuántos píxeles hay de un proyecto al siguiente. */
    step: () => (space / view) * width,
  };
}

export type Scene = ReturnType<typeof createScene>;
