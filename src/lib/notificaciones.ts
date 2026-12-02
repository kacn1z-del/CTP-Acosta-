import { deleteDoc, doc, setDoc } from "firebase/firestore";
import { deleteToken, getMessaging, getToken, isSupported } from "firebase/messaging";
import { app, db } from "./firebase";

const VAPID = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined;
const CLAVE_TOKEN = "fcm_token";

export type EstadoNotif = "no-soportado" | "instalar" | "bloqueado" | "inactivo" | "activo" | "sin-configurar";

function esIphone(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}
function esAppInstalada(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export async function estadoNotificaciones(): Promise<EstadoNotif> {
  if (!VAPID) return "sin-configurar";
  // En iPhone solo funcionan si la app está añadida a la pantalla de inicio.
  if (esIphone() && !esAppInstalada()) return "instalar";
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !(await isSupported())) return "no-soportado";
  if (Notification.permission === "denied") return "bloqueado";
  let token: string | null = null;
  try {
    token = localStorage.getItem(CLAVE_TOKEN);
  } catch {
    /* sin almacenamiento */
  }
  return Notification.permission === "granted" && token ? "activo" : "inactivo";
}

export async function activarNotificaciones(uid: string): Promise<void> {
  if (!VAPID) throw new Error("Faltan las claves de notificaciones en la configuración.");
  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") throw new Error("No diste permiso para las notificaciones.");

  const e = import.meta.env;
  const consulta = new URLSearchParams({
    apiKey: e.VITE_FIREBASE_API_KEY ?? "",
    projectId: e.VITE_FIREBASE_PROJECT_ID ?? "",
    appId: e.VITE_FIREBASE_APP_ID ?? "",
    messagingSenderId: e.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
  });
  const registro = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${consulta}`, {
    scope: "/firebase-cloud-messaging-push-scope",
  });
  await navigator.serviceWorker.ready;

  const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: registro });
  if (!token) throw new Error("No se pudo activar en este teléfono.");
  await setDoc(doc(db, "usuarios", uid, "tokens", token), {
    token,
    creado: new Date().toISOString(),
    plataforma: esIphone() ? "iphone" : /Android/.test(navigator.userAgent) ? "android" : "otro",
  });
  try {
    localStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    /* sin almacenamiento */
  }
}

export async function desactivarNotificaciones(uid: string): Promise<void> {
  let token: string | null = null;
  try {
    token = localStorage.getItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_TOKEN);
  } catch {
    /* sin almacenamiento */
  }
  if (token) await deleteDoc(doc(db, "usuarios", uid, "tokens", token)).catch(() => {});
  await deleteToken(getMessaging(app)).catch(() => {});
}
