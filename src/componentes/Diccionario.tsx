import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Usuario } from "../types";
import { IDIOMAS_INDIGENAS, useIdioma, type CodigoIdioma } from "../lib/idiomas";
import { guardarTraduccion, normalizar, obtenerTraducciones } from "../lib/traducciones";
import { FRASES } from "../lib/frases";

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
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cargar(c: CodigoIdioma) {
    setCargando(true);
    try {
      setMapa(await obtenerTraducciones(c));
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

      {puedeEditar && (
        <>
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
        {cargando && <p className="ci-vacio">Cargando...</p>}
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
