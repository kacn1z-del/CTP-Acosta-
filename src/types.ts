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
