import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import type { Ruta } from "../types";

export type DatosRuta = {
  nombre: string;
  empresa: string;
  placa: string;
  chofer: string;
  telefono?: string;
  recorrido?: string;
};

// Escucha las rutas en vivo: cada vez que el chofer manda su ubicación, se actualiza sola.
export function escucharRutas(alCambiar: (rutas: Ruta[]) => void, alFallar: (e: Error) => void): () => void {
  return onSnapshot(
    collection(db, "rutas"),
    (snap) => {
      const lista = snap.docs
        .map((d) => ({ ...(d.data() as Ruta), id: d.id }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
      alCambiar(lista);
    },
    alFallar
  );
}

export async function guardarRuta(datos: DatosRuta, id?: string) {
  const limpio: Record<string, string> = {
    nombre: datos.nombre.trim(),
    empresa: datos.empresa.trim(),
    placa: datos.placa.trim().toUpperCase(),
    chofer: datos.chofer.trim(),
    telefono: (datos.telefono ?? "").trim(),
    recorrido: (datos.recorrido ?? "").trim(),
  };
  if (id) {
    await updateDoc(doc(db, "rutas", id), limpio); // no toca la ubicación en vivo
  } else {
    await addDoc(collection(db, "rutas"), { ...limpio, enRecorrido: false });
  }
}

export async function obtenerRutasUnaVez(): Promise<Ruta[]> {
  const snap = await getDocs(collection(db, "rutas"));
  return snap.docs.map((d) => ({ ...(d.data() as Ruta), id: d.id }));
}

export async function eliminarRuta(id: string) {
  await deleteDoc(doc(db, "rutas", id));
}

// Lo usa el chofer mientras hace el recorrido.
export async function publicarUbicacion(rutaId: string, lat: number, lng: number) {
  await updateDoc(doc(db, "rutas", rutaId), {
    enRecorrido: true,
    ubicacion: { lat, lng, fecha: new Date().toISOString() },
  });
}

export async function detenerRecorrido(rutaId: string) {
  await updateDoc(doc(db, "rutas", rutaId), { enRecorrido: false });
}
