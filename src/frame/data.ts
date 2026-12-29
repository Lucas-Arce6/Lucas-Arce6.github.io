/** Lo que el marco sabe de cada proyecto. Lo escribe el armado del sitio adentro de frame.js. */
import { inkOn } from "../content/color.ts";
import { ordered } from "../content/derive.ts";
import { type Content, type Lang, LANGS, type Project } from "../content/types.ts";

/** Las direcciones son relativas al lugar donde está frame.js: así anda también en la vista previa. */
export interface FrameData {
  name: string;
  font: string;
  index: string; // lo que lleva al final el link a una página: nada, o "index.html" en la vista previa
  projects: Record<string, { color: string; ink: string; code: string; clip: Record<Lang, string>; poster: Record<Lang, string> }>;
}

export function frameData(content: Content, font: string, index: string, file: (project: Project, name: "poster" | "clip", lang: Lang) => string): FrameData {
  const both = (project: Project, name: "poster" | "clip") =>
    Object.fromEntries(LANGS.map((lang) => [lang, file(project, name, lang)])) as Record<Lang, string>;
  const projects = ordered(content).map((one) => [one.id, { color: one.color, ink: inkOn(one.color), code: one.code, clip: both(one, "clip"), poster: both(one, "poster") }]);
  return { name: content.site.name, font, index, projects: Object.fromEntries(projects) };
}
