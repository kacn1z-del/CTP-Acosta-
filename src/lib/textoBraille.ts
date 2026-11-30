import type { Asistencia, Curso, Dia, Leccion } from "../types";
import type { Evento, FilaNota } from "./campus";

const DIAS: Dia[] = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

function ordenarLecciones(lecciones: Leccion[]): Leccion[] {
  return lecciones.slice().sort((a, b) => a.inicio.localeCompare(b.inicio));
}

// Textos en español para imprimir en braille (.brf). Se escriben en frases sencillas y sin símbolos raros.

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre",
];

export function fechaEnLetras(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  if (!a || !m || !d) return iso;
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

const ESTADO_NOTA: Record<string, string> = { aprobado: "Aprobado", reprobado: "Reprobado", pendiente: "Pendiente" };
const ESTADO_ASIS: Record<string, string> = {
  presente: "Presente", ausente: "Ausente", tardia: "Tardía", justificada: "Justificada",
};

export function textoNotas(filas: FilaNota[], promedioGeneral: number | null): string {
  const l: string[] = ["Notas", ""];
  l.push(`Promedio general: ${promedioGeneral === null ? "sin nota" : promedioGeneral.toFixed(1)}`, "");
  for (const f of filas) {
    l.push(f.curso.nombre);
    ["I", "II", "III"].forEach((p, i) => l.push(`Periodo ${p}: ${f.valores[i] ?? "sin nota"}`));
    l.push(`Promedio: ${f.promedio === null ? "sin nota" : f.promedio.toFixed(1)}. ${ESTADO_NOTA[f.estado] ?? ""}`, "");
  }
  return l.join("\n");
}

export function textoHorario(lecciones: Leccion[], grupo?: string): string {
  const l: string[] = [grupo ? `Horario del grupo ${grupo}` : "Horario", ""];
  for (const dia of DIAS) {
    const delDia = ordenarLecciones(lecciones).filter((x) => x.dia === dia);
    if (delDia.length === 0) continue;
    l.push(dia);
    for (const x of delDia) l.push(`${x.inicio} a ${x.fin}: ${x.materia}${x.aula ? `, aula ${x.aula}` : ""}`);
    l.push("");
  }
  return l.join("\n");
}

export function textoCalendario(eventos: Evento[]): string {
  const orden = eventos.slice().sort((a, b) => (a.ev.fechaAplicacion < b.ev.fechaAplicacion ? -1 : 1));
  const l: string[] = ["Calendario de evaluaciones", ""];
  const linea = (x: Evento) =>
    `${fechaEnLetras(x.ev.fechaAplicacion)}: ${x.ev.nombre}, ${x.curso.nombre}${x.quien ? `, ${x.quien}` : ""}`;
  const prox = orden.filter((x) => !x.pasada);
  const pas = orden.filter((x) => x.pasada).reverse();
  if (prox.length) l.push("Próximas", ...prox.map(linea), "");
  if (pas.length) l.push("Anteriores", ...pas.map(linea), "");
  return l.join("\n");
}

export function textoAsistencia(registros: Asistencia[], cursos: Curso[]): string {
  const cuenta = (e: string) => registros.filter((r) => r.estado === e).length;
  const l: string[] = [
    "Asistencia", "",
    `Presente: ${cuenta("presente")}`, `Ausente: ${cuenta("ausente")}`,
    `Tardía: ${cuenta("tardia")}`, `Justificada: ${cuenta("justificada")}`, "",
    "Ausencias y tardías",
  ];
  for (const r of registros.filter((x) => x.estado !== "presente")) {
    const c = cursos.find((x) => x.id === r.cursoId);
    l.push(`${fechaEnLetras(r.fecha)}: ${c ? c.nombre : "Curso"}, ${ESTADO_ASIS[r.estado]}`);
  }
  return l.join("\n");
}
