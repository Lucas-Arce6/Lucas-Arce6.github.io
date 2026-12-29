/** El color del texto se elige solo: el claro o el oscuro del sitio, el que más se lee. */

export const NIGHT = "#052a33";
export const FOAM = "#f3fbf7";

function luminance(hex: string): number {
  const channel = (at: number) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** Contraste según las pautas de accesibilidad: de 1 (iguales) a 21 (blanco y negro). */
export function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

export const inkOn = (color: string): string => (contrast(color, FOAM) >= contrast(color, NIGHT) ? FOAM : NIGHT);
