import { useEffect, useState } from "react";
import type { Curso, EstadoAsistencia, Usuario } from "../types";
import {
  guardarAsistencia,
  hoyISO,
  obtenerAsistenciaDeCursoFecha,
  obtenerEstudiantesDeNivel,
} from "../lib/campus";
import { ETIQUETA_ESTADO } from "./AsistenciaVista";
import { useIdioma } from "../lib/idiomas";

const ESTADOS: EstadoAsistencia[] = ["presente", "ausente", "tardia", "justificada"];
const LETRA: Record<EstadoAsistencia, string> = { presente: "P", ausente: "A", tardia: "T", justificada: "J" };

export default function PasarLista({ curso }: { curso: Curso }) {
  const { t } = useIdioma();
  const [fecha, setFecha] = useState(hoyISO());
  const [estudiantes, setEstudiantes] = useState<Usuario[]>([]);
  const [estados, setEstados] = useState<Record<string, EstadoAsistencia>>({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setMensaje(null);
    setError(null);
    Promise.all([obtenerEstudiantesDeNivel(curso.nivel), obtenerAsistenciaDeCursoFecha(curso.id, fecha)])
      .then(([est, previos]) => {
        if (cancelado) return;
        const lista = est.filter((e) => !e.grupo || e.grupo === curso.grupo);
        setEstudiantes(lista);
        // Por defecto todos presentes; se respeta lo ya guardado ese día.
        const mapa: Record<string, EstadoAsistencia> = {};
        lista.forEach((e) => (mapa[e.uid] = "presente"));
        previos.forEach((p) => (mapa[p.estudianteId] = p.estado));
        setEstados(mapa);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelado) setError("No se pudo cargar la lista de estudiantes.");
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [curso.id, curso.nivel, curso.grupo, fecha]);

  async function guardar() {
    setError(null);
    setMensaje(null);
    setGuardando(true);
    try {
      await guardarAsistencia(
        curso.id,
        fecha,
        estudiantes.map((e) => ({ estudianteId: e.uid, estado: estados[e.uid] ?? "presente" }))
      );
      setMensaje("Asistencia guardada.");
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "No se pudo guardar la asistencia.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <label className="ci-campo" style={{ marginBottom: 14 }}>
        <span>{t("Fecha")}</span>
        <input className="ci-input" type="date" value={fecha} max={hoyISO()} onChange={(e) => setFecha(e.target.value)} />
      </label>
      {cargando && <p className="ci-vacio">{t("Cargando estudiantes...")}</p>}
      {error && <p className="ci-error" role="alert">{error}</p>}
      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {!cargando && estudiantes.length === 0 && !error && (
        <p className="ci-vacio">{t("No hay estudiantes registrados para este curso.")}</p>
      )}
      {estudiantes.length > 0 && (
        <>
          <div className="ci-card">
            {estudiantes.map((est) => (
              <div className="ci-lista-fila" key={est.uid}>
                <span className="nom">{est.nombre}</span>
                <div className="ci-estados">
                  {ESTADOS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      title={t(ETIQUETA_ESTADO[s])}
                      aria-label={`${est.nombre}: ${t(ETIQUETA_ESTADO[s])}`}
                      className={`ci-est ${s}${estados[est.uid] === s ? " activa" : ""}`}
                      onClick={() => setEstados((p) => ({ ...p, [est.uid]: s }))}
                    >
                      {LETRA[s]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <p className="ci-cuenta">{t("P presente · A ausente · T tardía · J justificada")}</p>
          </div>
          <button className="ci-btn bloque" onClick={guardar} disabled={guardando}>
            {guardando ? t("Guardando...") : t("Guardar asistencia")}
          </button>
        </>
      )}
    </>
  );
}
