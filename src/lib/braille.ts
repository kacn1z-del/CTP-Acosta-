// Conversión de texto en español a braille (Grado 1, sin contracciones), en símbolos Unicode.
// Cada celda es U+2800 + los puntos (punto 1 = 1, punto 2 = 2, punto 3 = 4, punto 4 = 8, punto 5 = 16, punto 6 = 32).
// IMPORTANTE: debe revisarla una persona que domine el braille antes de imprimir material oficial.

const LETRAS: Record<string, string> = {
  a: "⠁", b: "⠃", c: "⠉", d: "⠙", e: "⠑", f: "⠋", g: "⠛", h: "⠓", i: "⠊", j: "⠚",
  k: "⠅", l: "⠇", m: "⠍", n: "⠝", o: "⠕", p: "⠏", q: "⠟", r: "⠗", s: "⠎", t: "⠞",
  u: "⠥", v: "⠧", w: "⠺", x: "⠭", y: "⠽", z: "⠵",
  ñ: "⠻", á: "⠷", é: "⠮", í: "⠌", ó: "⠬", ú: "⠾", ü: "⠳",
};

const DIGITOS: Record<string, string> = {
  "1": "⠁", "2": "⠃", "3": "⠉", "4": "⠙", "5": "⠑", "6": "⠋", "7": "⠛", "8": "⠓", "9": "⠊", "0": "⠚",
};

const PUNTUACION: Record<string, string> = {
  ".": "⠄", ",": "⠂", ";": "⠆", ":": "⠒", "?": "⠢", "¿": "⠢", "!": "⠖", "¡": "⠖",
  "-": "⠤", "«": "⠦", "»": "⠴", "(": "⠐⠣", ")": "⠐⠜",
};

const SIGNO_NUMERO = "⠼";
const SIGNO_MAYUSCULA = "⠠";
const SIGNO_LETRA = "⠰"; // letra a–j justo después de un número

// Signos matemáticos básicos (borrador del Código Matemático Unificado). Deben ser revisados por una persona especialista.
const OPERADORES: Record<string, string> = {
  "+": "⠖",
  "−": "⠤",
  "×": "⠦",
  "*": "⠦",
  "÷": "⠲",
  "=": "⠶",
};

export type OpcionesBraille = { matematico?: boolean };

// Símbolos del texto que todavía no se convierten (en modo matemático), para avisar a la persona.
export function simbolosSinConvertir(texto: string): string[] {
  const conocidos = new Set(Object.keys(PUNTUACION).concat(Object.keys(OPERADORES), ['"', " ", "\n", "\r", "\t"]));
  const sin = new Set<string>();
  for (const ch of texto) {
    if (/\p{L}/u.test(ch) || DIGITOS[ch] || conocidos.has(ch)) continue;
    sin.add(ch);
  }
  return Array.from(sin);
}

export function aBraille(texto: string, opciones: OpcionesBraille = {}): string {
  let salida = "";
  let enNumero = false;
  let abreComilla = true;

  const palabras = texto.split(/(\p{L}+)/u);
  for (const trozo of palabras) {
    if (!trozo) continue;
    if (/^\p{L}+$/u.test(trozo)) {
      const todoMayus = trozo.length > 1 && trozo === trozo.toUpperCase() && trozo !== trozo.toLowerCase();
      if (todoMayus) salida += SIGNO_MAYUSCULA + SIGNO_MAYUSCULA;
      let primera = true;
      for (const ch of trozo) {
        const min = ch.toLowerCase();
        const celda = LETRAS[min];
        if (!celda) {
          salida += ch;
          continue;
        }
        if (primera && enNumero && /[a-j]/.test(min)) salida += SIGNO_LETRA;
        if (!todoMayus && ch !== min) salida += SIGNO_MAYUSCULA;
        salida += celda;
        primera = false;
      }
      enNumero = false;
      continue;
    }
    for (const ch of trozo) {
      if (DIGITOS[ch]) {
        if (!enNumero) salida += SIGNO_NUMERO;
        salida += DIGITOS[ch];
        enNumero = true;
      } else if (opciones.matematico && OPERADORES[ch]) {
        salida += OPERADORES[ch];
        enNumero = false;
      } else if (ch === '"') {
        salida += abreComilla ? "⠦" : "⠴";
        abreComilla = !abreComilla;
        enNumero = false;
      } else if ((ch === "," || ch === ".") && enNumero) {
        salida += PUNTUACION[ch]; // decimales: se mantiene el modo número
      } else if (PUNTUACION[ch]) {
        salida += PUNTUACION[ch];
        enNumero = false;
      } else {
        salida += ch; // espacios, saltos de línea y símbolos sin equivalente se dejan igual
        enNumero = false;
      }
    }
  }
  return salida;
}

// Tabla ASCII braille (la usan las impresoras braille). El índice es el valor de los puntos (0–63).
const ASCII_BRAILLE = ' A1B\'K2L@CIF/MSP"E3H9O6R^DJG>NTQ,*5<-U8V.%[$+X!&;:4\\0Z7(_?W]#Y)=';

export function aBRF(brailleUnicode: string, columnas = 40, lineasPorPagina = 25): string {
  const ascii = Array.from(brailleUnicode)
    .map((c) => {
      const cod = c.codePointAt(0) ?? 0;
      if (cod >= 0x2800 && cod <= 0x283f) return ASCII_BRAILLE[cod - 0x2800];
      if (c === "\n" || c === " ") return c;
      return "?";
    })
    .join("");

  const lineas: string[] = [];
  for (const parrafo of ascii.split("\n")) {
    let actual = "";
    for (const palabra of parrafo.split(" ")) {
      let p = palabra;
      while (p.length > columnas) {
        if (actual) {
          lineas.push(actual);
          actual = "";
        }
        lineas.push(p.slice(0, columnas));
        p = p.slice(columnas);
      }
      if (!actual) actual = p;
      else if ((actual + " " + p).length <= columnas) actual += " " + p;
      else {
        lineas.push(actual);
        actual = p;
      }
    }
    lineas.push(actual);
  }

  const paginas: string[] = [];
  for (let i = 0; i < lineas.length; i += lineasPorPagina) {
    paginas.push(lineas.slice(i, i + lineasPorPagina).join("\r\n"));
  }
  return paginas.join("\r\n\f");
}

// Descarga el texto en braille como archivo .brf para imprimir en una impresora braille.
export function descargarBRF(brailleUnicode: string, nombre = "texto.brf") {
  const blob = new Blob([aBRF(brailleUnicode)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}
