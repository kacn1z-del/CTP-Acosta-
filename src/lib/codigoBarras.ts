// Código de barras Code 39 (se lee con cualquier lector). Cada letra usa 5 barras y 4 espacios; "w" = ancho, "n" = fino.
const PATRONES: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw",
  "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn",
  A: "wnnnnwnnw", B: "nnwnnwnnw", C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn",
  F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn",
  K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww", O: "wnnnwnnwn",
  P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn",
  U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn",
  Z: "nwwnwnnnn", "*": "nwnnwnwnn",
};

export type Barra = { x: number; ancho: number };

// Devuelve las barras negras y el ancho total (en unidades) para dibujarlas.
export function barrasCode39(texto: string): { barras: Barra[]; total: number } {
  const limpio = texto.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const todo = `*${limpio}*`;
  const barras: Barra[] = [];
  let x = 0;
  for (let i = 0; i < todo.length; i++) {
    const p = PATRONES[todo[i]];
    for (let k = 0; k < 9; k++) {
      const ancho = p[k] === "w" ? 3 : 1;
      if (k % 2 === 0) barras.push({ x, ancho }); // las posiciones pares son barras; las impares, espacios
      x += ancho;
    }
    x += 1; // espacio entre letras
  }
  return { barras, total: x - 1 };
}
