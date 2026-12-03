import { useEffect, useState } from "react";
import type { AlertaTemprana, Incidencia, RegistroPorteria } from "../types";
import { useIdioma } from "../lib/idiomas";
import { marcarAlertaLeida, obtenerAlertasDeEncargado, obtenerIncidencias, obtenerPorteriaDeEstudiante } from "../lib/gestion";
import { ListaIncidencias } from "./Seguimiento";

// Avisos de alerta temprana para el encargado.
export function AlertasEncargado({ correo }: { correo: string }) {
  const { t } = useIdioma();
  const [lista, setLista] = useState<AlertaTemprana[]>([]);
  useEffect(() => {
    obtenerAlertasDeEncargado(correo).then(setLista).catch((e) => console.error(e));
  }, [correo]);
  const sinLeer = lista.filter((a) => !a.leida);
  if (lista.length === 0) return null;

  async function leer(a: AlertaTemprana) {
    try {
      await marcarAlertaLeida(a.id);
      setLista((p) => p.map((x) => (x.id === a.id ? { ...x, leida: true } : x)));
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <section className="ci-card ci-alerta">
      <h3 className="ci-h2">
        <i className="fa-solid fa-triangle-exclamation" /> {t("Alertas")} {sinLeer.length > 0 ? `(${sinLeer.length})` : ""}
      </h3>
      {lista.slice(0, 5).map((a) => (
        <div className="ci-item" key={a.id}>
          <strong style={{ fontWeight: a.leida ? 600 : 800 }}>{a.texto}</strong>
          <small>{a.fecha.slice(0, 10)}</small>
          {!a.leida && (
            <button className="ci-btn-sec" onClick={() => leer(a)}>
              {t("Entendido")}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}

// Bitácora y movimientos de portería de un hijo, solo lectura.
export function SeguimientoHijo({ estudianteId }: { estudianteId: string }) {
  const { t } = useIdioma();
  const [incidencias, setIncidencias] = useState<Incidencia[]>([]);
  const [porteria, setPorteria] = useState<RegistroPorteria[]>([]);
  useEffect(() => {
    obtenerIncidencias(estudianteId).then(setIncidencias).catch((e) => console.error(e));
    obtenerPorteriaDeEstudiante(estudianteId).then(setPorteria).catch((e) => console.error(e));
  }, [estudianteId]);

  return (
    <>
      <h2 className="ci-h" style={{ marginTop: 22 }}>
        {t("Bitácora")}
      </h2>
      <ListaIncidencias lista={incidencias} />
      {porteria.length > 0 && (
        <>
          <h2 className="ci-h" style={{ marginTop: 22 }}>
            {t("Entradas y salidas")}
          </h2>
          <section className="ci-card">
            {porteria.slice(0, 8).map((r) => (
              <div className="ci-item ci-fila-just" key={r.id}>
                <span>
                  {r.fecha.split("-").reverse().join("/")} · {r.hora}
                </span>
                <span className={`ci-estado ${r.tipo === "entrada" ? "aprobada" : "pendiente"}`}>
                  {r.tipo === "entrada" ? t("Entrada") : t("Salida")}
                </span>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}
