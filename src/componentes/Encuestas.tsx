import { useEffect, useState, type FormEvent } from "react";
import type { Encuesta, Usuario } from "../types";
import { useIdioma } from "../lib/idiomas";
import { borrarEncuesta, cerrarEncuesta, crearEncuesta, obtenerEncuestas, obtenerVotos, votar } from "../lib/extras";
import Esqueleto from "./Esqueleto";

type Datos = Encuesta & { votos: { uid: string; opcion: number }[] };

export default function Encuestas({ perfil }: { perfil: Usuario }) {
  const { t } = useIdioma();
  const esPersonal = perfil.rol === "profesor" || perfil.rol === "administrativo";
  const [lista, setLista] = useState<Datos[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pregunta, setPregunta] = useState("");
  const [opciones, setOpciones] = useState(["", ""]);

  async function cargar() {
    try {
      const es = await obtenerEncuestas();
      const conVotos = await Promise.all(es.map(async (e) => ({ ...e, votos: await obtenerVotos(e.id) })));
      setLista(conVotos);
    } catch (e) {
      console.error(e);
      setError("No se pudieron cargar las encuestas. ¿Publicaste las reglas nuevas?");
    } finally {
      setCargando(false);
    }
  }
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function elegir(e: Datos, i: number) {
    setError(null);
    try {
      await votar(e.id, perfil.uid, i);
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo registrar tu voto.");
    }
  }

  async function crear(ev: FormEvent) {
    ev.preventDefault();
    const ops = opciones.map((o) => o.trim()).filter(Boolean);
    if (!pregunta.trim() || ops.length < 2) return;
    try {
      await crearEncuesta(pregunta, ops, perfil.nombre);
      setPregunta("");
      setOpciones(["", ""]);
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo crear la encuesta.");
    }
  }

  async function accion(fn: () => Promise<void>) {
    try {
      await fn();
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo completar la acción.");
    }
  }

  return (
    <>
      <h2 className="ci-h">{t("Encuestas")}</h2>
      {error && <p className="ci-error" role="alert">{error}</p>}

      {esPersonal && (
        <section className="ci-card">
          <h3 className="ci-h2">{t("Nueva encuesta")}</h3>
          <form className="ci-form" onSubmit={crear}>
            <label className="ci-campo">
              <span>{t("Pregunta")}</span>
              <input className="ci-input" value={pregunta} onChange={(e) => setPregunta(e.target.value)} required />
            </label>
            {opciones.map((o, i) => (
              <input
                key={i}
                className="ci-input"
                placeholder={`${t("Opción")} ${i + 1}`}
                value={o}
                onChange={(e) => setOpciones((p) => p.map((x, k) => (k === i ? e.target.value : x)))}
              />
            ))}
            {opciones.length < 5 && (
              <button type="button" className="ci-btn-sec" onClick={() => setOpciones((p) => [...p, ""])}>
                <i className="fa-solid fa-plus" /> {t("Agregar opción")}
              </button>
            )}
            <button className="ci-btn bloque" type="submit" disabled={!pregunta.trim() || opciones.filter((o) => o.trim()).length < 2}>
              {t("Publicar encuesta")}
            </button>
          </form>
        </section>
      )}

      {cargando && <Esqueleto />}
      {!cargando && lista.length === 0 && <p className="ci-vacio">{t("No hay encuestas por ahora.")}</p>}
      {lista.map((e) => {
        const miVoto = e.votos.find((v) => v.uid === perfil.uid);
        const total = e.votos.length;
        const mostrarResultados = Boolean(miVoto) || !e.activa || esPersonal;
        return (
          <section className="ci-card" key={e.id}>
            <div className="ci-fila-just">
              <strong>{e.pregunta}</strong>
              {!e.activa && <span className="ci-estado">{t("Cerrada")}</span>}
            </div>
            {e.opciones.map((op, i) => {
              const n = e.votos.filter((v) => v.opcion === i).length;
              const pct = total === 0 ? 0 : Math.round((n / total) * 100);
              if (!mostrarResultados && e.activa) {
                return (
                  <button key={i} className="ci-chip ci-opcion" onClick={() => elegir(e, i)}>
                    {op}
                  </button>
                );
              }
              return (
                <div className={`ci-barra-res${miVoto?.opcion === i ? " mia" : ""}`} key={i}>
                  <div className="ci-barra-relleno" style={{ width: `${pct}%` }} />
                  <span>
                    {op}
                    {miVoto?.opcion === i ? " ✓" : ""}
                  </span>
                  <b>{pct}%</b>
                </div>
              );
            })}
            {esPersonal && e.activa && !miVoto && (
              <div className="ci-opciones-voto">
                {e.opciones.map((op, i) => (
                  <button key={i} className="ci-btn-sec" onClick={() => elegir(e, i)}>
                    {t("Votar")}: {op}
                  </button>
                ))}
              </div>
            )}
            <small style={{ display: "block", marginTop: 6 }}>
              {total} {t("votos")}
            </small>
            {esPersonal && (
              <div className="ci-acciones-acc">
                <button className="ci-btn-sec" onClick={() => accion(() => cerrarEncuesta(e.id, !e.activa))}>
                  {e.activa ? t("Cerrar") : t("Reabrir")}
                </button>
                <button
                  className="ci-icon-btn"
                  aria-label="Borrar encuesta"
                  onClick={() => {
                    if (window.confirm("¿Borrar la encuesta?")) accion(() => borrarEncuesta(e.id));
                  }}
                >
                  <i className="fa-regular fa-trash-can" />
                </button>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
