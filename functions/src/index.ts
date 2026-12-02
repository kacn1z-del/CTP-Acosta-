import { onDocumentCreated } from "firebase-functions/v2/firestore";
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
