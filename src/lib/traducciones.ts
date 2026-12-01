import { addDoc, collection, deleteDoc, doc, getDocs, query, setDoc, updateDoc, where } from "firebase/firestore";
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

// ---------- Sugerencias de estudiantes (las aprueba un profesor o administración) ----------
export type Sugerencia = {
  id: string;
  idioma: CodigoIdioma;
  es: string;
  texto: string;
  uid: string;
  aportadoPor: string;
  fecha: string;
  estado: "pendiente" | "rechazada";
};

function aSugerencia(d: { id: string; data: () => Record<string, unknown> }): Sugerencia {
  const x = d.data();
  return {
    id: d.id,
    idioma: x.idioma as CodigoIdioma,
    es: String(x.es ?? ""),
    texto: String(x.texto ?? ""),
    uid: String(x.uid ?? ""),
    aportadoPor: String(x.aportadoPor ?? ""),
    fecha: String(x.fecha ?? ""),
    estado: x.estado === "rechazada" ? "rechazada" : "pendiente",
  };
}

export async function enviarSugerencia(idioma: CodigoIdioma, es: string, texto: string, uid: string, autor: string) {
  await addDoc(collection(db, "sugerencias"), {
    idioma,
    es: normalizar(es),
    texto: texto.trim(),
    uid,
    aportadoPor: autor,
    fecha: new Date().toISOString().slice(0, 10),
    estado: "pendiente",
  });
}

// Personal: todas las del idioma. Estudiante: solo las suyas.
export async function obtenerSugerencias(idioma: CodigoIdioma, uid: string | null): Promise<Sugerencia[]> {
  const q = uid
    ? query(collection(db, "sugerencias"), where("uid", "==", uid))
    : query(collection(db, "sugerencias"), where("idioma", "==", idioma));
  const snap = await getDocs(q);
  return snap.docs
    .map(aSugerencia)
    .filter((s) => s.idioma === idioma)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// Aprobar: pasa al diccionario (con el texto, que el personal puede corregir) y se quita de la lista.
export async function aprobarSugerencia(s: Sugerencia, textoFinal: string, aprobador: string) {
  await guardarTraduccion(s.idioma, s.es, textoFinal, `${s.aportadoPor} (aprobó ${aprobador})`);
  await deleteDoc(doc(db, "sugerencias", s.id));
}

export async function rechazarSugerencia(id: string) {
  await updateDoc(doc(db, "sugerencias", id), { estado: "rechazada" });
}

export async function borrarSugerencia(id: string) {
  await deleteDoc(doc(db, "sugerencias", id));
}
