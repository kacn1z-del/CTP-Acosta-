import { onDocumentCreated, onDocumentUpdated, onDocumentWritten } from "firebase-functions/v2/firestore";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

initializeApp();
const db = getFirestore();

// Envía una notificación a todos los teléfonos registrados de las personas indicadas.
async function enviarA(uids: string[], titulo: string, texto: string, url = "/") {
  const tokens: { token: string; ref: FirebaseFirestore.DocumentReference }[] = [];
  for (const uid of uids) {
    const snap = await db.collection("usuarios").doc(uid).collection("tokens").get();
    snap.forEach((d) => tokens.push({ token: d.id, ref: d.ref }));
  }
  if (tokens.length === 0) return;

  for (let i = 0; i < tokens.length; i += 500) {
    const lote = tokens.slice(i, i + 500);
    const r = await getMessaging().sendEachForMulticast({
      tokens: lote.map((x) => x.token),
      notification: { title: titulo, body: texto.slice(0, 180) },
      webpush: { fcmOptions: { link: url }, notification: { icon: "/icons/icon-192.png" } },
    });
    // Se borran los teléfonos que ya no existen.
    await Promise.all(
      r.responses.map((resp, k) => {
        const code = resp.error?.code ?? "";
        if (!resp.success && (code.includes("registration-token-not-registered") || code.includes("invalid-argument"))) {
          return lote[k].ref.delete();
        }
        return Promise.resolve();
      })
    );
  }
}

// Aviso nuevo -> estudiantes del nivel (o todos), sus encargados y el personal.
export const notificarAviso = onDocumentCreated({ document: "avisos/{avisoId}", region: "us-central1" }, async (event) => {
  const aviso = event.data?.data();
  if (!aviso) return;
  const niveles: number[] = aviso.niveles ?? [];
  const todos = niveles.length === 0;

  const usuarios = await db.collection("usuarios").get();
  const hijosPorEncargado = new Set<string>();
  const uids = new Set<string>();

  usuarios.forEach((d) => {
    const u = d.data();
    if (u.rol === "estudiante") {
      if (todos || (u.nivel && niveles.includes(u.nivel))) {
        uids.add(d.id);
        if (u.encargadoCorreo) hijosPorEncargado.add(String(u.encargadoCorreo).toLowerCase());
      }
    } else if (u.rol === "profesor" || u.rol === "administrativo") {
      uids.add(d.id);
    }
  });
  usuarios.forEach((d) => {
    const u = d.data();
    if (u.rol === "encargado" && hijosPorEncargado.has(String(u.correo ?? "").toLowerCase())) uids.add(d.id);
  });

  await enviarA([...uids], `Aviso: ${aviso.titulo}`, aviso.texto ?? "");
});

// Mensaje nuevo -> a quien lo recibe.
export const notificarMensaje = onDocumentCreated({ document: "mensajes/{mensajeId}", region: "us-central1" }, async (event) => {
  const m = event.data?.data();
  if (!m || !m.para) return;
  await enviarA([m.para], `Mensaje de ${m.deNombre ?? "alguien"}`, m.asunto ? `${m.asunto}: ${m.texto ?? ""}` : m.texto ?? "");
});

// El correo con Resend quedó guardado en functions/src/correo.ts (desactivado). Para usarlo, ver ese archivo.

/* ---------- Alerta temprana automática ---------- */
const NOTA_MINIMA = 70;
const AUSENCIAS_ALERTA = 3;
const TARDIAS_ALERTA = 5;

function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Crea la alerta una sola vez (el id es fijo); si ya existía, no hace nada.
async function crearAlerta(id: string, estudianteId: string, tipo: string, texto: string) {
  const est = await db.collection("usuarios").doc(estudianteId).get();
  const e = est.data();
  const correo = String(e?.encargadoCorreo ?? "").toLowerCase();
  if (!e || !correo) return;
  try {
    await db.collection("alertas").doc(id).create({
      estudianteId,
      estudianteNombre: e.nombre ?? "",
      encargadoCorreo: correo,
      tipo,
      texto: `${e.nombre}: ${texto}`,
      fecha: new Date().toISOString(),
      leida: false,
    });
  } catch {
    // ya existía
  }
}

async function uidsEncargado(correo: string): Promise<string[]> {
  const enc = await db.collection("usuarios").where("rol", "==", "encargado").get();
  return enc.docs.filter((d) => String(d.data().correo ?? "").toLowerCase() === String(correo).toLowerCase()).map((d) => d.id);
}

// Cada vez que se guarda la asistencia, se revisan los últimos 30 días del estudiante.
export const alertaAsistencia = onDocumentWritten({ document: "asistencia/{id}", region: "us-central1" }, async (event) => {
  const nuevo = event.data?.after?.data();
  if (!nuevo || (nuevo.estado !== "ausente" && nuevo.estado !== "tardia")) return;
  const desde = new Date();
  desde.setDate(desde.getDate() - 30);
  const snap = await db.collection("asistencia").where("estudianteId", "==", nuevo.estudianteId).get();
  const del = snap.docs.map((d) => d.data()).filter((x) => x.fecha >= iso(desde));
  const aus = del.filter((x) => x.estado === "ausente").length;
  const tar = del.filter((x) => x.estado === "tardia").length;
  const mes = iso(new Date()).slice(0, 7);
  if (nuevo.estado === "ausente" && aus >= AUSENCIAS_ALERTA) {
    await crearAlerta(`${nuevo.estudianteId}_aus_${mes}`, nuevo.estudianteId, "ausencias", `${aus} ausencias en los últimos 30 días.`);
  }
  if (nuevo.estado === "tardia" && tar >= TARDIAS_ALERTA) {
    await crearAlerta(`${nuevo.estudianteId}_tar_${mes}`, nuevo.estudianteId, "tardias", `${tar} llegadas tardías en los últimos 30 días.`);
  }
});

// Nota baja -> aviso al encargado.
export const alertaNota = onDocumentWritten({ document: "notas/{id}", region: "us-central1" }, async (event) => {
  const n = event.data?.after?.data();
  if (!n || typeof n.valor !== "number" || n.valor >= NOTA_MINIMA) return;
  const curso = await db.collection("cursos").doc(n.cursoId).get();
  const nombre = curso.data()?.nombre ?? "un curso";
  await crearAlerta(
    `${n.estudianteId}_nota_${n.cursoId}_${n.periodo}`,
    n.estudianteId,
    "notas",
    `nota ${n.valor} en ${nombre}, período ${n.periodo} (mínimo ${NOTA_MINIMA}).`
  );
});

// Alerta nueva -> notificación al encargado.
export const notificarAlerta = onDocumentCreated({ document: "alertas/{id}", region: "us-central1" }, async (event) => {
  const a = event.data?.data();
  if (!a?.encargadoCorreo) return;
  const uids = await uidsEncargado(a.encargadoCorreo);
  await enviarA(uids, "Alerta del colegio", a.texto ?? "");
});

// Entrada o salida del colegio -> notificación al encargado.
export const notificarPorteria = onDocumentCreated({ document: "porteria/{id}", region: "us-central1" }, async (event) => {
  const p = event.data?.data();
  if (!p) return;
  const est = await db.collection("usuarios").doc(p.estudianteId).get();
  const correo = String(est.data()?.encargadoCorreo ?? "").toLowerCase();
  if (!correo) return;
  const uids = await uidsEncargado(correo);
  await enviarA(uids, p.tipo === "entrada" ? "Entrada al colegio" : "Salida del colegio", `${p.nombre} · ${p.hora}`);
});

/* ---------- Tareas, citas y reconocimientos ---------- */
// Tarea nueva -> estudiantes del curso y sus encargados.
export const notificarTarea = onDocumentCreated({ document: "tareas/{id}", region: "us-central1" }, async (event) => {
  const t = event.data?.data();
  if (!t) return;
  const curso = (await db.collection("cursos").doc(t.cursoId).get()).data();
  if (!curso) return;
  const usuarios = await db.collection("usuarios").get();
  const uids: string[] = [];
  const correos = new Set<string>();
  usuarios.forEach((d) => {
    const u = d.data();
    if (u.rol !== "estudiante") return;
    const coincide = curso.grupo ? u.grupo === curso.grupo : u.nivel === curso.nivel;
    if (coincide) {
      uids.push(d.id);
      if (u.encargadoCorreo) correos.add(String(u.encargadoCorreo).toLowerCase());
    }
  });
  usuarios.forEach((d) => {
    const u = d.data();
    if (u.rol === "encargado" && correos.has(String(u.correo ?? "").toLowerCase())) uids.push(d.id);
  });
  const [a, m, dia] = String(t.fechaEntrega).split("-");
  await enviarA(uids, `Tarea nueva: ${t.cursoNombre}`, `${t.titulo} · entrega ${dia}/${m}/${a}`);
});

// Cita nueva -> a la persona del colegio.
export const notificarCita = onDocumentCreated({ document: "citas/{id}", region: "us-central1" }, async (event) => {
  const c = event.data?.data();
  if (!c) return;
  await enviarA([c.conUid], "Solicitud de cita", `${c.solicitanteNombre} · ${c.fecha} ${c.hora}`);
});

// Cita confirmada o rechazada -> a quien la pidió.
export const notificarRespuestaCita = onDocumentUpdated({ document: "citas/{id}", region: "us-central1" }, async (event) => {
  const antes = event.data?.before.data();
  const c = event.data?.after.data();
  if (!c || !antes || antes.estado === c.estado) return;
  if (c.estado === "confirmada" || c.estado === "rechazada") {
    await enviarA([c.solicitanteUid], `Cita ${c.estado === "confirmada" ? "confirmada" : "rechazada"}`, `${c.conNombre} · ${c.fecha} ${c.hora}`);
  } else if (c.estado === "cancelada") {
    await enviarA([c.conUid], "Cita cancelada", `${c.solicitanteNombre} · ${c.fecha} ${c.hora}`);
  }
});

// Reconocimiento -> al estudiante y a su encargado.
export const notificarReconocimiento = onDocumentCreated({ document: "reconocimientos/{id}", region: "us-central1" }, async (event) => {
  const r = event.data?.data();
  if (!r) return;
  const est = (await db.collection("usuarios").doc(r.estudianteId).get()).data();
  const uids = [r.estudianteId];
  if (est?.encargadoCorreo) uids.push(...(await uidsEncargado(est.encargadoCorreo)));
  await enviarA(uids, "¡Nuevo reconocimiento!", `${r.estudianteNombre} recibió una insignia.`);
});
