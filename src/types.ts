export type Rol = "estudiante" | "profesor" | "administrativo" | "encargado" | "chofer";

export type Nivel = 7 | 8 | 9 | 10 | 11 | 12;

export type Periodo = 1 | 2 | 3;

export interface Usuario {
  uid: string;
  nombre: string;
  correo: string;
  rol: Rol;
  nivel?: Nivel;
  grupo?: string; // ej: "11-2"
  encargadoCorreo?: string;
  rutaId?: string; // solo choferes: la ruta que manejan
  fotoUrl?: string; // foto del carnet
  cumple?: string; // cumpleaños, formato MM-DD
  claveCambiada?: boolean; // true cuando la persona ya cambió la clave que le dio el colegio
}

export interface Curso {
  id: string;
  nombre: string;
  nivel: Nivel;
  grupo: string;
  profesorId: string;
  especialidadTecnica: boolean;
}

export interface Nota {
  id: string;
  estudianteId: string;
  cursoId: string;
  periodo: Periodo;
  valor: number; // de 0 a 100
}

export interface Evaluacion {
  id: string;
  cursoId: string;
  nombre: string;
  fechaAplicacion: string; // formato YYYY-MM-DD
}

export interface Aviso {
  id: string;
  titulo: string;
  texto: string;
  fecha: string; // formato YYYY-MM-DD
  niveles: Nivel[]; // lista vacía = para todos
  publicadoPor: string;
}

export type Dia = "Lunes" | "Martes" | "Miércoles" | "Jueves" | "Viernes";

export interface Leccion {
  dia: Dia;
  inicio: string; // "07:00"
  fin: string; // "07:40"
  materia: string;
  aula?: string;
}

export interface Horario {
  grupo: string;
  lecciones: Leccion[];
}

export interface Recurso {
  id: string;
  cursoId: string;
  titulo: string;
  url: string;
  descripcion?: string;
  fecha: string; // YYYY-MM-DD
  publicadoPor: string;
  publicadoPorUid: string;
  archivoNombre?: string; // si es un archivo subido
  archivoRuta?: string; // ruta en Storage, para poder borrarlo
}

export type EstadoAsistencia = "presente" | "ausente" | "tardia" | "justificada";

export interface Asistencia {
  id: string;
  estudianteId: string;
  cursoId: string;
  fecha: string; // YYYY-MM-DD
  estado: EstadoAsistencia;
}

export interface Mensaje {
  id: string;
  de: string; // uid
  deNombre: string;
  para: string; // uid
  paraNombre: string;
  asunto: string;
  texto: string;
  fecha: string; // ISO
  leido: boolean;
  adjuntos?: Adjunto[];
}

export interface Adjunto {
  nombre: string;
  url: string;
  ruta: string; // ruta en Storage
  tipo: string; // tipo MIME, ej: image/jpeg
}

export interface Ruta {
  id: string;
  nombre: string;
  empresa: string;
  placa: string;
  chofer: string;
  telefono?: string;
  recorrido?: string; // descripción de paradas y horarios
  enRecorrido?: boolean;
  ubicacion?: { lat: number; lng: number; fecha: string }; // fecha ISO de la última señal
}

/* ---------- Seguimiento estudiantil ---------- */
export type EstadoJustificacion = "pendiente" | "aprobada" | "rechazada";

export interface Justificacion {
  id: string; // `${estudianteId}_${fecha}`
  estudianteId: string;
  estudianteNombre: string;
  fecha: string; // YYYY-MM-DD de la ausencia
  motivo: string;
  detalle: string;
  adjuntoUrl?: string;
  adjuntoNombre?: string;
  estado: EstadoJustificacion;
  enviadaPor: string; // nombre de quien la envió
  enviadaPorUid: string;
  creadoEn: string; // ISO
  resueltaPor?: string;
  respuesta?: string;
}

export interface AlertaTemprana {
  id: string;
  estudianteId: string;
  estudianteNombre: string;
  encargadoCorreo: string;
  tipo: "ausencias" | "tardias" | "notas";
  texto: string;
  fecha: string; // ISO
  leida: boolean;
}

export interface RegistroPorteria {
  id: string;
  estudianteId: string;
  nombre: string;
  nivel?: number;
  grupo?: string;
  tipo: "entrada" | "salida";
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:MM
  registradoPor: string;
}

export type TipoIncidencia = "positiva" | "leve" | "grave" | "nota";

export interface Incidencia {
  id: string;
  estudianteId: string;
  estudianteNombre: string;
  tipo: TipoIncidencia;
  texto: string;
  fecha: string; // YYYY-MM-DD
  autorUid: string;
  autorNombre: string;
}

/* ---------- Tareas, comedor, citas, encuestas y logros ---------- */
export interface Tarea {
  id: string;
  cursoId: string;
  cursoNombre: string;
  titulo: string;
  descripcion: string;
  fechaEntrega: string; // YYYY-MM-DD
  creadaPor: string;
  creadaPorUid: string;
  creadoEn: string;
}

export type EstadoCita = "pendiente" | "confirmada" | "rechazada" | "cancelada";

export interface Cita {
  id: string;
  solicitanteUid: string;
  solicitanteNombre: string;
  conUid: string;
  conNombre: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:MM
  motivo: string;
  estado: EstadoCita;
  respuesta?: string;
  creadoEn: string;
}

export interface Encuesta {
  id: string;
  pregunta: string;
  opciones: string[];
  activa: boolean;
  creadaPor: string;
  creadoEn: string;
}

export interface Reconocimiento {
  id: string;
  estudianteId: string;
  estudianteNombre: string;
  insignia: string;
  texto: string;
  otorgadoPor: string;
  fecha: string; // YYYY-MM-DD
}
