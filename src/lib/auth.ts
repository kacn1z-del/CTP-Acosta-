import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  updatePassword,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { auth } from "./firebase";
import { CLAVE_ESTANDAR } from "../config";

function codigoDeError(e: unknown): string {
  return typeof e === "object" && e !== null && "code" in e ? String((e as { code: unknown }).code) : "";
}

const MENSAJE_INCORRECTO = "Usuario o contraseña incorrectos.";

// Ingreso temporal con clave estándar.
// 1) Si la persona ya tiene cuenta, entra con su contraseña.
// 2) Si no tiene cuenta y escribe la clave estándar, se le crea la cuenta.
//    Después, App.tsx le asigna el rol según el preregistro hecho en Administración.
export async function iniciarSesion(usuario: string, clave: string): Promise<void> {
  const correo = usuario.trim().toLowerCase();
  if (!correo.includes("@")) throw new Error("Escribe tu correo.");
  if (!clave) throw new Error("Escribe tu contraseña.");

  try {
    await signInWithEmailAndPassword(auth, correo, clave);
    return;
  } catch (e) {
    const codigo = codigoDeError(e);

    if (codigo === "auth/operation-not-allowed") {
      throw new Error("Falta activar 'Correo y contraseña' en Firebase (Authentication > Método de acceso).");
    }
    if (codigo === "auth/too-many-requests") {
      throw new Error("Demasiados intentos. Espera unos minutos e inténtalo de nuevo.");
    }
    if (codigo === "auth/invalid-email") {
      throw new Error("El correo no es válido.");
    }

    const noExisteOClaveMala =
      codigo === "auth/user-not-found" ||
      codigo === "auth/invalid-credential" ||
      codigo === "auth/wrong-password";
    if (!noExisteOClaveMala) throw e;
  }

  // No pudo entrar: solo se crea la cuenta si usó la clave estándar.
  if (clave !== CLAVE_ESTANDAR) throw new Error(MENSAJE_INCORRECTO);

  try {
    await createUserWithEmailAndPassword(auth, correo, clave);
  } catch (e) {
    const codigo = codigoDeError(e);
    // La cuenta ya existía con otra contraseña.
    if (codigo === "auth/email-already-in-use") throw new Error(MENSAJE_INCORRECTO);
    if (codigo === "auth/weak-password") {
      throw new Error("La clave estándar es muy corta: Firebase pide al menos 6 caracteres.");
    }
    throw e;
  }
}

// Cambia la contraseña de la persona que tiene la sesión abierta.
export async function cambiarClave(actual: string, nueva: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error("No hay una sesión activa.");
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, actual));
    await updatePassword(user, nueva);
  } catch (e) {
    const codigo = codigoDeError(e);
    if (codigo === "auth/invalid-credential" || codigo === "auth/wrong-password") {
      throw new Error("La contraseña actual no es correcta.");
    }
    if (codigo === "auth/weak-password") throw new Error("La nueva contraseña debe tener al menos 6 caracteres.");
    if (codigo === "auth/too-many-requests") throw new Error("Demasiados intentos. Espera unos minutos.");
    throw e;
  }
}

export function cerrarSesion(): Promise<void> {
  return signOut(auth);
}

export function escucharSesion(callback: (usuario: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
