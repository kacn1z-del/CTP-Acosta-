import { addDoc, collection, deleteDoc, doc, getDocs, query, where } from "firebase/firestore";
import { db } from "./firebase";
import type { Evaluacion, Nivel, Nota, Usuario } from "../types";

export function hoyISO(): string {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

export async function obtenerEstudiantesDeNivel(nivel: Nivel): Promise<Usuario[]> {
  const consulta = query(
    collection(db, "usuarios"),
    where("rol", "==", "estudiante"),
    where("nivel", "==", nivel)
  );
  const snap = await getDocs(consulta);
  return snap.docs
    .map((d) => ({ ...(d.data() as Usuario), uid: d.id }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export async function obtenerNotasDeCurso(cursoId: string): Promise<Nota[]> {
  const snap = await getDocs(query(collection(db, "notas"), where("cursoId", "==", cursoId)));
  return snap.docs.map((d) => ({ ...(d.data() as Nota), id: d.id }));
}

export async function publicarAviso(
  titulo: string,
  texto: string,
  niveles: Nivel[],
  publicadoPor: string
) {
  await addDoc(collection(db, "avisos"), {
    titulo: titulo.trim(),
    texto: texto.trim(),
    fecha: hoyISO(),
    niveles,
    publicadoPor,
  });
}

export async function obtenerEvaluaciones(): Promise<Evaluacion[]> {
  const snap = await getDocs(collection(db, "evaluaciones"));
  return snap.docs
    .map((d) => ({ ...(d.data() as Evaluacion), id: d.id }))
    .sort((a, b) => (a.fechaAplicacion < b.fechaAplicacion ? -1 : 1));
}

export async function crearEvaluacion(cursoId: string, nombre: string, fechaAplicacion: string) {
  await addDoc(collection(db, "evaluaciones"), {
    cursoId,
    nombre: nombre.trim(),
    fechaAplicacion,
  });
}

export async function eliminarEvaluacion(id: string) {
  await deleteDoc(doc(db, "evaluaciones", id));
}
