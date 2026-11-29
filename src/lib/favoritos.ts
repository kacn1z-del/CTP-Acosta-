import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

// Favoritos guardados en la cuenta: favoritos/{uid} = { ids: [...] }
export async function cargarFavoritosNube(uid: string): Promise<string[] | null> {
  const snap = await getDoc(doc(db, "favoritos", uid));
  if (!snap.exists()) return null;
  const ids = snap.data().ids;
  return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : null;
}

export async function guardarFavoritosNube(uid: string, ids: string[]) {
  await setDoc(doc(db, "favoritos", uid), { ids });
}
