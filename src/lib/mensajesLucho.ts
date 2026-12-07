// Mensajes positivos de Lucho: uno distinto cada día (rota por el día del año).
const MENSAJES = [
  "¡Pura vida! Hoy es un buen día para aprender algo nuevo.",
  "Despacio pero seguro: cada paso cuenta.",
  "Tú puedes con esto. ¡Yo creo en ti!",
  "Equivocarse también es aprender. ¡Sigue intentando!",
  "Hoy sonríele a alguien: puede cambiarle el día.",
  "Pregunta sin miedo: las mejores ideas nacen de las dudas.",
  "Un poquito cada día te lleva muy lejos.",
  "Eres más capaz de lo que imaginas.",
  "Respira hondo. Lo estás haciendo mejor de lo que crees.",
  "Verdad y Luz: que hoy tu esfuerzo brille.",
  "Ayudar a un compañero también es aprender.",
  "Cada mañana es una nueva oportunidad.",
  "Tu esfuerzo de hoy es tu orgullo de mañana.",
  "Descansar también es parte de aprender. ¡Cuida tu energía!",
  "Las cosas buenas llegan a quienes no se rinden.",
  "Hoy da las gracias por algo, aunque sea pequeño.",
  "Un error no te define; lo que haces después, sí.",
  "Tus sueños son grandes y tú también.",
  "Aprender juntos es mejor. ¡Compártelo!",
  "Mantén la calma: un problema a la vez.",
  "Hoy es buen día para ser amable.",
  "Celebra tus avances, por pequeños que sean.",
  "Nadie nace sabiendo. ¡Tú vas muy bien!",
  "Confía en tu proceso, vas por buen camino.",
  "Tu voz importa. Anímate a participar.",
  "Hoy puedes ser el motivo de alegría de alguien.",
  "La constancia vence al talento cuando el talento no se esfuerza.",
  "Come bien, toma agua y ¡a darle con ganas!",
  "Los retos son escalones, no paredes.",
  "Cuida a tus compañeros y a tu colegio: es de todos.",
  "Hoy es un gran día para empezar eso que has dejado para después.",
  "Estoy orgulloso de que estés aquí. ¡Sigue adelante!",
  "Si hoy cuesta, mañana será más fácil.",
  "Tu actitud es tu mejor herramienta.",
  "El respeto abre todas las puertas.",
  "Aprende algo hoy que tu yo del futuro te agradezca.",
  "Tómate un momento para ti: te lo mereces.",
  "Con paciencia y ganas, todo se logra.",
  "Cada persona brilla a su manera. ¡Deja brillar la tuya!",
  "Hoy, intenta una vez más. Esa vez puede ser la buena.",
  "Escuchar con atención también es una gran habilidad.",
  "Sé el cambio positivo que quieres ver en el cole.",
  "La curiosidad es tu superpoder.",
  "Tropezar no es caer. ¡Levántate y sigue!",
  "Eres parte de una gran comunidad. ¡No estás solo!",
  "Hoy el mundo necesita justo lo que tú sabes hacer.",
  "Haz lo mejor que puedas y deja el resto en paz.",
  "Pide ayuda cuando la necesites: es de valientes.",
  "Un día a la vez, una meta a la vez.",
  "¡Qué bueno verte! Hoy va a salir bien.",
  "Tus ganas valen más que cualquier nota.",
  "Hoy conversa con alguien nuevo: puede nacer una amistad.",
  "Lo difícil de hoy será tu fuerza de mañana.",
  "Cuida tus palabras: pueden alegrar o doler.",
  "Mira lo lejos que has llegado. ¡Felicidades!",
  "Con orden y calma, las tareas se hacen más livianas.",
  "Hoy es un día lleno de posibilidades.",
  "La mejor versión de ti se construye con pequeños hábitos.",
  "Agradece a quienes te ayudan a aprender.",
  "¡Ánimo! Lo que siembras hoy lo cosechas mañana.",
  "Ser tú mismo es suficiente. ¡Pura vida!",
];

export function mensajeDelDia(fecha: Date = new Date()): string {
  const inicio = new Date(fecha.getFullYear(), 0, 0);
  const dia = Math.floor((fecha.getTime() - inicio.getTime()) / 86400000);
  return MENSAJES[dia % MENSAJES.length];
}

// Clave del día en hora local (para saber si ya se mostró hoy).
export function claveDia(fecha: Date = new Date()): string {
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${m}-${d}`;
}

// Fechas especiales de Costa Rica (mes-día).
const FECHAS: Record<string, string> = {
  "01-01": "¡Feliz año nuevo! Que este año esté lleno de aprendizaje y alegrías.",
  "03-08": "Hoy es el Día Internacional de la Mujer. ¡Gracias por todo lo que aportan!",
  "04-11": "Hoy recordamos a Juan Santamaría: un héroe de Costa Rica. ¡Pura vida!",
  "04-22": "¡Feliz Día de la Tierra! Cuidemos nuestro planeta, empezando por el colegio.",
  "05-01": "Hoy es el Día del Trabajo. ¡Gracias a quienes trabajan por nuestro país!",
  "06-05": "Hoy es el Día del Ambiente. ¡Reciclar también es aprender!",
  "07-25": "¡Feliz Anexión del Partido de Nicoya a Costa Rica! Viva Guanacaste.",
  "08-02": "Hoy es el Día de la Virgen de los Ángeles. ¡Feliz día de la patrona de Costa Rica!",
  "08-15": "¡Feliz Día de la Madre! Hoy dale un abrazo a mamá.",
  "09-15": "¡Feliz Día de la Independencia! Verdad y Luz para Costa Rica.",
  "10-31": "¡Feliz Día de la Mascarada! Disfruta nuestras tradiciones.",
  "12-01": "Hoy celebramos la abolición del ejército: Costa Rica eligió la paz y la educación.",
  "12-25": "¡Feliz Navidad! Que la paz y el cariño te acompañen.",
  "12-31": "Último día del año: mira cuánto has crecido. ¡Gracias por tu esfuerzo!",
};

function mmdd(f: Date): string {
  return `${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
}

// Mensaje especial del día (cumpleaños o fecha especial). Si no hay, devuelve null.
export function mensajeEspecial(nombre: string, cumple?: string, fecha: Date = new Date()): string | null {
  const hoy = mmdd(fecha);
  const primero = nombre.trim().split(/\s+/)[0] ?? "";
  if (cumple && cumple === hoy) return `¡Feliz cumpleaños, ${primero}! Todo el CTP te manda un abrazo grande.`;
  return FECHAS[hoy] ?? null;
}

// El cumpleaños también se guarda en el teléfono, por si el perfil tarda en actualizarse.
export function cumpleLocal(): string | undefined {
  try {
    return localStorage.getItem("ctp:cumple") || undefined;
  } catch {
    return undefined;
  }
}
export function guardarCumpleLocal(valor: string) {
  try {
    localStorage.setItem("ctp:cumple", valor);
  } catch {
    /* sin almacenamiento */
  }
}
