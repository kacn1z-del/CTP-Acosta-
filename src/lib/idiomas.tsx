import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { INGLES } from "./ingles";
import { normalizar, obtenerTraducciones, type CodigoIdioma } from "./traducciones";

export type { CodigoIdioma };

export type InfoIdioma = {
  codigo: CodigoIdioma;
  nombre: string;
  lang: string; // código ISO para el atributo lang de la página ("es" si no hay uno confiable)
};

export const IDIOMAS: InfoIdioma[] = [
  { codigo: "es", nombre: "Español", lang: "es" },
  { codigo: "en", nombre: "English", lang: "en" },
  { codigo: "bribri", nombre: "Bribri", lang: "bzd" },
  { codigo: "cabecar", nombre: "Cabécar", lang: "cjp" },
  { codigo: "ngabere", nombre: "Ngäbere (Guaymí)", lang: "gym" },
  { codigo: "maleku", nombre: "Maleku (Guatuso)", lang: "mxq" },
  { codigo: "boruca", nombre: "Boruca (Brunca)", lang: "es" },
  { codigo: "naso", nombre: "Naso (Teribe)", lang: "tfr" },
];

export const IDIOMAS_INDIGENAS = IDIOMAS.filter((i) => i.codigo !== "es" && i.codigo !== "en");

type Valor = {
  idioma: CodigoIdioma;
  setIdioma: (c: CodigoIdioma) => void;
  // t("Texto en español") devuelve la traducción si existe; si no, el mismo texto.
  t: (texto: string) => string;
  // Vuelve a descargar las traducciones (por ejemplo después de agregar palabras).
  recargar: () => void;
};

const Contexto = createContext<Valor>({
  idioma: "es",
  setIdioma: () => {},
  t: (s) => s,
  recargar: () => {},
});

const CLAVE_IDIOMA = "ctp:idioma";
const claveCache = (c: CodigoIdioma) => `ctp:trad:${c}`;

function idiomaInicial(): CodigoIdioma {
  try {
    const g = localStorage.getItem(CLAVE_IDIOMA);
    if (g && IDIOMAS.some((i) => i.codigo === g)) return g as CodigoIdioma;
  } catch {
    // sin almacenamiento: se usa español
  }
  return "es";
}

// El inglés viene incluido en la app; lo que se agregue en el diccionario lo reemplaza.
function base(c: CodigoIdioma): Record<string, string> {
  return c === "en" ? INGLES : {};
}

function leerCache(c: CodigoIdioma): Record<string, string> {
  try {
    const g = localStorage.getItem(claveCache(c));
    return { ...base(c), ...(g ? JSON.parse(g) : {}) };
  } catch {
    return base(c);
  }
}

export function IdiomaProvider({ children }: { children: ReactNode }) {
  const [idioma, setIdiomaEstado] = useState<CodigoIdioma>(idiomaInicial);
  const [textos, setTextos] = useState<Record<string, string>>(() => leerCache(idiomaInicial()));
  const [version, setVersion] = useState(0);

  const setIdioma = useCallback((c: CodigoIdioma) => {
    setIdiomaEstado(c);
    setTextos(leerCache(c));
    try {
      localStorage.setItem(CLAVE_IDIOMA, c);
    } catch {
      // igual funciona durante esta sesión
    }
  }, []);

  useEffect(() => {
    if (idioma === "es") {
      setTextos({});
      return;
    }
    let cancelado = false;
    obtenerTraducciones(idioma)
      .then((mapa) => {
        if (cancelado) return;
        setTextos({ ...base(idioma), ...mapa });
        try {
          localStorage.setItem(claveCache(idioma), JSON.stringify(mapa));
        } catch {
          // sin caché
        }
      })
      .catch((e) => console.error(e)); // sin conexión: se usa lo último guardado
    return () => {
      cancelado = true;
    };
  }, [idioma, version]);

  useEffect(() => {
    const info = IDIOMAS.find((i) => i.codigo === idioma);
    document.documentElement.lang = info ? info.lang : "es";
  }, [idioma]);

  const t = useCallback((texto: string) => textos[normalizar(texto)] || texto, [textos]);
  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  const valor = useMemo(() => ({ idioma, setIdioma, t, recargar }), [idioma, setIdioma, t, recargar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useIdioma(): Valor {
  return useContext(Contexto);
}
