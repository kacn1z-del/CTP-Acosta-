import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import { DOMINIOS_INSTITUCIONALES, CORREOS_DE_PRUEBA } from "../config";

export const MENSAJE_CORREO_NO_INSTITUCIONAL = "Debes iniciar sesión con tu correo institucional.";

export function esCorreoInstitucional(correo: string | null | undefined): boolean {
  if (!correo) return false;
  const minuscula = correo.toLowerCase();
  if (CORREOS_DE_PRUEBA.includes(minuscula)) return true;
  const dominio = minuscula.split("@")[1];
  return !!dominio && DOMINIOS_INSTITUCIONALES.includes(dominio);
}

function codigoDeError(e: unknown): string {
  return typeof e === "object" && e !== null && "code" in e ? String((e as { code: unknown }).code) : "";
}

// Primero intenta con ventana emergente. Si el navegador la bloquea
// (común en iPhone), pasa a redirección. Al volver de la redirección,
// la validación del correo la hace App.tsx al detectar la sesión.
export async function iniciarSesion(): Promise<void> {
  try {
    const credencial = await signInWithPopup(auth, googleProvider);
    if (!esCorreoInstitucional(credencial.user.email)) {
      await signOut(auth);
      throw new Error(MENSAJE_CORREO_NO_INSTITUCIONAL);
    }
  } catch (e) {
    const codigo = codigoDeError(e);
    if (codigo === "auth/popup-blocked" || codigo === "auth/operation-not-supported-in-this-environment") {
      await signInWithRedirect(auth, googleProvider);
      return;
    }
    // La persona cerró la ventana: no es un error que mostrar.
    if (codigo === "auth/popup-closed-by-user" || codigo === "auth/cancelled-popup-request") return;
    throw e;
  }
}

// Se llama al cargar la app para recoger errores de una redirección.
export async function revisarRedireccion(): Promise<void> {
  await getRedirectResult(auth);
}

export function cerrarSesion(): Promise<void> {
  return signOut(auth);
}

export function escucharSesion(callback: (usuario: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
