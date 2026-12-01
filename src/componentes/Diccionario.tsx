import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Usuario } from "../types";
import { IDIOMAS_INDIGENAS, useIdioma, type CodigoIdioma } from "../lib/idiomas";
import {
  aprobarSugerencia,
  borrarSugerencia,
  enviarSugerencia,
  guardarTraduccion,
  normalizar,
  obtenerSugerencias,
  obtenerTraducciones,
  rechazarSugerencia,
  type Sugerencia,
} from "../lib/traducciones";
import { FRASES } from "../lib/frases";
import Esqueleto from "./Esqueleto";

type Props = {
  perfil: Usuario;
  puedeEditar: boolean; // profesores y administrativos agregan y corrigen
};

export default function Diccionario({ perfil, puedeEditar }: Props) {
  const { idioma: idiomaApp, t, recargar } = useIdioma();
  const [idioma, setIdioma] = useState<CodigoIdioma>(idiomaApp !== "es" ? idiomaApp : "bribri");
  const [mapa, setMapa] = useState<Record<string, string>>({});
  const [cargando, setCargando] = useState(true);
  const [ediciones, setEdiciones] = useState<Record<string, string>>({});
  const [busqueda, setBusqueda] = useState("");
  const [nuevoEs, setNuevoEs] = useState("");
  const [nuevoTr, setNuevoTr] = useState("");
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);
  const [sugEs, setSugEs] = useState("");
  const [sugTr, setSugTr] = useState("");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cargar(c: CodigoIdioma) {
    setCargando(true);
    try {
      setMapa(await obtenerTraducciones(c));
      try {
        setSugerencias(await obtenerSugerencias(c, puedeEditar ? null : perfil.uid));
      } catch (e) {
        console.error(e); // si las reglas de sugerencias aún no están, el diccionario sigue funcionando
        setSugerencias([]);
      }
    } catch (e) {
      console.error(e);
      setError("No se pudo cargar el diccionario.");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    setEdiciones({});
    setMensaje(null);
    setError(null);
    cargar(idioma);
  }, [idioma]);

  const pendientes = useMemo(() => FRASES.filter((f) => !mapa[f]), [mapa]);
  const termino = busqueda.trim().toLowerCase();
  const entradas = Object.entries<string>(mapa)
    .filter(([es, tr]) => !termino || es.toLowerCase().includes(termino) || tr.toLowerCase().includes(termino))
    .sort((a, b) => a[0].localeCompare(b[0], "es"));

  async function guardar(es: string, texto: string) {
    setError(null);
    setMensaje(null);
    try {
      await guardarTraduccion(idioma, es, texto, perfil.nombre);
      setEdiciones((p) => {
        const c = { ...p };
        delete c[es];
        return c;
      });
      await cargar(idioma);
      if (idioma === idiomaApp) recargar();
      setMensaje(texto.trim() ? "Guardado." : "Eliminado.");
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    }
  }

  async function sugerir(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    if (!sugEs.trim() || !sugTr.trim()) {
      setError("Escribe la palabra en español y su traducción.");
      return;
    }
    try {
      await enviarSugerencia(idioma, sugEs, sugTr, perfil.uid, perfil.nombre);
      setSugEs("");
      setSugTr("");
      await cargar(idioma);
      setMensaje("Enviada. Un profesor o administración la revisará.");
    } catch (err) {
      console.error(err);
      setError("No se pudo enviar la sugerencia.");
    }
  }

  async function aprobar(s: Sugerencia) {
    setError(null);
    setMensaje(null);
    try {
      await aprobarSugerencia(s, ediciones["sug_" + s.id] ?? s.texto, perfil.nombre);
      await cargar(idioma);
      if (idioma === idiomaApp) recargar();
      setMensaje("Aprobada y publicada.");
    } catch (err) {
      console.error(err);
      setError("No se pudo aprobar.");
    }
  }

  async function rechazar(s: Sugerencia) {
    try {
      await rechazarSugerencia(s.id);
      await cargar(idioma);
    } catch (err) {
      console.error(err);
      setError("No se pudo rechazar.");
    }
  }

  async function quitar(s: Sugerencia) {
    try {
      await borrarSugerencia(s.id);
      await cargar(idioma);
    } catch (err) {
      console.error(err);
      setError("No se pudo quitar.");
    }
  }

  function agregar(e: FormEvent) {
    e.preventDefault();
    if (!nuevoEs.trim() || !nuevoTr.trim()) {
      setError("Escribe la palabra en español y su traducción.");
      return;
    }
    guardar(normalizar(nuevoEs), nuevoTr).then(() => {
      setNuevoEs("");
      setNuevoTr("");
    });
  }

  return (
    <>
      <h2 className="ci-h">{t("Diccionario")}</h2>

      <label className="ci-campo" style={{ marginBottom: 14 }}>
        <span>{t("Idioma")}</span>
        <select className="ci-input" value={idioma} onChange={(e) => setIdioma(e.target.value as CodigoIdioma)}>
          {IDIOMAS_INDIGENAS.map((i) => (
            <option key={i.codigo} value={i.codigo}>
              {i.nombre}
            </option>
          ))}
        </select>
      </label>

      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {error && <p className="ci-error" role="alert">{error}</p>}

      {!puedeEditar && (
        <section className="ci-card">
          <h3 className="ci-h2">Sugerir una palabra</h3>
          <form className="ci-form" onSubmit={sugerir}>
            <label className="ci-campo">
              <span>En español</span>
              <input className="ci-input" value={sugEs} onChange={(e) => setSugEs(e.target.value)} />
            </label>
            <label className="ci-campo">
              <span>En {IDIOMAS_INDIGENAS.find((i) => i.codigo === idioma)?.nombre}</span>
              <input className="ci-input" value={sugTr} onChange={(e) => setSugTr(e.target.value)} />
            </label>
            <button className="ci-btn bloque" type="submit">
              Enviar sugerencia
            </button>
          </form>
          <p className="ci-cuenta">Tu palabra se publica cuando un profesor o administración la aprueba.</p>
          {sugerencias.length > 0 && (
            <>
              <h3 className="ci-h2">Mis sugerencias</h3>
              {sugerencias.map((s) => (
                <div className="ci-item" key={s.id}>
                  <strong>{s.es}</strong>
                  <small>
                    {s.texto} · {s.estado === "pendiente" ? "En revisión" : "No aprobada"}
                  </small>
                  <button className="ci-icon-btn" aria-label={`Quitar ${s.es}`} onClick={() => quitar(s)}>
                    <i className="fa-regular fa-trash-can" />
                  </button>
                </div>
              ))}
            </>
          )}
        </section>
      )}

      {puedeEditar && (
        <>
          <section className="ci-card">
            <h3 className="ci-h2">Sugerencias por aprobar ({sugerencias.filter((s) => s.estado === "pendiente").length})</h3>
            {sugerencias.filter((s) => s.estado === "pendiente").length === 0 && (
              <p className="ci-vacio">No hay sugerencias pendientes.</p>
            )}
            {sugerencias
              .filter((s) => s.estado === "pendiente")
              .map((s) => (
                <div className="ci-item" key={s.id}>
                  <strong>{s.es}</strong>
                  <small>Sugerida por {s.aportadoPor}</small>
                  <div className="ci-fila-trad">
                    <input
                      className="ci-input"
                      value={ediciones["sug_" + s.id] ?? s.texto}
                      onChange={(e) => setEdiciones((p) => ({ ...p, ["sug_" + s.id]: e.target.value }))}
                      aria-label={`Traducción sugerida de ${s.es}`}
                    />
                    <button className="ci-btn-sec" onClick={() => aprobar(s)}>
                      Aprobar
                    </button>
                    <button className="ci-icon-btn" aria-label={`Rechazar ${s.es}`} onClick={() => rechazar(s)}>
                      <i className="fa-solid fa-xmark" />
                    </button>
                  </div>
                </div>
              ))}
          </section>

          <section className="ci-card">
            <h3 className="ci-h2">Agregar palabra o frase</h3>
            <form className="ci-form" onSubmit={agregar}>
              <label className="ci-campo">
                <span>En español</span>
                <input className="ci-input" value={nuevoEs} onChange={(e) => setNuevoEs(e.target.value)} />
              </label>
              <label className="ci-campo">
                <span>En {IDIOMAS_INDIGENAS.find((i) => i.codigo === idioma)?.nombre}</span>
                <input className="ci-input" value={nuevoTr} onChange={(e) => setNuevoTr(e.target.value)} />
              </label>
              <button className="ci-btn bloque" type="submit">
                Guardar palabra
              </button>
            </form>
            <p className="ci-cuenta">
              Pide a una persona hablante de la comunidad que revise cada traducción antes de publicarla.
            </p>
          </section>

          <section className="ci-card">
            <h3 className="ci-h2">
              Frases de la app por traducir ({FRASES.length - pendientes.length} de {FRASES.length})
            </h3>
            {pendientes.length === 0 && <p className="ci-vacio">Todas las frases tienen traducción.</p>}
            {pendientes.map((f) => (
              <div className="ci-item" key={f}>
                <strong>{f}</strong>
                <div className="ci-fila-trad">
                  <input
                    className="ci-input"
                    value={ediciones[f] ?? ""}
                    onChange={(e) => setEdiciones((p) => ({ ...p, [f]: e.target.value }))}
                    aria-label={`Traducción de ${f}`}
                  />
                  <button
                    className="ci-btn-sec"
                    disabled={!(ediciones[f] ?? "").trim()}
                    onClick={() => guardar(f, ediciones[f])}
                  >
                    Guardar
                  </button>
                </div>
              </div>
            ))}
          </section>
        </>
      )}

      <label className="ci-buscar">
        <i className="fa-solid fa-magnifying-glass" />
        <input
          type="search"
          placeholder={t("Buscar")}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </label>
      <section className="ci-card">
        <h3 className="ci-h2">Palabras y frases</h3>
        {cargando && <Esqueleto />}
        {!cargando && entradas.length === 0 && (
          <p className="ci-vacio">Aún no hay palabras en este idioma.</p>
        )}
        {entradas.map(([es, tr]) => (
          <div className="ci-item" key={es}>
            <strong>{es}</strong>
            {puedeEditar ? (
              <div className="ci-fila-trad">
                <input
                  className="ci-input"
                  value={ediciones[es] ?? tr}
                  onChange={(e) => setEdiciones((p) => ({ ...p, [es]: e.target.value }))}
                  aria-label={`Traducción de ${es}`}
                />
                <button
                  className="ci-btn-sec"
                  disabled={ediciones[es] === undefined || ediciones[es] === tr}
                  onClick={() => guardar(es, ediciones[es])}
                >
                  Guardar
                </button>
                <button
                  className="ci-icon-btn"
                  aria-label={`Eliminar ${es}`}
                  onClick={() => {
                    if (window.confirm(`¿Eliminar la traducción de "${es}"?`)) guardar(es, "");
                  }}
                >
                  <i className="fa-regular fa-trash-can" />
                </button>
              </div>
            ) : (
              <small style={{ fontSize: "1.05rem", color: "#0a66d4" }}>{tr}</small>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
