import { useCallback, useEffect, useState } from "react";

// Modo oscuro: se guarda en el teléfono. Si la persona nunca lo eligió, sigue el modo del sistema.
const CLAVE = "tema";

function leer(): boolean {
  try {
    const g = localStorage.getItem(CLAVE);
    if (g === "oscuro") return true;
    if (g === "claro") return false;
  } catch {
    /* sin almacenamiento */
  }
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
}

export function aplicarTema(oscuro: boolean) {
  document.documentElement.classList.toggle("oscuro", oscuro);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", oscuro ? "#0f1623" : "#1d3a8a");
}

export function useTema() {
  const [oscuro, setOscuro] = useState(leer);

  useEffect(() => {
    aplicarTema(oscuro);
  }, [oscuro]);

  const alternar = useCallback(() => {
    setOscuro((v) => {
      const nuevo = !v;
      try {
        localStorage.setItem(CLAVE, nuevo ? "oscuro" : "claro");
      } catch {
        /* sin almacenamiento */
      }
      return nuevo;
    });
  }, []);

  return { oscuro, alternar };
}
