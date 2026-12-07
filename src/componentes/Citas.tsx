import { useEffect, useState, type FormEvent } from "react";
import type { Cita, Usuario } from "../types";
import { useIdioma } from "../lib/idiomas";
import { hoyISO, obtenerDestinatarios } from "../lib/campus";
import { obtenerCitasPedidas, obtenerCitasRecibidas, pedirCita, responderCita as responder } from "../lib/extras";
import Esqueleto from "./Esqueleto";

const HORAS = ["07:00", "07:30", "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "13:00", "13:30", "14:00", "14:30", "15:00"];

function fechaCorta(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

const ETIQUETA = { pendiente: "En revisión", confirmada: "Confirmada", rechazada: "Rechazada", cancelada: "Cancelada" } as const;
const CLASE = { pendiente: "pendiente", confirmada: "aprobada", rechazada: "rechazada", cancelada: "rechazada" } as const;

export default function Citas({ perfil }: { perfil: Usuario }) {
  const { t } = useIdioma();
  const esPersonal = perfil.rol === "profesor" || perfil.rol === "administrativo";
  const [destinos, setDestinos] = useState<Usuario[]>([]);
  const [pedidas, setPedidas] = useState<Cita[]>([]);
  const [recibidas, setRecibidas] = useState<Cita[]>([]);
  const [respuestas, setRespuestas] = useState<Record<string, string>>({});
  const [con, setCon] = useState("");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState(HORAS[0]);
  const [motivo, setMotivo] = useState("");
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cargar() {
    try {
      const [p, r] = await Promise.all([obtenerCitasPedidas(perfil.uid), obtenerCitasRecibidas(perfil.uid)]);
      setPedidas(p);
      setRecibidas(r);
    } catch (e) {
      console.error(e);
      setError("No se pudieron cargar las citas. ¿Publicaste las reglas nuevas?");
    } finally {
      setCargando(false);
    }
  }
  useEffect(() => {
    cargar();
    obtenerDestinatarios(perfil)
      .then((d) => {
        const personal = d.filter((u) => u.rol === "profesor" || u.rol === "administrativo");
        setDestinos(personal);
        if (personal.length > 0) setCon(personal[0].uid);
      })
      .catch((e) => console.error(e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    const persona = destinos.find((d) => d.uid === con);
    if (!persona || !fecha || !motivo.trim()) return;
    try {
      await pedirCita(perfil, persona, fecha, hora, motivo);
      setMotivo("");
      setFecha("");
      setMensaje("Solicitud enviada. Te avisaremos cuando la respondan.");
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo enviar la solicitud.");
    }
  }

  async function resolver(c: Cita, estado: "confirmada" | "rechazada" | "cancelada") {
    try {
      await responder(c.id, estado, respuestas[c.id] ?? "");
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo guardar la respuesta.");
    }
  }

  const pendientesRecibidas = recibidas.filter((c) => c.estado === "pendiente");

  return (
    <>
      <h2 className="ci-h">{t("Citas")}</h2>
      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {error && <p className="ci-error" role="alert">{error}</p>}
      {cargando && <Esqueleto />}

      {esPersonal && (
        <section className="ci-card">
          <h3 className="ci-h2">
            {t("Solicitudes recibidas")} ({pendientesRecibidas.length})
          </h3>
          {recibidas.length === 0 && <p className="ci-vacio">{t("No tienes solicitudes.")}</p>}
          {recibidas.map((c) => (
            <div className="ci-item" key={c.id}>
              <div className="ci-fila-just">
                <strong>{c.solicitanteNombre}</strong>
                <span className={`ci-estado ${CLASE[c.estado]}`}>{t(ETIQUETA[c.estado])}</span>
              </div>
              <small>
                {fechaCorta(c.fecha)} · {c.hora}
              </small>
              <p style={{ margin: "6px 0" }}>{c.motivo}</p>
              {c.estado === "pendiente" && (
                <>
                  <input
                    className="ci-input"
                    placeholder={t("Comentario (opcional)")}
                    value={respuestas[c.id] ?? ""}
                    onChange={(e) => setRespuestas((p) => ({ ...p, [c.id]: e.target.value }))}
                  />
                  <div className="ci-acciones-acc">
                    <button className="ci-btn" onClick={() => resolver(c, "confirmada")}>
                      {t("Confirmar")}
                    </button>
                    <button className="ci-btn-sec" onClick={() => resolver(c, "rechazada")}>
                      {t("Rechazar")}
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </section>
      )}

      {!esPersonal && (
        <section className="ci-card">
          <h3 className="ci-h2">{t("Pedir una cita")}</h3>
          <form className="ci-form" onSubmit={enviar}>
            <label className="ci-campo">
              <span>{t("Con quién")}</span>
              <select className="ci-input" value={con} onChange={(e) => setCon(e.target.value)}>
                {destinos.map((d) => (
                  <option key={d.uid} value={d.uid}>
                    {d.nombre} ({d.rol === "profesor" ? t("Docente") : t("Administrativo")})
                  </option>
                ))}
              </select>
            </label>
            <label className="ci-campo">
              <span>{t("Fecha")}</span>
              <input className="ci-input" type="date" min={hoyISO()} value={fecha} onChange={(e) => setFecha(e.target.value)} required />
            </label>
            <label className="ci-campo">
              <span>{t("Hora")}</span>
              <select className="ci-input" value={hora} onChange={(e) => setHora(e.target.value)}>
                {HORAS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </label>
            <label className="ci-campo">
              <span>{t("Motivo")}</span>
              <textarea className="ci-input" rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} required />
            </label>
            <button className="ci-btn bloque" type="submit" disabled={!con || !fecha || !motivo.trim()}>
              {t("Enviar solicitud")}
            </button>
          </form>
        </section>
      )}

      {pedidas.length > 0 && (
        <section className="ci-card">
          <h3 className="ci-h2">{t("Mis solicitudes")}</h3>
          {pedidas.map((c) => (
            <div className="ci-item" key={c.id}>
              <div className="ci-fila-just">
                <strong>{c.conNombre}</strong>
                <span className={`ci-estado ${CLASE[c.estado]}`}>{t(ETIQUETA[c.estado])}</span>
              </div>
              <small>
                {fechaCorta(c.fecha)} · {c.hora}
              </small>
              <p style={{ margin: "6px 0" }}>{c.motivo}</p>
              {c.respuesta && <small className="ci-nota-just">{c.respuesta}</small>}
              {(c.estado === "pendiente" || c.estado === "confirmada") && (
                <button className="ci-btn-sec" onClick={() => resolver(c, "cancelada")}>
                  {t("Cancelar cita")}
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
