/** Los programas que corren en la placa de video, uno por cada cosa que se dibuja. */
import { HILLS } from "../../pages/terrain.ts";

/** La cinta es un pedazo de cilindro de este radio, con los proyectos a esta altura. */
export const RADIUS = 6.2;
export const RIBBON_Y = 1.6;
/** Cuánto se achata el terreno de la portada para verlo desde la cámara. */
export const RELIEF = 0.674;

const float = (value: number): string => (/[.e]/.test(String(value)) ? String(value) : `${value}.`);

// Ruido "simplex": un azar suave, sin saltos entre un punto y el de al lado (Ashima Arts, licencia MIT).
const NOISE = `
vec3 permute(vec3 x) { return mod(((x * 34.) + 1.) * x, 289.); }
float noise(vec2 v) {
  const vec4 C = vec4(.211324865405187, .366025403784439, -.577350269189626, .024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = x0.x > x0.y ? vec2(1., 0.) : vec2(0., 1.);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.);
  vec3 p = permute(permute(i.y + vec3(0., i1.y, 1.)) + i.x + vec3(0., i1.x, 1.));
  vec3 m = max(.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.);
  m = m * m * m * m;
  vec3 x = 2. * fract(p * C.www) - 1.;
  vec3 h = abs(x) - .5;
  vec3 a0 = x - floor(x + .5);
  m *= 1.79284291400159 - .85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130. * dot(m, g);
}`;

// Las montañas de la portada: la misma fórmula y las mismas lomas que `terrain.ts`.
const COVER = `
float hill(vec2 p, float tall, vec2 at, vec2 wide) { vec2 d = (p - at) / wide; return tall * exp(-dot(d, d)); }
float cover(vec2 p) {
  vec2 b = p - vec2(.9, 3.6);
  float z = .02 + .0125 * b.x * b.x + .012 * b.y * b.y * (b.y > 0. ? 1. : .25);
  ${HILLS.map(([tall, x, y, sx, sy]) => `z += hill(p, ${float(tall)}, vec2(${float(x)}, ${float(y)}), vec2(${float(sx)}, ${float(sy)}));`).join("\n  ")}
  return z + .07 * sin(1.25 * p.x + .6 * p.y) * cos(p.y - .4 * p.x) + .035 * sin(2.3 * p.x - 1.3 * p.y);
}`;

// Detrás del texto, las líneas bajan la voz: 0 en su rectángulo, 1 lejos.
const HUSH = `
uniform vec4 uText; // izquierda, abajo, derecha y arriba, en píxeles del lienzo
uniform float uSoft;
float hush(float soft) {
  vec2 away = max(max(uText.xy - gl_FragCoord.xy, gl_FragCoord.xy - uText.zw), 0.);
  return smoothstep(0., soft, length(away));
}`;

/** El cielo: un degradé que se tiñe con el color del proyecto abierto. */
export const sky = {
  vertex: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`,
  fragment: `
varying vec2 vUv;
uniform vec3 uRoom;
uniform float uRoomAmount;
void main() {
  vec3 color = mix(vec3(.043, .29, .322), vec3(.02, .145, .18), smoothstep(.35, 1., vUv.y));
  gl_FragColor = vec4(mix(color, uRoom, uRoomAmount), 1.);
}`,
};

/** El terreno: una fila detrás de otra, cada una con su línea arriba y su relleno abajo, que tapa a las de atrás. */
export const land = {
  vertex: `${NOISE}${COVER}
attribute vec3 place; // x, z, y si es el borde de abajo de la fila (1) o la línea (0)
uniform float uIntro, uAbout, uScroll, uSink, uShift, uWide, uTall;
varying float vDepth, vHeight, vFar;
varying vec2 vPlace;
void main() {
  float x = place.x, z = place.y;
  float far = smoothstep(.6, -9., z);
  // En la galería, un relieve sin fin que pasa con la cinta. En "Sobre mí", las montañas de la portada.
  float ridge = 1. - abs(noise(vec2((x + uScroll) * .17, z * .19)));
  float endless = far * far * 1.55 * ridge * ridge + .13 * noise(vec2((x + uScroll) * .62, z * .6)) * (1. - .5 * far) - .12;
  float known = uAbout > .001 ? cover(vec2((x - uShift) / uWide, -z)) * ${RELIEF} * uTall : 0.;
  float rise = smoothstep(0., 1., clamp(uIntro * 2. - far * .9, 0., 1.)); // al entrar, crece de adelante para atrás
  float height = mix(endless, known, uAbout) * rise;
  vHeight = height / ${RELIEF};
  vDepth = place.z * 5.;
  vFar = far;
  vPlace = vec2(x, z);
  gl_Position = projectionMatrix * viewMatrix * vec4(x, height - place.z * 5. - uSink, z, 1.);
}`,
  fragment: `${HUSH}
uniform vec3 uRoom, uInk, uGlow0, uGlow1;
uniform float uRoomAmount, uAbout;
uniform sampler2D uScreen0, uScreen1;
varying float vDepth, vHeight, vFar;
varying vec2 vPlace;

// El color de la línea según su altura: aguamarina abajo, naranja en las puntas.
vec3 ramp(float z) {
  vec3 c = vec3(.588, 1., .886);
  c = mix(c, vec3(.235, .804, .745), smoothstep(-.6, .1, z));
  c = mix(c, vec3(.149, .573, .596), smoothstep(.1, .6, z));
  c = mix(c, vec3(.47, .588, .588), smoothstep(.6, 1.15, z));
  c = mix(c, vec3(.941, .557, .384), smoothstep(1.15, 1.8, z));
  c = mix(c, vec3(1., .698, .361), smoothstep(1.8, 3., z));
  return mix(c, vec3(1., .91, .69), smoothstep(3., 4.4, z));
}

// La luz que una pantalla derrama en el piso: sus propios colores, tomados de su franja de abajo.
vec3 spill(sampler2D screen, vec3 glow) {
  float u = (vPlace.x - glow.x) / glow.y;
  float away = (vPlace.y - .1) / 1.25; // multiplicado y no con pow: elevar un negativo no está definido en todas las placas
  float amount = smoothstep(.72, .36, abs(u)) * exp(-away * away) * glow.z;
  if (amount < .004) return vec3(0.);
  vec3 sum = vec3(0.);
  for (int i = 0; i < 5; i++) sum += texture2D(screen, vec2(clamp(u + .5 + float(i - 2) * .045, .03, .97), .1 + .05 * float(i))).rgb;
  return sum * .2 * amount;
}

void main() {
  float pixels = vDepth / max(length(vec2(dFdx(vDepth), dFdy(vDepth))), 1e-5);
  float thick = mix(1.7, .8, vFar);
  float line = 1. - smoothstep(thick * .5, thick * .5 + 1., pixels);
  float front = smoothstep(2.3, .5, vPlace.y); // las filas pegadas a la cámara van más tenues
  float apart = hush(uSoft);
  float quiet = mix(.3, 1., apart);
  float gallery = mix(.34, .2, vFar) * mix(.42, 1., front);
  float about = mix(.95, .5, vFar);
  vec3 fill = mix(vec3(.024, .169, .2), vec3(.055, .29, .318), vFar);
  vec3 lamp = (spill(uScreen0, uGlow0) + spill(uScreen1, uGlow1)) * mix(.25, 1., front) * quiet;
  vec3 color = mix(fill, ramp(mix(vHeight * 1.35, vHeight, uAbout)), line * quiet * mix(gallery, about, uAbout));
  color += lamp * (line * .95 + .13);
  vec3 room = mix(uRoom * mix(1., mix(.9, 1., vFar), apart), uInk, line * .2 * apart);
  gl_FragColor = vec4(mix(color, room, uRoomAmount), 1.);
}`,
};

/** Una pantalla de la cinta: se oscurece donde le pasa texto por encima. Al abrirse, sus puntos viajan de su lugar en la curva a un rectángulo plano de la página. */
export const panel = {
  vertex: `
uniform vec2 uSize, uPageSize;
uniform vec3 uGroup, uPage;
uniform float uX, uSpeed, uTime, uOpen;
varying vec2 vUv;
varying float vOpen, vLight;
void main() {
  vUv = uv;
  float x = (uX + position.x * uSize.x) * uGroup.z, y = position.y * uSize.y * uGroup.z;
  x += uSpeed * .25 * (1. - uv.y);
  float angle = x / ${float(RADIUS)};
  vec3 at = vec3(sin(angle) * ${float(RADIUS)}, ${float(RIBBON_Y)} + y, (1. - cos(angle)) * ${float(RADIUS)});
  // El vaivén: de reposo es apenas un respiro; con la velocidad, una ola.
  at.z += .15 * sin(x * .95 + uTime * .45) + uSpeed * .42 * sin(x * 1.15 + .6);
  at.y += .035 * sin(x * .8 - uTime * .5) + uSpeed * .12 * cos(x * 1.3) + uGroup.y;
  at.x += uGroup.x;
  vLight = .5 + .5 * cos(x * .95 + uTime * .45);
  vec4 seen = viewMatrix * vec4(at, 1.);
  // Se despliega de arriba hacia abajo y del centro a los costados.
  float side = uv.x - .5;
  float open = smoothstep(0., 1., clamp(uOpen * 1.5 - (1. - uv.y) * .3 - side * side * 1.1, 0., 1.));
  vOpen = open;
  seen.xyz = mix(seen.xyz, uPage + vec3(position.xy * uPageSize, 0.), open);
  seen.z += sin(open * 3.14159) * .25;
  gl_Position = projectionMatrix * seen;
}`,
  fragment: `${HUSH}
uniform sampler2D uPicture, uFilm;
uniform float uHead; // desde qué altura del lienzo empieza el encabezado
uniform vec2 uSize, uPageSize;
uniform vec3 uColor;
uniform float uShape, uLit, uFade, uHasPicture, uFilmAmount;
varying vec2 vUv;
varying float vOpen, vLight;
void main() {
  // Como object-fit: cover, con la imagen apoyada arriba a la izquierda.
  float shape = mix(uSize.x / uSize.y, uPageSize.x / uPageSize.y, vOpen);
  vec2 part = shape < uShape ? vec2(shape / uShape, 1.) : vec2(1., uShape / shape);
  vec2 at = vec2(vUv.x * part.x, 1. - (1. - vUv.y) * part.y);
  vec3 color = mix(uColor, texture2D(uPicture, at).rgb, uHasPicture);
  color = mix(color, texture2D(uFilm, at).rgb, uFilmAmount);
  vec3 light = mix(vec3(.2, .34, .38), vec3(1.), uLit) * mix(.84, 1.04, vLight);
  light *= mix(.3, 1., min(hush(uSoft * .3), smoothstep(uHead, uHead - uSoft * .3, gl_FragCoord.y)));
  color = mix(color * light, color, vOpen);
  // Las puntas redondeadas.
  float round = mix(.05, .018, vOpen);
  vec2 corner = abs(vUv - .5) * vec2(shape, 1.) - vec2(shape, 1.) * .5 + round;
  float edge = length(max(corner, 0.)) + min(max(corner.x, corner.y), 0.) - round;
  float soft = fwidth(edge);
  gl_FragColor = vec4(color, (1. - smoothstep(-soft, soft * .4, edge)) * uFade);
}`,
};

/** El descenso por gradiente: una línea de ancho parejo en pantalla, que se dibuja hasta `uDraw`. */
export const path = {
  vertex: `
attribute vec3 following;
attribute float side, progress;
uniform vec2 uScreen;
uniform float uShift, uWide, uTall;
varying float vProgress, vSide;
void main() {
  vec3 moved = vec3(uShift, 0., 0.), scale = vec3(uWide, uTall, 1.);
  vec4 a = projectionMatrix * viewMatrix * vec4(position * scale + moved, 1.);
  vec4 b = projectionMatrix * viewMatrix * vec4(following * scale + moved, 1.);
  vec2 along = normalize((b.xy / b.w - a.xy / a.w) * uScreen + 1e-6);
  a.xy += vec2(-along.y, along.x) / uScreen * side * 4.4 * a.w;
  vProgress = progress;
  vSide = side;
  gl_Position = a;
}`,
  fragment: `${HUSH}
uniform float uDraw, uAbout;
varying float vProgress, vSide;
void main() {
  if (vProgress > uDraw) discard;
  gl_FragColor = vec4(vec3(1.), (1. - smoothstep(.45, 1., abs(vSide))) * uAbout * mix(.12, 1., hush(uSoft)));
}`,
};

/** La bolita que baja por esa línea, con su halo. */
export const ball = {
  vertex: `
uniform vec3 uBall;
uniform vec2 uScreen;
uniform float uShift, uWide, uTall;
varying vec2 vUv;
void main() {
  vUv = uv - .5;
  vec4 at = projectionMatrix * viewMatrix * vec4(uBall * vec3(uWide, uTall, 1.) + vec3(uShift, 0., 0.), 1.);
  at.xy += vUv * 180. / uScreen * at.w;
  gl_Position = at;
}`,
  fragment: `${HUSH}
uniform float uAbout;
varying vec2 vUv;
void main() {
  float far = length(vUv) * 90.;
  float core = 1. - smoothstep(6., 7.5, far);
  float halo = pow(max(0., 1. - far / 45.), 2.) * .75;
  gl_FragColor = vec4(mix(vec3(.6, 1., .9), vec3(1.), core), max(core, halo) * uAbout * mix(.12, 1., hush(uSoft)));
}`,
};
