import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from "firebase/firestore";
import { db } from "./firebase";

export type CodigoIdioma = "es" | "en" | "bribri" | "cabecar" | "ngabere" | "maleku" | "boruca" | "naso";

// Hash corto y estable para armar el ID del documento a partir de la frase en español.
function hash(texto: string): string {
  let h = 5381;
  for (let i = 0; i < texto.length; i++) h = ((h << 5) + h + texto.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function normalizar(es: string): string {
  return es.trim().replace(/\s+/g, " ");
}

function idDoc(idioma: CodigoIdioma, es: string): string {
  return `${idioma}_${hash(normalizar(es))}`;
}

// Devuelve { frase en español: traducción } para el idioma.
export async function obtenerTraducciones(idioma: CodigoIdioma): Promise<Record<string, string>> {
  const snap = await getDocs(query(collection(db, "traducciones"), where("idioma", "==", idioma)));
  const mapa: Record<string, string> = {};
  snap.docs.forEach((d) => {
    const x = d.data();
    if (typeof x.es === "string" && typeof x.texto === "string" && x.texto.trim()) mapa[x.es] = x.texto;
  });
  return mapa;
}

// Con texto vacío se borra la traducción.
export async function guardarTraduccion(idioma: CodigoIdioma, es: string, texto: string, autor: string) {
  const limpio = texto.trim();
  const ref = doc(db, "traducciones", idDoc(idioma, es));
  if (!limpio) {
    await deleteDoc(ref);
    return;
  }
  await setDoc(ref, {
    idioma,
    es: normalizar(es),
    texto: limpio,
    aportadoPor: autor,
    fecha: new Date().toISOString().slice(0, 10),
  });
}
