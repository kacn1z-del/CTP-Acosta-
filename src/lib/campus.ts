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
  writeBatch,
} from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "./firebase";
import { promedioPeriodos, estadoAcademico } from "./mep";
import type {
  Asistencia,
  Adjunto,
  Curso,
  EstadoAsistencia,
  Evaluacion,
  Leccion,
  Mensaje,
  Nivel,
  Nota,
  Periodo,
  Recurso,
  Rol,
  Usuario,
} from "../types";

export function hoyISO(): string {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/* ---------- Estudiantes, hijos y notas ---------- */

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

// Estudiantes cuyo encargado tiene este correo.
export async function obtenerHijos(correoEncargado: string): Promise<Usuario[]> {
  const consulta = query(
    collection(db, "usuarios"),
    where("encargadoCorreo", "==", correoEncargado.trim().toLowerCase())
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

const PERIODOS: Periodo[] = [1, 2, 3];

export function resumenNotas(cursos: Curso[], notas: Nota[]) {
  const filas = cursos
    .map((curso) => {
      const notasCurso = notas.filter((n) => n.cursoId === curso.id);
      const valores = PERIODOS.map((p) => notasCurso.find((n) => n.periodo === p)?.valor ?? null);
      const promedio = promedioPeriodos(valores);
      return { curso, valores, promedio, estado: estadoAcademico(promedio) };
    })
    .filter((fila) => fila.valores.some((v) => v !== null));
  const promedioGeneral = promedioPeriodos(filas.map((f) => f.promedio));
  return { filas, promedioGeneral };
}

export type FilaNota = ReturnType<typeof resumenNotas>["filas"][number];

/* ---------- Avisos ---------- */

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

/* ---------- Evaluaciones y calendario ---------- */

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

export type Evento = {
  ev: Evaluacion;
  curso: Curso;
  pasada: boolean;
  quien?: string; // para encargados: nombre del hijo
};

export function construirEventos(
  evaluaciones: Evaluacion[],
  cursos: Curso[],
  filtro: (curso: Curso) => boolean,
  quien?: string
): Evento[] {
  const hoy = hoyISO();
  const eventos: Evento[] = [];
  for (const ev of evaluaciones) {
    const curso = cursos.find((c) => c.id === ev.cursoId);
    if (curso && filtro(curso)) {
      eventos.push({ ev, curso, pasada: ev.fechaAplicacion < hoy, quien });
    }
  }
  return eventos;
}

/* ---------- Horarios ---------- */

export async function obtenerHorario(grupo: string): Promise<Leccion[]> {
  const id = grupo.trim();
  if (!id) return [];
  const snap = await getDoc(doc(db, "horarios", id));
  if (!snap.exists()) return [];
  return ((snap.data().lecciones as Leccion[] | undefined) ?? []).slice();
}

export async function agregarLeccion(grupo: string, leccion: Leccion) {
  const id = grupo.trim();
  const limpia: Leccion = {
    dia: leccion.dia,
    inicio: leccion.inicio,
    fin: leccion.fin,
    materia: leccion.materia.trim(),
  };
  if (leccion.aula && leccion.aula.trim()) limpia.aula = leccion.aula.trim();
  await setDoc(doc(db, "horarios", id), { grupo: id, lecciones: arrayUnion(limpia) }, { merge: true });
}

export async function quitarLeccion(grupo: string, leccion: Leccion) {
  await updateDoc(doc(db, "horarios", grupo.trim()), { lecciones: arrayRemove(leccion) });
}

/* ---------- Recursos ---------- */

export async function obtenerRecursos(): Promise<Recurso[]> {
  const snap = await getDocs(collection(db, "recursos"));
  return snap.docs
    .map((d) => ({ ...(d.data() as Recurso), id: d.id }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export const MAX_ARCHIVO_MB = 10;

export async function crearRecurso(
  cursoId: string,
  titulo: string,
  url: string,
  descripcion: string,
  autor: Usuario,
  archivo?: File | null
) {
  const datos: Omit<Recurso, "id"> = {
    cursoId,
    titulo: titulo.trim(),
    url: url.trim(),
    fecha: hoyISO(),
    publicadoPor: autor.nombre,
    publicadoPorUid: autor.uid,
  };
  if (descripcion.trim()) datos.descripcion = descripcion.trim();

  if (archivo) {
    if (archivo.size > MAX_ARCHIVO_MB * 1024 * 1024) {
      throw new Error(`El archivo supera ${MAX_ARCHIVO_MB} MB.`);
    }
    const limpio = archivo.name.replace(/[^\w.\-]+/g, "_");
    const ruta = `recursos/${cursoId}/${Date.now()}_${limpio}`;
    const referencia = ref(storage, ruta);
    await uploadBytes(referencia, archivo);
    datos.url = await getDownloadURL(referencia);
    datos.archivoNombre = archivo.name;
    datos.archivoRuta = ruta;
  }
  await addDoc(collection(db, "recursos"), datos);
}

export async function eliminarRecurso(r: Recurso) {
  if (r.archivoRuta) {
    try {
      await deleteObject(ref(storage, r.archivoRuta));
    } catch (e) {
      console.error(e); // si el archivo ya no existe, igual se quita el recurso
    }
  }
  await deleteDoc(doc(db, "recursos", r.id));
}

/* ---------- Asistencia ---------- */

export async function obtenerAsistenciaDeCursoFecha(cursoId: string, fecha: string): Promise<Asistencia[]> {
  const q = query(collection(db, "asistencia"), where("cursoId", "==", cursoId), where("fecha", "==", fecha));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as Asistencia), id: d.id }));
}

export async function obtenerAsistenciaDeEstudiante(estudianteId: string): Promise<Asistencia[]> {
  const q = query(collection(db, "asistencia"), where("estudianteId", "==", estudianteId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...(d.data() as Asistencia), id: d.id }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export async function guardarAsistencia(
  cursoId: string,
  fecha: string,
  registros: { estudianteId: string; estado: EstadoAsistencia }[]
) {
  const lote = writeBatch(db);
  for (const r of registros) {
    const id = `${r.estudianteId}_${cursoId}_${fecha}`;
    lote.set(doc(db, "asistencia", id), {
      estudianteId: r.estudianteId,
      cursoId,
      fecha,
      estado: r.estado,
    });
  }
  await lote.commit();
}

/* ---------- Mensajes ---------- */

export async function obtenerRecibidos(uid: string): Promise<Mensaje[]> {
  const snap = await getDocs(query(collection(db, "mensajes"), where("para", "==", uid)));
  return snap.docs
    .map((d) => ({ ...(d.data() as Mensaje), id: d.id }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export async function obtenerEnviados(uid: string): Promise<Mensaje[]> {
  const snap = await getDocs(query(collection(db, "mensajes"), where("de", "==", uid)));
  return snap.docs
    .map((d) => ({ ...(d.data() as Mensaje), id: d.id }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export const MAX_ADJUNTOS = 3;
export const MAX_ADJUNTO_MB = 25;

async function subirAdjuntos(uid: string, archivos: File[]): Promise<Adjunto[]> {
  const subidos: Adjunto[] = [];
  for (const [i, archivo] of archivos.entries()) {
    if (archivo.size > MAX_ADJUNTO_MB * 1024 * 1024) {
      throw new Error(`"${archivo.name}" supera ${MAX_ADJUNTO_MB} MB.`);
    }
    const limpio = archivo.name.replace(/[^\w.\-]+/g, "_");
    const ruta = `mensajes/${uid}/${Date.now()}_${i}_${limpio}`;
    const referencia = ref(storage, ruta);
    await uploadBytes(referencia, archivo);
    subidos.push({
      nombre: archivo.name,
      url: await getDownloadURL(referencia),
      ruta,
      tipo: archivo.type || "application/octet-stream",
    });
  }
  return subidos;
}

export async function enviarMensaje(
  de: Usuario,
  para: Usuario,
  asunto: string,
  texto: string,
  archivos: File[] = []
) {
  const adjuntos = archivos.length > 0 ? await subirAdjuntos(de.uid, archivos) : [];
  await addDoc(collection(db, "mensajes"), {
    ...(adjuntos.length > 0 ? { adjuntos } : {}),
    de: de.uid,
    deNombre: de.nombre,
    para: para.uid,
    paraNombre: para.nombre,
    asunto: asunto.trim(),
    texto: texto.trim(),
    fecha: new Date().toISOString(),
    leido: false,
  });
}

export async function marcarLeido(id: string) {
  await updateDoc(doc(db, "mensajes", id), { leido: true });
}

// Estudiantes y encargados solo pueden escribir al personal del colegio.
export async function obtenerDestinatarios(perfil: Usuario): Promise<Usuario[]> {
  const roles: Rol[] =
    perfil.rol === "estudiante" || perfil.rol === "encargado"
      ? ["profesor", "administrativo"]
      : ["profesor", "administrativo", "estudiante", "encargado"];
  const snap = await getDocs(query(collection(db, "usuarios"), where("rol", "in", roles)));
  return snap.docs
    .map((d) => ({ ...(d.data() as Usuario), uid: d.id }))
    .filter((u) => u.uid !== perfil.uid)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}
