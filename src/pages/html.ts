/** Plantillas de HTML donde todo lo que se inserta se escapa: un texto con "<" se ve escrito, nunca se ejecuta. */

export class Html {
  readonly value: string;
  constructor(value: string) {
    this.value = value;
  }
  toString(): string {
    return this.value;
  }
}

type Piece = Html | string | number | null | undefined | false | Piece[];

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

export const escape = (text: string): string => text.replace(/[&<>"]/g, (sign) => ESCAPES[sign]!);

function write(piece: Piece): string {
  if (Array.isArray(piece)) return piece.map(write).join("");
  if (piece instanceof Html) return piece.value;
  return piece === null || piece === undefined || piece === false ? "" : escape(String(piece));
}

export const html = (parts: TemplateStringsArray, ...pieces: Piece[]): Html =>
  new Html(parts.reduce((all, part, at) => all + write(pieces[at - 1]) + part));

/** Un HTML que ya viene armado de otro lado (por ejemplo, un dibujo): se inserta tal cual. */
export const raw = (value: string): Html => new Html(value);
