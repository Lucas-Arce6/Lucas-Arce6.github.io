/** El HTML de cada página, a partir del contenido. No sabe de Vite: los archivos se los pasa quien la arma. */
import { FOAM, inkOn, NIGHT } from "../content/color.ts";
import { count, gallery, next, ordered, period, timeline, tools, visible } from "../content/derive.ts";
import { type Content, type Entry, type Lang, LANGS, type Project } from "../content/types.ts";
import { type Html, html, raw } from "./html.ts";
import { words } from "./words.ts";

export interface Route {
  path: string;
  lang: Lang;
  view: "home" | "list" | "about" | "cv" | "work";
  id?: string;
}

/** Dónde quedó cada archivo, visto desde la página que se está armando. */
export interface Assets {
  js: string;
  css: string;
  font: string;
  land: string;
  descent: string;
  portrait: string;
  head: string; // lo que Vite suma en desarrollo
  file: (project: Project, name: "poster" | "clip", lang: Lang) => string;
  link: (path: string) => string;
}

const prefix = (lang: Lang) => (lang === "en" ? "" : `/${lang}`);
const other = (lang: Lang): Lang => (lang === "en" ? "es" : "en");

export function routes(content: Content): Route[] {
  return LANGS.flatMap((lang): Route[] => [
    { path: `${prefix(lang)}/`, lang, view: "home" },
    { path: `${prefix(lang)}/list/`, lang, view: "list" },
    { path: `${prefix(lang)}/about/`, lang, view: "about" },
    { path: `${prefix(lang)}/cv/`, lang, view: "cv" },
    ...ordered(content).map((one): Route => ({ path: `${prefix(lang)}/work/${one.id}/`, lang, view: "work", id: one.id })),
  ]);
}

interface Page {
  title: string;
  description: string;
  main: Html;
  share: string;
  room?: string; // el color de la página, si no es el paisaje: la sala de un proyecto o la hoja del CV
}

const paint = (project: Project) => raw(`--room:${project.color};--ink:${inkOn(project.color)}`);
/** Lo que la galería necesita saber de cada proyecto para dibujarlo. */
const mark = (project: Project, lang: Lang) =>
  raw(`data-id="${project.id}" data-color="${project.color}" style="--shape:${(project.poster[lang]?.width ?? 16) / (project.poster[lang]?.height ?? 10)}"`);
const workPath = (project: Project, lang: Lang) => `${prefix(lang)}/work/${project.id}/`;

/** La imagen de un proyecto. Si hay JavaScript, le pone el video encima cuando toca. */
const screen = (project: Project, lang: Lang, assets: Assets, soon: boolean) => html`<span class="screen" data-clip="${assets.file(project, "clip", lang)}"
  ><img src="${assets.file(project, "poster", lang)}" alt="" width="${project.poster[lang]?.width}" height="${project.poster[lang]?.height}" ${raw(soon ? 'fetchpriority="high"' : 'loading="lazy"')}></span>`;

const icon = (path: string) => raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`);
/** El botón que frena los videos y la cinta. */
const pause = (say: (typeof words)[Lang]) =>
  html`<button class="round" data-pause="${say.pause}" data-play="${say.play}" aria-label="${say.pause}">${icon("M9 6v12M15 6v12")}${icon("M8 5.5v13l10.5-6.5z")}</button>`;

function home(content: Content, lang: Lang, assets: Assets): Page {
  const say = words[lang];
  const shown = gallery(content);
  const total = ordered(content).length;
  return {
    title: `${content.site.name}, ${content.site[lang].role}`,
    description: say.homeDescription(count(total, lang), total === 1),
    share: "home",
    main: html`<main id="main" class="home">
<img class="land" src="${assets.land}" alt="" loading="lazy">
<ol class="reel" aria-label="${say.reel}">
${shown.map((one, at) => html`<li ${mark(one, lang)}><a href="${assets.link(workPath(one, lang))}" data-go>${screen(one, lang, assets, at === 0)}
<h2>${one[lang].title}</h2><p>${one[lang].result}</p> <span class="button" aria-hidden="true">${say.open}</span></a></li>
`)}</ol>
<div class="controls" hidden>
<button class="round" data-step="-1" aria-label="${say.previous}">${icon("M14.5 5.5 8 12l6.5 6.5")}</button>
<button class="round" data-step="1" aria-label="${say.next}">${icon("M9.5 5.5 16 12l-6.5 6.5")}</button>
${pause(say)}
<span class="ticks" aria-hidden="true">${shown.map((one) => html`<i data-tick="${one.id}"></i>`)}</span>
</div>
</main>`,
  };
}

function list(content: Content, lang: Lang, assets: Assets): Page {
  const say = words[lang];
  const all = ordered(content);
  const title = say.listTitle(count(all.length, lang), all.length === 1);
  return {
    title: `${title} | ${content.site.name}`,
    description: say.listDescription,
    share: "home",
    main: html`<main id="main" class="list">
<img class="land" src="${assets.land}" alt="" loading="lazy">
<h1>${title}</h1>
<ol class="rows">
${all.map((one) => html`<li ${mark(one, lang)}><a href="${assets.link(workPath(one, lang))}" data-go><b>${one[lang].title}</b> <span>${one[lang].result}</span> <i>${one[lang].topic}</i></a>${screen(one, lang, assets, false)}</li>
`)}</ol>
<div class="controls" hidden>${pause(say)}</div>
</main>`,
  };
}

/** Un trabajo o un estudio, con sus fechas. En este orden lo leen un lector de pantalla y un programa que filtra CV. */
const entry = (one: Entry, lang: Lang) => html`<li><h3>${one[lang].role}</h3>
<p class="place">${one.link ? html`<a href="${one.link}">${one.place}</a>` : one.place}</p>
<p class="when">${period(one, lang)}</p>
<ul>${one[lang].points.map((point) => html`<li>${point}</li>`)}</ul></li>
`;
const section = (title: string, body: Html, any = true) => any && html`<section><h2>${title}</h2>${body}</section>
`;
const entries = (some: Entry[], lang: Lang) => html`<ol class="entries">${some.map((one) => entry(one, lang))}</ol>`;
const languages = (content: Content, lang: Lang) => html`<ul class="plain">${content.site[lang].languages.map((one) => html`<li>${one}</li>`)}</ul>`;

function about(content: Content, lang: Lang, assets: Assets): Page {
  const say = words[lang];
  const { site } = content;
  const [work, study] = [timeline(content, "work"), timeline(content, "study")];
  const names = (some: { name: string }[]) => some.map((one) => one.name).join(", ");
  const many = tools(content).filter((one) => one.projects.length > 1);
  const few = tools(content).filter((one) => one.projects.length < 2);
  return {
    title: say.aboutTitle(site.name),
    description: site[lang].about[0]!,
    share: "home",
    main: html`<main id="main" class="about">
<div class="hero"><img class="land" src="${assets.descent}" alt="" loading="lazy">
${content.portrait && html`<div class="portrait"><img src="${assets.portrait}" alt="${site.name}" width="${content.portrait.width}" height="${content.portrait.height}"></div>
`}<div class="intro"><h1>${site[lang].headline}</h1>
${site[lang].about.map((text) => html`<p>${text}</p>
`)}<p class="actions"><a class="button" href="${site.linkedin}">LinkedIn</a> <a class="button line" href="${site.github}">GitHub</a> <a class="button line" href="${assets.link(`${prefix(lang)}/cv/`)}">${say.cv}</a></p></div>
<p class="note">${say.descent}</p></div>
<div class="facts">
${section(say.experience, entries(work, lang), work.length > 0)}${section(say.studies, entries(study, lang), study.length > 0)}${section(
      say.tools,
      html`<dl>${many.length > 0 && html`<div><dt>${say.toolsMany}</dt><dd>${names(many)}</dd></div>`}${few.length > 0 && html`<div><dt>${say.toolsOne}</dt><dd>${names(few)}</dd></div>`}</dl>`,
    )}${section(say.languages, languages(content, lang))}</div>
</main>`,
  };
}

/** El PDF del CV, al lado de su página: sin tildes ni espacios, que en un mail o un formulario se rompen. */
export const cvFile = (name: string): string =>
  `${name.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^A-Za-z0-9]+/g, "-")}-CV.pdf`;

/** El CV: lo mismo que ya está cargado, en una hoja clara que se puede imprimir. Las direcciones van escritas. */
function cv(content: Content, lang: Lang, assets: Assets): Page {
  const say = words[lang];
  const { site } = content;
  const [work, study] = [timeline(content, "work"), timeline(content, "study")];
  const written = (url: string) => html`<li><a href="${url}">${url.replace(/^https:\/\/(www\.)?/, "")}</a></li>`;
  const project = (one: Project) => html`<li><h3><a href="${assets.link(workPath(one, lang))}">${one.id}</a> <span>${one[lang].topic}</span></h3>
<p>${one[lang].result}</p><p class="stack">${one.stack.join(", ")}</p></li>
`;
  return {
    title: `${say.cv} | ${site.name}, ${site[lang].role}`,
    description: say.cvDescription(site.name),
    share: "home",
    room: FOAM,
    main: html`<main id="main" class="cv">
<div class="head"><div><h1>${site.name}</h1><p>${site[lang].role}</p></div>
<a class="button" href="./${cvFile(site.name)}" download>${say.download}</a></div>
<ul class="contact"><li>${site.place}</li>${[site.url, site.linkedin, site.github].map(written)}</ul>
${section(say.profile, html`<div>${site[lang].about.map((text) => html`<p>${text}</p>`)}</div>`)}${section(say.experience, entries(work, lang), work.length > 0)}${section(
      say.reel,
      html`<ol class="projects">${ordered(content).map(project)}</ol>`,
    )}${section(say.tools, html`<p>${tools(content).map((one) => one.name).join(", ")}</p>`)}${section(say.studies, entries(study, lang), study.length > 0)}${section(say.languages, languages(content, lang))}</main>`,
  };
}

function work(content: Content, lang: Lang, assets: Assets, id: string): Page {
  const say = words[lang];
  const project = ordered(content).find((one) => one.id === id)!;
  const following = next(content, id);
  const text = project[lang];
  const poster = project.poster[lang];
  return {
    title: `${text.title} | ${content.site.name}`,
    description: `${text.result} ${text.what}`,
    share: project.id,
    room: project.color,
    main: html`<main id="main" class="work" data-id="${project.id}">
<div class="head"><h1>${text.title}</h1>
<div><p>${text.result}</p>
<p class="actions"><a class="button" href="${project.demo}?lang=${lang}">${say.demo}</a> <a class="button line" href="${project.code}">${say.code}</a></p></div></div>
<video controls muted loop playsinline preload="none" poster="${assets.file(project, "poster", lang)}" src="${assets.file(project, "clip", lang)}" width="${poster?.width}" height="${poster?.height}" aria-label="${say.recording(text.title)}"></video>
<div class="story"><div>
<h2>${say.what}</h2><p>${text.what}</p>
<h2>${say.how}</h2><p>${text.how}</p>
<h2>${say.found}</h2><p>${text.found}</p></div>
<aside><dl>${text.facts.map(([what, value]) => html`<div><dt>${what}</dt><dd>${value}</dd></div>`)}</dl>
<h2>${say.stack}</h2><p>${project.stack.join(", ")}</p></aside></div>
${following.id !== id && html`<a class="next" style="${paint(following)}" href="${assets.link(workPath(following, lang))}" data-go><span>${say.next}</span> <b>${following[lang].title}</b></a>
`}</main>`,
  };
}

function header(content: Content, route: Route, assets: Assets): Html {
  const say = words[route.lang];
  const { name } = content.site;
  const base = prefix(route.lang);
  const there = other(route.lang);
  const pair = prefix(there) + route.path.slice(base.length);
  const item = (view: Route["view"], path: string, text: string) =>
    html`<a href="${assets.link(base + path)}" data-go${route.view === view && raw(' aria-current="page"')}>${text}</a>`;
  const brand = html`<a href="${assets.link(`${base}/`)}" data-go>${name}</a> <span>${content.site[route.lang].role}</span>`;
  return html`<a class="skip" href="#main">${say.skip}</a>
<header>${route.view === "home" ? html`<h1 class="brand">${brand}</h1>` : html`<p class="brand">${brand}</p>`}
<nav>${item("home", "/", say.work)}${item("list", "/list/", say.list)}${item("about", "/about/", say.about)}<a href="${assets.link(pair)}" data-go hreflang="${there}" lang="${there}" aria-label="${say.otherLangName}">${say.otherLang}</a></nav></header>`;
}

const ICON =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0b4a52"/>` +
  `<path d="M3 24c5 0 6-13 10-13s4 8 7 8 4-5 9-5" fill="none" stroke="#96ffe2" stroke-width="3" stroke-linecap="round"/></svg>`;

const document = (lang: Lang, assets: Assets, head: Html, body: Html, { room, stage = false }: { room?: string; stage?: boolean } = {}): string =>
  String(html`<!doctype html>
<html lang="${lang}"${room && html` style="--room:${room};--ink:${inkOn(room)}"`}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${head}<meta name="theme-color" content="${room ?? NIGHT}">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(ICON)}">
<link rel="preload" href="${assets.font}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets.css}">
${stage && STAGE}<script type="module" src="${assets.js}" onerror="document.documentElement.className=''"></script>
${raw(assets.head)}</head>
<body>
${body}
</body>
</html>
`);

/** Antes de pintar nada: ¿va la galería en 3D? Si no llega el resto del código, se vuelve atrás y queda la plana. */
const STAGE = raw(`<script>
if ("WebGL2RenderingContext" in self && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("js", "stage");
</script>
`);

const VIEWS = { home, list, about, cv };

export function render(everything: Content, route: Route, assets: Assets): string {
  const content = visible(everything);
  const { lang, path } = route;
  const { site } = content;
  const page = route.view === "work" ? work(content, lang, assets, route.id!) : VIEWS[route.view](content, lang, assets);
  const url = (to: Lang) => site.url + prefix(to) + path.slice(prefix(lang).length);
  const head = html`<title>${page.title}</title>
<meta name="description" content="${page.description}">
<link rel="canonical" href="${url(lang)}">
${LANGS.map((to) => html`<link rel="alternate" hreflang="${to}" href="${url(to)}">
`)}<link rel="alternate" hreflang="x-default" href="${url("en")}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${url(lang)}">
<meta property="og:image" content="${site.url}/share/${page.share}.${lang}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
`;
  return document(lang, assets, head, html`${header(content, route, assets)}
${page.main}`, { room: page.room, stage: !page.room });
}

/** La página de error que muestra GitHub Pages: no sabe en qué idioma venía la persona, así que habla los dos. */
export function notFound(content: Content, assets: Assets): string {
  const head = html`<title>404 | ${content.site.name}</title>
<meta name="robots" content="noindex">
`;
  const say = (lang: Lang) => html`<div lang="${lang}"><h2>${words[lang].lost}</h2><p><a class="button" href="${assets.link(`${prefix(lang)}/`)}">${words[lang].back}</a></p></div>`;
  return document("en", assets, head, html`<main id="main" class="lost"><img class="land" src="${assets.land}" alt=""><h1>404</h1>${LANGS.map(say)}</main>`);
}

export function sitemap(content: Content): string {
  const { url } = content.site;
  const pages = routes(content).map(({ path }) => `<url><loc>${url}${path}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.join("\n")}\n</urlset>\n`;
}

/** La tarjeta que se ve al compartir un link: 1200x630, para sacarle una foto. */
export function shareCard(content: Content, lang: Lang, project: Project | null, picture: string, font: string): string {
  const { site } = content;
  const [title, line] = project ? [project[lang].title, project[lang].result] : [site.name, site[lang].role];
  const room = project?.color ?? NIGHT;
  return String(html`<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url("${raw(font)}");font-weight:100 900;font-stretch:62% 125%}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;background:${room};color:${project ? inkOn(room) : FOAM};font-family:Archivo}
h1{font-weight:640;font-stretch:112%;letter-spacing:-.022em;line-height:1.04;text-wrap:balance}
.project{display:grid;grid-template-columns:1fr 560px;gap:52px;align-items:center;padding:64px 0 64px 64px}
.project h1{font-size:56px}.project p{font-size:27px;line-height:1.35;margin-top:22px}.project small{display:block;font-size:24px;font-weight:600;margin-top:40px}
.project img{height:420px;width:760px;object-fit:cover;object-position:0 0;border-radius:18px}
.home{background:linear-gradient(#052a33,#0b4a52 62%,#07333c)}.home div{position:absolute;left:0;right:0;top:92px;text-align:center}.home h1{font-size:104px}.home p{font-size:42px;margin-top:14px;color:#bfe3da}
.home img{position:absolute;left:0;bottom:0;width:1200px;height:330px;object-fit:cover}
</style><body class="${project ? "project" : "home"}">${
    project
      ? html`<div><h1>${title}</h1><p>${line}</p><small>${site.name}</small></div><img src="${raw(picture)}" alt="">`
      : html`<img src="${raw(picture)}" alt=""><div><h1>${title}</h1><p>${line}</p></div>`
  }</body></html>`);
}
