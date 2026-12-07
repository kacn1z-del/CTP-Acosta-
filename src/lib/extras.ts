import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { hoyISO } from "./campus";
import type { Cita, EstadoCita, Encuesta, Reconocimiento, Tarea } from "../types";

/* ---------- Tareas ---------- */
export async function obtenerTareas(): Promise<Tarea[]> {
  const snap = await getDocs(collection(db, "tareas"));
  return snap.docs
    .map((d) => ({ ...(d.data() as Tarea), id: d.id }))
    .sort((a, b) => (a.fechaEntrega < b.fechaEntrega ? -1 : 1));
}

export async function crearTarea(
  curso: { id: string; nombre: string },
  titulo: string,
  descripcion: string,
  fechaEntrega: string,
  autor: { uid: string; nombre: string }
) {
  await addDoc(collection(db, "tareas"), {
    cursoId: curso.id,
    cursoNombre: curso.nombre,
    titulo: titulo.trim(),
    descripcion: descripcion.trim(),
    fechaEntrega,
    creadaPor: autor.nombre,
    creadaPorUid: autor.uid,
    creadoEn: new Date().toISOString(),
  });
}

export async function borrarTarea(id: string) {
  await deleteDoc(doc(db, "tareas", id));
}

export async function obtenerTareasHechas(uid: string): Promise<string[]> {
  const s = await getDoc(doc(db, "tareasHechas", uid));
  return s.exists() ? ((s.data().ids as string[]) ?? []) : [];
}

export async function marcarTarea(uid: string, tareaId: string, hecha: boolean) {
  await setDoc(doc(db, "tareasHechas", uid), { ids: hecha ? arrayUnion(tareaId) : arrayRemove(tareaId) }, { merge: true });
}

export function diasHasta(iso: string): number {
  const a = new Date(hoyISO() + "T00:00:00").getTime();
  const b = new Date(iso + "T00:00:00").getTime();
  return Math.round((b - a) / 86400000);
}

/* ---------- Comedor ---------- */
export const DIAS_COMEDOR = ["lunes", "martes", "miercoles", "jueves", "viernes"] as const;
export type MenuSemana = Partial<Record<(typeof DIAS_COMEDOR)[number], string>> & { nota?: string };

function aISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function lunesDe(fecha: Date = new Date(), semanas = 0): string {
  const d = new Date(fecha);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + semanas * 7);
  return aISO(d);
}

export async function obtenerMenu(lunes: string): Promise<MenuSemana> {
  const s = await getDoc(doc(db, "comedor", `semana_${lunes}`));
  return s.exists() ? (s.data() as MenuSemana) : {};
}

export async function guardarMenu(lunes: string, menu: MenuSemana) {
  await setDoc(doc(db, "comedor", `semana_${lunes}`), menu);
}

/* ---------- Citas ---------- */
export async function obtenerCitasPedidas(uid: string): Promise<Cita[]> {
  const s = await getDocs(query(collection(db, "citas"), where("solicitanteUid", "==", uid)));
  return s.docs.map((d) => ({ ...(d.data() as Cita), id: d.id })).sort((a, b) => (a.fecha + a.hora < b.fecha + b.hora ? 1 : -1));
}

export async function obtenerCitasRecibidas(uid: string): Promise<Cita[]> {
  const s = await getDocs(query(collection(db, "citas"), where("conUid", "==", uid)));
  return s.docs.map((d) => ({ ...(d.data() as Cita), id: d.id })).sort((a, b) => (a.fecha + a.hora < b.fecha + b.hora ? 1 : -1));
}

export async function pedirCita(
  yo: { uid: string; nombre: string },
  con: { uid: string; nombre: string },
  fecha: string,
  hora: string,
  motivo: string
) {
  await addDoc(collection(db, "citas"), {
    solicitanteUid: yo.uid,
    solicitanteNombre: yo.nombre,
    conUid: con.uid,
    conNombre: con.nombre,
    fecha,
    hora,
    motivo: motivo.trim(),
    estado: "pendiente",
    creadoEn: new Date().toISOString(),
  });
}

export async function responderCita(id: string, estado: EstadoCita, respuesta = "") {
  await updateDoc(doc(db, "citas", id), { estado, respuesta: respuesta.trim() });
}

/* ---------- Encuestas ---------- */
export async function obtenerEncuestas(): Promise<Encuesta[]> {
  const s = await getDocs(collection(db, "encuestas"));
  return s.docs.map((d) => ({ ...(d.data() as Encuesta), id: d.id })).sort((a, b) => (a.creadoEn < b.creadoEn ? 1 : -1));
}

export async function obtenerVotos(id: string): Promise<{ uid: string; opcion: number }[]> {
  const s = await getDocs(collection(db, "encuestas", id, "votos"));
  return s.docs.map((d) => ({ uid: d.id, opcion: Number(d.data().opcion) }));
}

export async function votar(id: string, uid: string, opcion: number) {
  await setDoc(doc(db, "encuestas", id, "votos", uid), { opcion });
}

export async function crearEncuesta(pregunta: string, opciones: string[], autor: string) {
  await addDoc(collection(db, "encuestas"), {
    pregunta: pregunta.trim(),
    opciones: opciones.map((o) => o.trim()).filter(Boolean),
    activa: true,
    creadaPor: autor,
    creadoEn: new Date().toISOString(),
  });
}

export async function cerrarEncuesta(id: string, activa: boolean) {
  await updateDoc(doc(db, "encuestas", id), { activa });
}

export async function borrarEncuesta(id: string) {
  await deleteDoc(doc(db, "encuestas", id));
}

/* ---------- Reconocimientos ---------- */
export const INSIGNIAS: { id: string; etiqueta: string; icono: string; color: string }[] = [
  { id: "excelencia", etiqueta: "Excelencia académica", icono: "fa-solid fa-star", color: "#e0a800" },
  { id: "esfuerzo", etiqueta: "Esfuerzo", icono: "fa-solid fa-dumbbell", color: "#d9622b" },
  { id: "solidaridad", etiqueta: "Solidaridad", icono: "fa-solid fa-hand-holding-heart", color: "#d23b6b" },
  { id: "liderazgo", etiqueta: "Liderazgo", icono: "fa-solid fa-flag", color: "#1f56b3" },
  { id: "asistencia", etiqueta: "Asistencia perfecta", icono: "fa-solid fa-calendar-check", color: "#1c9a5a" },
  { id: "creatividad", etiqueta: "Creatividad", icono: "fa-solid fa-lightbulb", color: "#8a4fd0" },
];

export async function obtenerReconocimientos(estudianteId: string): Promise<Reconocimiento[]> {
  const s = await getDocs(query(collection(db, "reconocimientos"), where("estudianteId", "==", estudianteId)));
  return s.docs.map((d) => ({ ...(d.data() as Reconocimiento), id: d.id })).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export async function otorgarReconocimiento(
  e: { uid: string; nombre: string },
  insignia: string,
  texto: string,
  autor: string
) {
  await addDoc(collection(db, "reconocimientos"), {
    estudianteId: e.uid,
    estudianteNombre: e.nombre,
    insignia,
    texto: texto.trim(),
    otorgadoPor: autor,
    fecha: hoyISO(),
  });
}

export async function borrarReconocimiento(id: string) {
  await deleteDoc(doc(db, "reconocimientos", id));
}
