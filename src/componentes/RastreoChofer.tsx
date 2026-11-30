import { useEffect, useRef, useState } from "react";
import type { Ruta } from "../types";
import { detenerRecorrido, publicarUbicacion } from "../lib/rutas";
import { useIdioma } from "../lib/idiomas";

const INTERVALO_MS = 5000;

type CandadoPantalla = { release: () => Promise<void> };

export default function RastreoChofer({ ruta }: { ruta: Ruta }) {
  const { t } = useIdioma();
  const [activo, setActivo] = useState(false);
  const [ultimoEnvio, setUltimoEnvio] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const idVigilancia = useRef<number | null>(null);
  const candado = useRef<CandadoPantalla | null>(null);
  const ultimo = useRef(0);

  async function pedirCandado() {
    try {
      const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<CandadoPantalla> } };
      candado.current = (await nav.wakeLock?.request("screen")) ?? null;
    } catch {
      // si el teléfono no lo permite, hay que dejar la pantalla encendida a mano
    }
  }

  function limpiar() {
    if (idVigilancia.current !== null) {
      navigator.geolocation.clearWatch(idVigilancia.current);
      idVigilancia.current = null;
    }
    candado.current?.release().catch(() => {});
    candado.current = null;
  }

  // El candado de pantalla se pierde al cambiar de app: se vuelve a pedir al regresar.
  useEffect(() => {
    function alVolver() {
      if (activo && document.visibilityState === "visible") pedirCandado();
    }
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [activo]);

  useEffect(() => limpiar, []);

  async function iniciar() {
    setError(null);
    if (!("geolocation" in navigator)) {
      setError("Este dispositivo no permite compartir la ubicación.");
      return;
    }
    await pedirCandado();
    idVigilancia.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const ahora = Date.now();
        if (ahora - ultimo.current < INTERVALO_MS) return;
        ultimo.current = ahora;
        try {
          await publicarUbicacion(ruta.id, pos.coords.latitude, pos.coords.longitude);
          setUltimoEnvio(new Date());
          setError(null);
        } catch (e) {
          console.error(e);
          setError("No se pudo enviar la ubicación. Revisa la conexión a internet.");
        }
      },
      (e) => {
        console.error(e);
        setError(
          e.code === 1
            ? "Permiso de ubicación denegado. Actívalo en Ajustes del teléfono para este sitio."
            : "No se pudo obtener la ubicación. Verifica que el GPS esté encendido."
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
    setActivo(true);
  }

  async function detener() {
    limpiar();
    setActivo(false);
    try {
      await detenerRecorrido(ruta.id);
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <section className="ci-card">
      <h2 className="ci-h2">{t("Compartir ubicación")}</h2>
      <p className={`ci-estado-ruta ${activo ? "activa" : "sin"}`}>
        {activo ? t("Compartiendo tu ubicación") : t("No estás compartiendo")}
      </p>
      {ultimoEnvio && (
        <p className="ci-cuenta">
          {t("Último envío")}: {ultimoEnvio.toLocaleTimeString("es-CR")}
        </p>
      )}
      {error && <p className="ci-error" role="alert">{t(error)}</p>}
      {activo ? (
        <button className="ci-btn bloque" onClick={detener}>
          <i className="fa-solid fa-stop" /> {t("Detener recorrido")}
        </button>
      ) : (
        <button className="ci-btn bloque" onClick={iniciar}>
          <i className="fa-solid fa-play" /> {t("Iniciar recorrido")}
        </button>
      )}
      <p className="ci-cuenta">
        {t("Mantén esta pantalla abierta y el teléfono con internet y GPS durante todo el recorrido. Si cierras la página, se deja de enviar la ubicación.")}
      </p>
    </section>
  );
}
