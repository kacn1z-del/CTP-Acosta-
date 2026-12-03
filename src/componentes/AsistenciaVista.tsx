import { useEffect, useState, type FormEvent } from "react";
import type { Asistencia, Curso, EstadoAsistencia, Justificacion } from "../types";
import BotonBRF from "./BotonBRF";
import { textoAsistencia } from "../lib/textoBraille";
import { useIdioma } from "../lib/idiomas";
import { hoyISO } from "../lib/campus";
import { MAX_JUSTIF_MB, MOTIVOS, enviarJustificacion, obtenerJustificacionesDe } from "../lib/gestion";

export const ETIQUETA_ESTADO: Record<EstadoAsistencia, string> = {
  presente: "Presente",
  ausente: "Ausente",
  tardia: "Tardía",
  justificada: "Justificada",
};

function fechaCorta(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

function aISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Lunes a viernes de la semana actual.
function semanaActual(): { iso: string; dia: string }[] {
  const hoy = new Date();
  const lunes = new Date(hoy);
  lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
  const nombres = ["Lun", "Mar", "Mié", "Jue", "Vie"];
  return nombres.map((dia, i) => {
    const d = new Date(lunes);
    d.setDate(lunes.getDate() + i);
    return { iso: aISO(d), dia };
  });
}

const PESO: Record<EstadoAsistencia, number> = { presente: 0, justificada: 1, tardia: 2, ausente: 3 };

type Props = {
  registros: Asistencia[];
  cursos: Curso[];
  // Si se indican, la familia puede justificar ausencias.
  estudiante?: { uid: string; nombre: string };
  quien?: { uid: string; nombre: string };
};

export default function AsistenciaVista({ registros, cursos, estudiante, quien }: Props) {
  const { t } = useIdioma();
  const [justificaciones, setJustificaciones] = useState<Justificacion[]>([]);
  const [fechaAbierta, setFechaAbierta] = useState<string | null>(null);
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [detalle, setDetalle] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cargarJustificaciones() {
    if (!estudiante) return;
    try {
      setJustificaciones(await obtenerJustificacionesDe(estudiante.uid));
    } catch (e) {
      console.error(e); // si las reglas nuevas aún no están publicadas, el resto de la pantalla sigue funcionando
    }
  }
  useEffect(() => {
    cargarJustificaciones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estudiante?.uid]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!estudiante || !quien || !fechaAbierta) return;
    setError(null);
    setEnviando(true);
    try {
      await enviarJustificacion(estudiante, quien, fechaAbierta, motivo, detalle, archivo);
      setFechaAbierta(null);
      setDetalle("");
      setArchivo(null);
      setMensaje("Justificación enviada. Un profesor o administración la revisará.");
      await cargarJustificaciones();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "No se pudo enviar la justificación.");
    } finally {
      setEnviando(false);
    }
  }

  if (registros.length === 0) {
    return <p className="ci-vacio">{t("Aún no hay asistencia registrada.")}</p>;
  }
  const cuenta = (e: EstadoAsistencia) => registros.filter((r) => r.estado === e).length;
  const novedades = registros.filter((r) => r.estado !== "presente");

  // Resumen de la semana
  const semana = semanaActual();
  const hoy = hoyISO();
  const deSemana = registros.filter((r) => semana.some((s) => s.iso === r.fecha));
  const cuentaSemana = (e: EstadoAsistencia) => deSemana.filter((r) => r.estado === e).length;
  const estadoDelDia = (iso: string): EstadoAsistencia | null => {
    const del = registros.filter((r) => r.fecha === iso);
    if (del.length === 0) return null;
    return del.reduce<EstadoAsistencia>((peor, r) => (PESO[r.estado] > PESO[peor] ? r.estado : peor), "presente");
  };

  const justDe = (fecha: string) => justificaciones.find((j) => j.fecha === fecha);
  // Fechas con ausencia (una fila por día)
  const diasAusente = [...new Set(registros.filter((r) => r.estado === "ausente").map((r) => r.fecha))].sort().reverse();
  const puedeJustificar = Boolean(estudiante && quien);

  return (
    <>
      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {error && <p className="ci-error" role="alert">{error}</p>}

      <div className="ci-h-fila">
        <h3>{t("Esta semana")}</h3>
      </div>
      <div className="ci-semana">
        {semana.map((s) => {
          const e = estadoDelDia(s.iso);
          return (
            <div className={`ci-dia ${e ?? "sin"}${s.iso === hoy ? " hoy" : ""}`} key={s.iso}>
              <span>{t(s.dia)}</span>
              <b>{s.iso.slice(8)}</b>
              <i
                className={
                  e === "presente"
                    ? "fa-solid fa-check"
                    : e === "ausente"
                    ? "fa-solid fa-xmark"
                    : e === "tardia"
                    ? "fa-regular fa-clock"
                    : e === "justificada"
                    ? "fa-solid fa-file-circle-check"
                    : "fa-solid fa-minus"
                }
              />
            </div>
          );
        })}
      </div>
      <p className="ci-cuenta">
        {t("Presentes")}: {cuentaSemana("presente")} · {t("Tardías")}: {cuentaSemana("tardia")} · {t("Ausencias")}:{" "}
        {cuentaSemana("ausente")} · {t("Justificadas")}: {cuentaSemana("justificada")}
      </p>

      <div className="ci-h-fila">
        <h3>{t("Todo el año")}</h3>
      </div>
      <div className="ci-resumen-asis">
        {(Object.keys(ETIQUETA_ESTADO) as EstadoAsistencia[]).map((e) => (
          <div className={`ci-asis-caja ${e}`} key={e}>
            <b>{cuenta(e)}</b>
            <span>{t(ETIQUETA_ESTADO[e])}</span>
          </div>
        ))}
      </div>

      {puedeJustificar && diasAusente.length > 0 && (
        <>
          <div className="ci-h-fila">
            <h3>{t("Justificar ausencias")}</h3>
          </div>
          {diasAusente.map((f) => {
            const j = justDe(f);
            return (
              <div className="ci-card" key={f}>
                <div className="ci-fila-just">
                  <strong>{fechaCorta(f)}</strong>
                  {j ? (
                    <span className={`ci-estado ${j.estado}`}>
                      {j.estado === "pendiente" ? t("En revisión") : j.estado === "aprobada" ? t("Aprobada") : t("Rechazada")}
                    </span>
                  ) : (
                    <button className="ci-btn-sec" onClick={() => setFechaAbierta(fechaAbierta === f ? null : f)}>
                      {t("Justificar")}
                    </button>
                  )}
                </div>
                {j && j.estado === "rechazada" && (
                  <>
                    {j.respuesta && <small className="ci-nota-just">{j.respuesta}</small>}
                    <button className="ci-btn-sec" onClick={() => setFechaAbierta(fechaAbierta === f ? null : f)}>
                      {t("Enviar de nuevo")}
                    </button>
                  </>
                )}
                {fechaAbierta === f && (
                  <form className="ci-form" onSubmit={enviar}>
                    <label className="ci-campo">
                      <span>{t("Motivo")}</span>
                      <select className="ci-input" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                        {MOTIVOS.map((m) => (
                          <option key={m} value={m}>
                            {t(m)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="ci-campo">
                      <span>{t("Detalle")}</span>
                      <textarea
                        className="ci-input"
                        rows={3}
                        value={detalle}
                        onChange={(e) => setDetalle(e.target.value)}
                        required
                      />
                    </label>
                    <label className="ci-campo">
                      <span>
                        {t("Comprobante (foto o PDF, opcional)")} · máx. {MAX_JUSTIF_MB} MB
                      </span>
                      <input
                        className="ci-input"
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
                      />
                    </label>
                    <button className="ci-btn bloque" type="submit" disabled={enviando || !detalle.trim()}>
                      {enviando ? t("Enviando...") : t("Enviar justificación")}
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </>
      )}

      <div className="ci-h-fila">
        <h3>{t("Ausencias y tardías")}</h3>
      </div>
      {novedades.length === 0 && <p className="ci-vacio">{t("Sin ausencias ni tardías. ¡Excelente!")}</p>}
      {novedades.map((r) => {
        const curso = cursos.find((c) => c.id === r.cursoId);
        return (
          <div className="ci-pub" key={r.id}>
            <div className={`ico asis-${r.estado}`}>
              <i className="fa-regular fa-calendar-check" />
            </div>
            <div className="txt">
              <div className="tit" style={{ textTransform: "none" }}>
                {curso ? curso.nombre : "Curso"}
              </div>
              <div className="aut">{t(ETIQUETA_ESTADO[r.estado])}</div>
            </div>
            <div className="fec">{fechaCorta(r.fecha)}</div>
          </div>
        );
      })}
      <BotonBRF texto={textoAsistencia(registros, cursos)} nombre="asistencia.brf" />
    </>
  );
}
