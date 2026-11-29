import { useCallback, useEffect, useState } from "react";

// Avisos nuevos: se recuerdan en este dispositivo los avisos que la persona ya vio.
function leer(uid: string): string[] | null {
  try {
    const g = localStorage.getItem(`ctp:vistos:${uid}`);
    if (!g) return null;
    const l = JSON.parse(g);
    return Array.isArray(l) ? l : null;
  } catch {
    return null;
  }
}

function guardar(uid: string, ids: string[]) {
  try {
    localStorage.setItem(`ctp:vistos:${uid}`, JSON.stringify(ids));
  } catch {
    // sin almacenamiento: el contador se reinicia al recargar
  }
}

export function useAvisosNuevos(uid: string, avisos: { id: string }[], listo: boolean) {
  const [vistos, setVistos] = useState<string[]>(() => leer(uid) ?? []);

  // La primera vez en este dispositivo no se marca todo como "nuevo".
  useEffect(() => {
    if (!listo) return;
    if (leer(uid) === null) {
      const ids = avisos.map((a) => a.id);
      guardar(uid, ids);
      setVistos(ids);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, uid]);

  const marcarVistos = useCallback(() => {
    const ids = Array.from(new Set([...vistos, ...avisos.map((a) => a.id)]));
    if (ids.length === vistos.length) return;
    guardar(uid, ids);
    setVistos(ids);
  }, [vistos, avisos, uid]);

  const nuevos = listo ? avisos.filter((a) => !vistos.includes(a.id)).length : 0;
  return { nuevos, marcarVistos };
}
