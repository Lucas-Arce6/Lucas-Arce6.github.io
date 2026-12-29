/** La barra de arriba: vuelve al portfolio, dice qué proyecto es, lleva a su página y a su código, y cambia el idioma. */
import type { Lang } from "../content/types.ts";
import css from "./bar.css?inline";
import { at, id, isolate, make, onLang, pageLang, project, readLang, site } from "./shared.ts";
import { WORDS } from "./words.ts";

export function bar(): HTMLElement {
  const back = make("a", { className: "home" });
  back.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>`;
  back.append(make("span", {}, make("b", { textContent: site.name }), make("i", { textContent: id })));
  const [long, short] = [make("span", { className: "long" }), make("span", { className: "short" })];
  const page = make("a", {}, long, short);
  const code = make("a", { href: project.code });
  const other = make("button", { type: "button" });

  const say = (lang: Lang) => {
    const [words, folder] = [WORDS[lang], lang === "es" ? "es/" : ""];
    back.href = at(folder + site.index || "./");
    back.ariaLabel = `${site.name}, ${id}: ${words.back}`;
    page.href = at(`${folder}work/${id}/${site.index}`);
    [long.textContent, short.textContent] = [words.page, words.pageShort];
    page.ariaLabel = words.page;
    code.textContent = words.code;
    other.textContent = words.other;
    other.ariaLabel = words.otherName;
    other.lang = lang === "es" ? "en" : "es";
  };

  other.addEventListener("mousedown", (event) => event.preventDefault()); // un click no le saca el teclado a la demo
  other.addEventListener("click", () => {
    const next = other.lang;
    dispatchEvent(new CustomEvent("demo:lang", { detail: next }));
    // Si el link pedía un idioma, al recargar tiene que quedar el que se eligió ahora.
    const address = new URL(location.href);
    if (!address.searchParams.has("lang")) return;
    address.searchParams.set("lang", next);
    history.replaceState(history.state, "", address);
  });

  const host = isolate("demo-bar", css, make("nav", { ariaLabel: site.name }, back, page, code, other));
  // Las demos escuchan el teclado en toda la página: lo que se teclea sobre la barra es para la barra.
  for (const type of ["keydown", "keyup"]) host.addEventListener(type, (event) => event.stopPropagation());

  const asked = new URLSearchParams(location.search).get("lang");
  say(asked ? readLang(asked) : pageLang());
  onLang(() => say(pageLang()));
  return host;
}
