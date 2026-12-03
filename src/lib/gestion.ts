import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "./firebase";
import { hoyISO } from "./campus";
import type {
  AlertaTemprana,
  Asistencia,
  Incidencia,
  Justificacion,
  Nota,
  RegistroPorteria,
  TipoIncidencia,
  Usuario,
} from "../types";

export const NOTA_MINIMA = 70;
export const AUSENCIAS_ALERTA = 3; // en los últimos 30 días
export const TARDIAS_ALERTA = 5;

/* ---------- Justificaciones ---------- */
export const MOTIVOS = ["Enfermedad", "Cita médica", "Asunto familiar", "Transporte", "Otro"];
export const MAX_JUSTIF_MB = 5;

export async function obtenerJustificacionesDe(estudianteId: string): Promise<Justificacion[]> {
  const snap = await getDocs(query(collection(db, "justificaciones"), where("estudianteId", "==", estudianteId)));
  return snap.docs.map((d) => ({ ...(d.data() as Justificacion), id: d.id }));
}

export async function obtenerJustificacionesPendientes(): Promise<Justificacion[]> {
  const snap = await getDocs(query(collection(db, "justificaciones"), where("estado", "==", "pendiente")));
  return snap.docs
    .map((d) => ({ ...(d.data() as Justificacion), id: d.id }))
    .sort((a, b) => (a.creadoEn < b.creadoEn ? 1 : -1));
}

export async function enviarJustificacion(
  estudiante: { uid: string; nombre: string },
  quien: { uid: string; nombre: string },
  fecha: string,
  motivo: string,
  detalle: string,
  archivo: File | null
) {
  let adjuntoUrl: string | undefined;
  let adjuntoNombre: string | undefined;
  if (archivo) {
    if (archivo.size > MAX_JUSTIF_MB * 1024 * 1024) throw new Error(`El archivo supera ${MAX_JUSTIF_MB} MB.`);
    const limpio = archivo.name.replace(/[^\w.\-]+/g, "_");
    const r = ref(storage, `justificaciones/${quien.uid}/${Date.now()}_${limpio}`);
    await uploadBytes(r, archivo);
    adjuntoUrl = await getDownloadURL(r);
    adjuntoNombre = archivo.name;
  }
  const datos: Record<string, unknown> = {
    estudianteId: estudiante.uid,
    estudianteNombre: estudiante.nombre,
    fecha,
    motivo,
    detalle: detalle.trim(),
    estado: "pendiente",
    enviadaPor: quien.nombre,
    enviadaPorUid: quien.uid,
    creadoEn: new Date().toISOString(),
  };
  if (adjuntoUrl) {
    datos.adjuntoUrl = adjuntoUrl;
    datos.adjuntoNombre = adjuntoNombre;
  }
  await setDoc(doc(db, "justificaciones", `${estudiante.uid}_${fecha}`), datos);
}

export async function resolverJustificacion(j: Justificacion, aprobar: boolean, quien: string, respuesta: string) {
  await updateDoc(doc(db, "justificaciones", j.id), {
    estado: aprobar ? "aprobada" : "rechazada",
    resueltaPor: quien,
    respuesta: respuesta.trim(),
  });
  if (aprobar) {
    const snap = await getDocs(
      query(collection(db, "asistencia"), where("estudianteId", "==", j.estudianteId), where("fecha", "==", j.fecha))
    );
    const lote = writeBatch(db);
    snap.docs.forEach((d) => {
      if ((d.data() as Asistencia).estado === "ausente") lote.update(d.ref, { estado: "justificada" });
    });
    await lote.commit();
  }
}

/* ---------- Alerta temprana ---------- */
export type Riesgo = {
  estudiante: Usuario;
  ausencias: number;
  tardias: number;
  notasBajas: { cursoId: string; periodo: number; valor: number }[];
};

function hace30Dias(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

export async function calcularRiesgos(estudiantes: Usuario[]): Promise<Riesgo[]> {
  const [asis, notas] = await Promise.all([
    getDocs(query(collection(db, "asistencia"), where("fecha", ">=", hace30Dias()))),
    getDocs(collection(db, "notas")),
  ]);
  const a = asis.docs.map((d) => d.data() as Asistencia);
  const n = notas.docs.map((d) => d.data() as Nota);
  const resultado: Riesgo[] = [];
  for (const e of estudiantes) {
    const ausencias = a.filter((x) => x.estudianteId === e.uid && x.estado === "ausente").length;
    const tardias = a.filter((x) => x.estudianteId === e.uid && x.estado === "tardia").length;
    // Última nota de cada curso
    const porCurso = new Map<string, Nota>();
    n.filter((x) => x.estudianteId === e.uid).forEach((x) => {
      const previa = porCurso.get(x.cursoId);
      if (!previa || x.periodo > previa.periodo) porCurso.set(x.cursoId, x);
    });
    const notasBajas = [...porCurso.values()]
      .filter((x) => x.valor < NOTA_MINIMA)
      .map((x) => ({ cursoId: x.cursoId, periodo: x.periodo, valor: x.valor }));
    if (ausencias >= AUSENCIAS_ALERTA || tardias >= TARDIAS_ALERTA || notasBajas.length > 0) {
      resultado.push({ estudiante: e, ausencias, tardias, notasBajas });
    }
  }
  return resultado.sort((x, y) => y.ausencias + y.notasBajas.length - (x.ausencias + x.notasBajas.length));
}

export async function obtenerAlertasDeEncargado(correo: string): Promise<AlertaTemprana[]> {
  const snap = await getDocs(query(collection(db, "alertas"), where("encargadoCorreo", "==", correo.toLowerCase())));
  return snap.docs
    .map((d) => ({ ...(d.data() as AlertaTemprana), id: d.id }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export async function obtenerAlertasRecientes(): Promise<AlertaTemprana[]> {
  const snap = await getDocs(collection(db, "alertas"));
  return snap.docs
    .map((d) => ({ ...(d.data() as AlertaTemprana), id: d.id }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
    .slice(0, 30);
}

export async function marcarAlertaLeida(id: string) {
  await updateDoc(doc(db, "alertas", id), { leida: true });
}

// Aviso manual desde el panel del personal (el aviso automático lo crea la función en la nube).
export async function avisarEncargado(r: Riesgo, nombresCursos: Record<string, string>) {
  const correo = (r.estudiante.encargadoCorreo ?? "").toLowerCase();
  if (!correo) throw new Error("Este estudiante no tiene encargado vinculado.");
  const partes: string[] = [];
  if (r.ausencias >= AUSENCIAS_ALERTA) partes.push(`${r.ausencias} ausencias en los últimos 30 días`);
  if (r.tardias >= TARDIAS_ALERTA) partes.push(`${r.tardias} llegadas tardías en los últimos 30 días`);
  r.notasBajas.forEach((n) =>
    partes.push(`nota ${n.valor} en ${nombresCursos[n.cursoId] ?? "un curso"} (mínimo ${NOTA_MINIMA})`)
  );
  const hoy = hoyISO();
  await setDoc(doc(db, "alertas", `manual_${r.estudiante.uid}_${hoy}`), {
    estudianteId: r.estudiante.uid,
    estudianteNombre: r.estudiante.nombre,
    encargadoCorreo: correo,
    tipo: r.notasBajas.length > 0 ? "notas" : "ausencias",
    texto: `${r.estudiante.nombre}: ${partes.join("; ")}.`,
    fecha: new Date().toISOString(),
    leida: false,
  });
}

/* ---------- Portería ---------- */
export function extraerCodigo(texto: string): string {
  const t = texto.trim();
  return t.toUpperCase().startsWith("CTP-ACOSTA:") ? t.slice(11).trim() : t;
}

export function buscarEstudiante(estudiantes: Usuario[], texto: string): Usuario | null {
  const c = extraerCodigo(texto);
  if (!c) return null;
  return (
    estudiantes.find((e) => e.uid === c) ??
    estudiantes.find((e) => e.uid.slice(0, 8).toUpperCase() === c.toUpperCase()) ??
    null
  );
}

export async function obtenerPorteriaDelDia(fecha = hoyISO()): Promise<RegistroPorteria[]> {
  const snap = await getDocs(query(collection(db, "porteria"), where("fecha", "==", fecha)));
  return snap.docs
    .map((d) => ({ ...(d.data() as RegistroPorteria), id: d.id }))
    .sort((a, b) => (a.hora < b.hora ? 1 : -1));
}

export async function obtenerPorteriaDeEstudiante(estudianteId: string): Promise<RegistroPorteria[]> {
  const snap = await getDocs(query(collection(db, "porteria"), where("estudianteId", "==", estudianteId)));
  return snap.docs
    .map((d) => ({ ...(d.data() as RegistroPorteria), id: d.id }))
    .sort((a, b) => (a.fecha + a.hora < b.fecha + b.hora ? 1 : -1))
    .slice(0, 20);
}

export async function registrarPorteria(e: Usuario, tipo: "entrada" | "salida", quien: string): Promise<RegistroPorteria> {
  const ahora = new Date();
  const hora = `${String(ahora.getHours()).padStart(2, "0")}:${String(ahora.getMinutes()).padStart(2, "0")}`;
  const datos = {
    estudianteId: e.uid,
    nombre: e.nombre,
    ...(e.nivel ? { nivel: e.nivel } : {}),
    ...(e.grupo ? { grupo: e.grupo } : {}),
    tipo,
    fecha: hoyISO(),
    hora,
    registradoPor: quien,
  };
  const r = await addDoc(collection(db, "porteria"), datos);
  return { ...(datos as Omit<RegistroPorteria, "id">), id: r.id };
}

export async function borrarPorteria(id: string) {
  await deleteDoc(doc(db, "porteria", id));
}

/* ---------- Bitácora ---------- */
export const TIPOS_INCIDENCIA: { valor: TipoIncidencia; etiqueta: string }[] = [
  { valor: "positiva", etiqueta: "Positiva" },
  { valor: "nota", etiqueta: "Observación" },
  { valor: "leve", etiqueta: "Falta leve" },
  { valor: "grave", etiqueta: "Falta grave" },
];

export async function obtenerIncidencias(estudianteId: string): Promise<Incidencia[]> {
  const snap = await getDocs(query(collection(db, "bitacora"), where("estudianteId", "==", estudianteId)));
  return snap.docs
    .map((d) => ({ ...(d.data() as Incidencia), id: d.id }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export async function crearIncidencia(
  e: { uid: string; nombre: string },
  tipo: TipoIncidencia,
  texto: string,
  autor: { uid: string; nombre: string }
) {
  await addDoc(collection(db, "bitacora"), {
    estudianteId: e.uid,
    estudianteNombre: e.nombre,
    tipo,
    texto: texto.trim(),
    fecha: hoyISO(),
    autorUid: autor.uid,
    autorNombre: autor.nombre,
  });
}

export async function borrarIncidencia(id: string) {
  await deleteDoc(doc(db, "bitacora", id));
}
