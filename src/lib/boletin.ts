import type { Asistencia, Usuario } from "../types";
import type { FilaNota } from "./campus";

const AZUL: [number, number, number] = [10, 37, 80];
const ORO: [number, number, number] = [201, 154, 46];
const ETIQUETA: Record<string, string> = { aprobado: "Aprobado", reprobado: "Reprobado", pendiente: "Pendiente" };

async function imagenComoDataUrl(ruta: string): Promise<string | null> {
  try {
    const r = await fetch(ruta);
    const b = await r.blob();
    return await new Promise((res) => {
      const f = new FileReader();
      f.onload = () => res(String(f.result));
      f.onerror = () => res(null);
      f.readAsDataURL(b);
    });
  } catch {
    return null;
  }
}

export async function descargarBoletin(
  est: Usuario,
  filas: FilaNota[],
  promedioGeneral: number | null,
  asistencia: Asistencia[]
) {
  // jsPDF se carga solo cuando se pide el boletín, para no hacer pesada la app.
  const mod = await import(/* @vite-ignore */ "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/+esm");
  const JsPDF = (mod.jsPDF ?? mod.default?.jsPDF ?? mod.default) as new (o: object) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const doc = new JsPDF({ unit: "mm", format: "a4" });
  const ancho = 210;

  // Encabezado
  doc.setFillColor(...AZUL);
  doc.rect(0, 0, ancho, 38, "F");
  doc.setFillColor(...ORO);
  doc.rect(0, 38, ancho, 2, "F");
  const escudo = await imagenComoDataUrl("/img/escudo.png");
  if (escudo) doc.addImage(escudo, "PNG", 14, 6, 24, 26);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("Colegio Técnico Profesional de Acosta", 44, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("Boletín de calificaciones", 44, 25);
  doc.text("Verdad y Luz", 44, 31);

  // Datos del estudiante
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(11);
  let y = 52;
  const dato = (etiqueta: string, valor: string, x: number) => {
    doc.setFont("helvetica", "bold");
    doc.text(etiqueta, x, y);
    doc.setFont("helvetica", "normal");
    doc.text(valor, x + 24, y);
  };
  dato("Estudiante:", est.nombre, 14);
  y += 7;
  dato("Nivel:", est.nivel ? `${est.nivel}°` : "-", 14);
  dato("Grupo:", est.grupo ?? "-", 80);
  dato("Carnet:", est.uid.slice(0, 8).toUpperCase(), 130);

  // Tabla de notas
  y += 12;
  const col = { materia: 14, p1: 112, p2: 130, p3: 148, prom: 166, estado: 184 };
  doc.setFillColor(...AZUL);
  doc.rect(14, y - 6, 182, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Materia", col.materia + 2, y);
  doc.text("I", col.p1, y);
  doc.text("II", col.p2, y);
  doc.text("III", col.p3, y);
  doc.text("Prom.", col.prom, y);
  doc.text("Estado", col.estado - 4, y);
  doc.setTextColor(30, 30, 30);
  doc.setFont("helvetica", "normal");
  y += 9;
  filas.forEach((f, i) => {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    if (i % 2 === 0) {
      doc.setFillColor(242, 246, 252);
      doc.rect(14, y - 5.5, 182, 8, "F");
    }
    doc.text(f.curso.nombre.slice(0, 44), col.materia + 2, y);
    doc.text(String(f.valores[0] ?? "-"), col.p1, y);
    doc.text(String(f.valores[1] ?? "-"), col.p2, y);
    doc.text(String(f.valores[2] ?? "-"), col.p3, y);
    doc.setFont("helvetica", "bold");
    doc.text(f.promedio === null ? "-" : f.promedio.toFixed(1), col.prom, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(ETIQUETA[f.estado] ?? "", col.estado - 4, y);
    doc.setFontSize(10);
    y += 8;
  });
  if (filas.length === 0) {
    doc.text("Aún no hay notas registradas.", 16, y);
    y += 8;
  }

  // Promedio y asistencia
  y += 6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Promedio general: ${promedioGeneral === null ? "-" : promedioGeneral.toFixed(1)}`, 14, y);
  y += 8;
  const cuenta = (e: string) => asistencia.filter((a) => a.estado === e).length;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Asistencia: ${cuenta("ausente")} ausencias, ${cuenta("tardia")} tardías, ${cuenta("justificada")} justificadas.`,
    14,
    y
  );

  // Firma
  const pie = Math.max(y + 40, 245);
  doc.setDrawColor(...AZUL);
  doc.line(55, pie, 155, pie);
  doc.setFont("helvetica", "bold");
  doc.text("Dirección del colegio", ancho / 2, pie + 6, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 110);
  doc.text("Firma y sello", ancho / 2, pie + 11, { align: "center" });
  const hoy = new Date().toLocaleDateString("es-CR");
  doc.text(`Documento generado por Campus CTP Acosta el ${hoy}. Nota mínima para aprobar: 70.`, ancho / 2, 287, {
    align: "center",
  });

  const limpio = est.nombre.replace(/[^\w]+/g, "_");
  doc.save(`boletin_${limpio}.pdf`);
}
