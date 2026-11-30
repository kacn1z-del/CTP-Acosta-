import { addDoc, collection, deleteDoc, doc, setDoc } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "./firebase";
import type { Nivel, Periodo, Rol } from "../types";
import type { Preregistro } from "./datos";

type DatosPreregistro = {
  nombre: string;
  rol: Rol;
  nivel?: Nivel;
  grupo?: string;
  encargadoCorreo?: string;
  rutaId?: string;
};

export async function guardarPreregistro(
  correo: string,
  nombre: string,
  rol: Rol,
  nivel?: Nivel,
  grupo?: string,
  encargadoCorreo?: string,
  rutaId?: string
) {
  const id = correo.trim().toLowerCase();
  const datos: DatosPreregistro = { nombre: nombre.trim(), rol };
  if (nivel !== undefined) datos.nivel = nivel;
  if (grupo && grupo.trim()) datos.grupo = grupo.trim();
  if (encargadoCorreo && encargadoCorreo.trim()) datos.encargadoCorreo = encargadoCorreo.trim().toLowerCase();
  if (rutaId) datos.rutaId = rutaId;
  await setDoc(doc(db, "preregistros", id), datos);
}

export async function eliminarPreregistro(correo: string) {
  await deleteDoc(doc(db, "preregistros", correo.trim().toLowerCase()));
}

export async function crearCurso(
  nombre: string,
  nivel: Nivel,
  grupo: string,
  profesorId: string,
  especialidadTecnica: boolean
) {
  await addDoc(collection(db, "cursos"), {
    nombre: nombre.trim(),
    nivel,
    grupo: grupo.trim(),
    profesorId,
    especialidadTecnica,
  });
}

// El ID es fijo, así guardar otra vez la misma nota la reemplaza.
export async function guardarNota(estudianteId: string, cursoId: string, periodo: Periodo, valor: number) {
  const id = `${estudianteId}_${cursoId}_${periodo}`;
  await setDoc(doc(db, "notas", id), { estudianteId, cursoId, periodo, valor });
}

// Lo usa la app en el primer ingreso de una persona preregistrada.
export async function activarPreregistro(user: User, pre: Preregistro) {
  const datos: {
    nombre: string;
    correo: string;
    rol: Rol;
    nivel?: Nivel;
    grupo?: string;
    encargadoCorreo?: string;
    rutaId?: string;
  } = {
    nombre: pre.nombre || user.displayName || "Usuario",
    correo: (user.email ?? "").toLowerCase(),
    rol: pre.rol,
  };
  if (pre.nivel !== undefined) datos.nivel = pre.nivel;
  if (pre.grupo) datos.grupo = pre.grupo;
  if (pre.encargadoCorreo) datos.encargadoCorreo = pre.encargadoCorreo;
  if (pre.rutaId) datos.rutaId = pre.rutaId;
  await setDoc(doc(db, "usuarios", user.uid), datos);
}
