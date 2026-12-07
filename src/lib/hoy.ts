import type { Dia, Leccion } from "../types";
import type { Evento } from "./campus";
import { hoyISO } from "./campus";

export function saludoHora(): string {
  const h = new Date().getHours();
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

const DIAS_SEMANA: (Dia | null)[] = [null, "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", null];

export function leccionesDeHoy(lecciones: Leccion[]): number {
  const dia = DIAS_SEMANA[new Date().getDay()];
  return dia ? lecciones.filter((l) => l.dia === dia).length : 0;
}

function diasEntre(desdeISO: string, hastaISO: string): number {
  const a = new Date(desdeISO + "T00:00:00").getTime();
  const b = new Date(hastaISO + "T00:00:00").getTime();
  return Math.round((b - a) / 86400000);
}

export function proximaEvaluacion(eventos: Evento[]): { nombre: string; curso: string; dias: number } | null {
  const hoy = hoyISO();
  const futuras = eventos.filter((e) => !e.pasada).sort((x, y) => x.ev.fechaAplicacion.localeCompare(y.ev.fechaAplicacion));
  if (futuras.length === 0) return null;
  const e = futuras[0];
  return { nombre: e.ev.nombre, curso: e.curso.nombre, dias: diasEntre(hoy, e.ev.fechaAplicacion) };
}

export function textoDias(n: number): string {
  if (n <= 0) return "hoy";
  if (n === 1) return "mañana";
  return `en ${n} días`;
}
