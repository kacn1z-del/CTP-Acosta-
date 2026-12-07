import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { AlertaTemprana, Incidencia, Justificacion, Reconocimiento, TipoIncidencia, Usuario } from "../types";
import { useIdioma } from "../lib/idiomas";
import { obtenerCursos, obtenerUsuarios } from "../lib/datos";
import {
  AUSENCIAS_ALERTA,
  NOTA_MINIMA,
  TARDIAS_ALERTA,
  TIPOS_INCIDENCIA,
  avisarEncargado,
  borrarIncidencia,
  calcularRiesgos,
  crearIncidencia,
  obtenerAlertasRecientes,
  obtenerIncidencias,
  obtenerJustificacionesPendientes,
  resolverJustificacion,
  type Riesgo,
} from "../lib/gestion";
import Porteria from "./Porteria";
import { INSIGNIAS, borrarReconocimiento, obtenerReconocimientos, otorgarReconocimiento } from "../lib/extras";
import Esqueleto from "./Esqueleto";

type Pestana = "justificaciones" | "alertas" | "bitacora" | "reconocer" | "porteria";

function fechaCorta(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export default function Seguimiento({ perfil }: { perfil: Usuario }) {
  const { t } = useIdioma();
  const [pestana, setPestana] = useState<Pestana>("justificaciones");
  const opciones: { id: Pestana; etiqueta: string }[] = [
    { id: "justificaciones", etiqueta: "Justificaciones" },
    { id: "alertas", etiqueta: "Alerta temprana" },
    { id: "bitacora", etiqueta: "Bitácora" },
    { id: "reconocer", etiqueta: "Reconocer" },
    { id: "porteria", etiqueta: "Portería" },
  ];
  return (
    <>
      <h2 className="ci-h">{t("Seguimiento")}</h2>
      <div className="ci-chips" style={{ flexWrap: "wrap" }}>
        {opciones.map((o) => (
          <button
            key={o.id}
            className={`ci-chip${pestana === o.id ? " activa" : ""}`}
            style={{ padding: "10px 16px" }}
            onClick={() => setPestana(o.id)}
          >
            {t(o.etiqueta)}
          </button>
        ))}
      </div>
      {pestana === "justificaciones" && <PanelJustificaciones perfil={perfil} />}
      {pestana === "alertas" && <PanelAlertas />}
      {pestana === "bitacora" && <PanelBitacora perfil={perfil} />}
      {pestana === "reconocer" && <PanelReconocer perfil={perfil} />}
      {pestana === "porteria" && <Porteria perfil={perfil} />}
    </>
  );
}

/* ---------- Justificaciones ---------- */
function PanelJustificaciones({ perfil }: { perfil: Usuario }) {
  const { t } = useIdioma();
  const [lista, setLista] = useState<Justificacion[]>([]);
  const [respuestas, setRespuestas] = useState<Record<string, string>>({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function cargar() {
    setCargando(true);
    try {
      setLista(await obtenerJustificacionesPendientes());
    } catch (e) {
      console.error(e);
      setError("No se pudieron cargar las justificaciones. ¿Publicaste las reglas nuevas?");
    } finally {
      setCargando(false);
    }
  }
  useEffect(() => {
    cargar();
  }, []);

  async function resolver(j: Justificacion, aprobar: boolean) {
    setError(null);
    try {
      await resolverJustificacion(j, aprobar, perfil.nombre, respuestas[j.id] ?? "");
      await cargar();
    } catch (e) {
      console.error(e);
      setError("No se pudo guardar la respuesta.");
    }
  }

  return (
    <>
      {error && <p className="ci-error" role="alert">{error}</p>}
      {cargando && <Esqueleto />}
      {!cargando && lista.length === 0 && <p className="ci-vacio">{t("No hay justificaciones pendientes.")}</p>}
      {lista.map((j) => (
        <section className="ci-card" key={j.id}>
          <strong>{j.estudianteNombre}</strong>
          <small style={{ display: "block" }}>
            {fechaCorta(j.fecha)} · {t(j.motivo)} · {j.enviadaPor}
          </small>
          <p>{j.detalle}</p>
          {j.adjuntoUrl && (
            <p>
              <a href={j.adjuntoUrl} target="_blank" rel="noreferrer">
                <i className="fa-solid fa-paperclip" /> {j.adjuntoNombre ?? t("Comprobante")}
              </a>
            </p>
          )}
          <input
            className="ci-input"
            placeholder={t("Comentario (opcional)")}
            value={respuestas[j.id] ?? ""}
            onChange={(e) => setRespuestas((p) => ({ ...p, [j.id]: e.target.value }))}
          />
          <div className="ci-acciones-acc">
            <button className="ci-btn" onClick={() => resolver(j, true)}>
              {t("Aprobar")}
            </button>
            <button className="ci-btn-sec" onClick={() => resolver(j, false)}>
              {t("Rechazar")}
            </button>
          </div>
        </section>
      ))}
    </>
  );
}

/* ---------- Alerta temprana ---------- */
function PanelAlertas() {
  const { t } = useIdioma();
  const [riesgos, setRiesgos] = useState<Riesgo[]>([]);
  const [alertas, setAlertas] = useState<AlertaTemprana[]>([]);
  const [cursos, setCursos] = useState<Record<string, string>>({});
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cargar() {
    setCargando(true);
    try {
      const [u, c] = await Promise.all([obtenerUsuarios(), obtenerCursos()]);
      setCursos(Object.fromEntries(c.map((x) => [x.id, x.nombre])));
      setRiesgos(await calcularRiesgos(u.filter((x) => x.rol === "estudiante")));
      setAlertas(await obtenerAlertasRecientes());
    } catch (e) {
      console.error(e);
      setError("No se pudo calcular la alerta temprana. ¿Publicaste las reglas nuevas?");
    } finally {
      setCargando(false);
    }
  }
  useEffect(() => {
    cargar();
  }, []);

  async function avisar(r: Riesgo) {
    setError(null);
    setMensaje(null);
    try {
      await avisarEncargado(r, cursos);
      setMensaje(`Aviso enviado al encargado de ${r.estudiante.nombre}.`);
      setAlertas(await obtenerAlertasRecientes());
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "No se pudo enviar el aviso.");
    }
  }

  return (
    <>
      <p className="ci-cuenta">
        {t("Se avisa automáticamente al encargado con")} {AUSENCIAS_ALERTA}+ {t("ausencias")}, {TARDIAS_ALERTA}+{" "}
        {t("tardías en 30 días, o una nota menor a")} {NOTA_MINIMA}.
      </p>
      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {error && <p className="ci-error" role="alert">{error}</p>}
      {cargando && <Esqueleto />}
      {!cargando && riesgos.length === 0 && <p className="ci-vacio">{t("Ningún estudiante en riesgo. ¡Muy bien!")}</p>}
      {riesgos.map((r) => (
        <section className="ci-card" key={r.estudiante.uid}>
          <strong>{r.estudiante.nombre}</strong>
          <small style={{ display: "block" }}>
            {r.estudiante.nivel ? `${r.estudiante.nivel}°` : ""}
            {r.estudiante.grupo ? ` · ${r.estudiante.grupo}` : ""}
          </small>
          <div className="ci-etiquetas">
            {r.ausencias >= AUSENCIAS_ALERTA && <span className="ci-estado rechazada">{r.ausencias} {t("ausencias")}</span>}
            {r.tardias >= TARDIAS_ALERTA && <span className="ci-estado pendiente">{r.tardias} {t("tardías")}</span>}
            {r.notasBajas.map((n) => (
              <span className="ci-estado rechazada" key={n.cursoId}>
                {cursos[n.cursoId] ?? "Curso"}: {n.valor}
              </span>
            ))}
          </div>
          <button className="ci-btn-sec" onClick={() => avisar(r)}>
            <i className="fa-regular fa-bell" /> {t("Avisar al encargado")}
          </button>
        </section>
      ))}

      {alertas.length > 0 && (
        <section className="ci-card">
          <h3 className="ci-h2">{t("Avisos enviados")}</h3>
          {alertas.map((a) => (
            <div className="ci-item" key={a.id}>
              <strong>{a.estudianteNombre}</strong>
              <small>
                {a.fecha.slice(0, 10)} · {a.texto}
              </small>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

/* ---------- Bitácora ---------- */
function PanelBitacora({ perfil }: { perfil: Usuario }) {
  const { t } = useIdioma();
  const [estudiantes, setEstudiantes] = useState<Usuario[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sel, setSel] = useState<Usuario | null>(null);
  const [lista, setLista] = useState<Incidencia[]>([]);
  const [tipo, setTipo] = useState<TipoIncidencia>("nota");
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    obtenerUsuarios()
      .then((u) => setEstudiantes(u.filter((x) => x.rol === "estudiante").sort((a, b) => a.nombre.localeCompare(b.nombre))))
      .catch((e) => {
        console.error(e);
        setError("No se pudo cargar la lista de estudiantes.");
      });
  }, []);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return [];
    return estudiantes.filter((e) => e.nombre.toLowerCase().includes(q) || (e.grupo ?? "").toLowerCase().includes(q)).slice(0, 8);
  }, [busqueda, estudiantes]);

  async function elegir(e: Usuario) {
    setSel(e);
    setBusqueda("");
    setError(null);
    try {
      setLista(await obtenerIncidencias(e.uid));
    } catch (err) {
      console.error(err);
      setError("No se pudo cargar la bitácora. ¿Publicaste las reglas nuevas?");
    }
  }

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    if (!sel || !texto.trim()) return;
    try {
      await crearIncidencia(sel, tipo, texto, perfil);
      setTexto("");
      setLista(await obtenerIncidencias(sel.uid));
    } catch (err) {
      console.error(err);
      setError("No se pudo guardar el registro.");
    }
  }

  async function quitar(i: Incidencia) {
    if (!sel || !window.confirm("¿Borrar este registro?")) return;
    try {
      await borrarIncidencia(i.id);
      setLista(await obtenerIncidencias(sel.uid));
    } catch (err) {
      console.error(err);
      setError("Solo quien lo escribió o administración puede borrarlo.");
    }
  }

  return (
    <>
      {error && <p className="ci-error" role="alert">{error}</p>}
      <label className="ci-buscar">
        <i className="fa-solid fa-magnifying-glass" />
        <input
          type="search"
          placeholder={t("Buscar estudiante por nombre o grupo")}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </label>
      {filtrados.map((e) => (
        <button key={e.uid} className="ci-card ci-resultado" onClick={() => elegir(e)}>
          <strong>{e.nombre}</strong>
          <small>
            {e.nivel ? `${e.nivel}°` : ""}
            {e.grupo ? ` · ${e.grupo}` : ""}
          </small>
        </button>
      ))}

      {sel && (
        <>
          <section className="ci-card">
            <h3 className="ci-h2">{sel.nombre}</h3>
            <p className="ci-cuenta">{t("Solo lo ve el personal y el encargado del estudiante.")}</p>
            <form className="ci-form" onSubmit={guardar}>
              <label className="ci-campo">
                <span>{t("Tipo")}</span>
                <select className="ci-input" value={tipo} onChange={(e) => setTipo(e.target.value as TipoIncidencia)}>
                  {TIPOS_INCIDENCIA.map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {t(o.etiqueta)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ci-campo">
                <span>{t("Descripción")}</span>
                <textarea className="ci-input" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} required />
              </label>
              <button className="ci-btn bloque" type="submit" disabled={!texto.trim()}>
                {t("Guardar registro")}
              </button>
            </form>
          </section>
          <ListaIncidencias lista={lista} onBorrar={quitar} />
        </>
      )}
    </>
  );
}

export function ListaIncidencias({ lista, onBorrar }: { lista: Incidencia[]; onBorrar?: (i: Incidencia) => void }) {
  const { t } = useIdioma();
  if (lista.length === 0) return <p className="ci-vacio">{t("Sin registros.")}</p>;
  return (
    <section className="ci-card">
      {lista.map((i) => (
        <div className="ci-item" key={i.id}>
          <div className="ci-fila-just">
            <span className={`ci-estado inc-${i.tipo}`}>{t(TIPOS_INCIDENCIA.find((x) => x.valor === i.tipo)?.etiqueta ?? "")}</span>
            <small style={{ margin: 0 }}>{fechaCorta(i.fecha)}</small>
            {onBorrar && (
              <button className="ci-icon-btn" aria-label="Borrar registro" onClick={() => onBorrar(i)}>
                <i className="fa-regular fa-trash-can" />
              </button>
            )}
          </div>
          <p style={{ margin: "6px 0 0" }}>{i.texto}</p>
          <small>{i.autorNombre}</small>
        </div>
      ))}
    </section>
  );
}

/* ---------- Reconocimientos ---------- */
function PanelReconocer({ perfil }: { perfil: Usuario }) {
  const { t } = useIdioma();
  const [estudiantes, setEstudiantes] = useState<Usuario[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [sel, setSel] = useState<Usuario | null>(null);
  const [insignia, setInsignia] = useState(INSIGNIAS[0].id);
  const [texto, setTexto] = useState("");
  const [lista, setLista] = useState<Reconocimiento[]>([]);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    obtenerUsuarios()
      .then((u) => setEstudiantes(u.filter((x) => x.rol === "estudiante").sort((a, b) => a.nombre.localeCompare(b.nombre))))
      .catch((e) => console.error(e));
  }, []);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return [];
    return estudiantes.filter((e) => e.nombre.toLowerCase().includes(q) || (e.grupo ?? "").toLowerCase().includes(q)).slice(0, 8);
  }, [busqueda, estudiantes]);

  async function elegir(e: Usuario) {
    setSel(e);
    setBusqueda("");
    setMensaje(null);
    try {
      setLista(await obtenerReconocimientos(e.uid));
    } catch (err) {
      console.error(err);
    }
  }

  async function dar(ev: FormEvent) {
    ev.preventDefault();
    if (!sel) return;
    setError(null);
    try {
      await otorgarReconocimiento(sel, insignia, texto, perfil.nombre);
      setTexto("");
      setMensaje(`Reconocimiento entregado a ${sel.nombre}.`);
      setLista(await obtenerReconocimientos(sel.uid));
    } catch (err) {
      console.error(err);
      setError("No se pudo guardar el reconocimiento.");
    }
  }

  async function quitar(r: Reconocimiento) {
    if (!sel) return;
    try {
      await borrarReconocimiento(r.id);
      setLista(await obtenerReconocimientos(sel.uid));
    } catch (err) {
      console.error(err);
      setError("Solo administración puede borrar reconocimientos.");
    }
  }

  return (
    <>
      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {error && <p className="ci-error" role="alert">{error}</p>}
      <label className="ci-buscar">
        <i className="fa-solid fa-magnifying-glass" />
        <input
          type="search"
          placeholder={t("Buscar estudiante por nombre o grupo")}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </label>
      {filtrados.map((e) => (
        <button key={e.uid} className="ci-card ci-resultado" onClick={() => elegir(e)}>
          <strong>{e.nombre}</strong>
          <small>
            {e.nivel ? `${e.nivel}°` : ""}
            {e.grupo ? ` · ${e.grupo}` : ""}
          </small>
        </button>
      ))}
      {sel && (
        <>
          <section className="ci-card">
            <h3 className="ci-h2">{sel.nombre}</h3>
            <form className="ci-form" onSubmit={dar}>
              <div className="ci-insignias">
                {INSIGNIAS.map((i) => (
                  <button
                    type="button"
                    key={i.id}
                    className={`ci-insignia${insignia === i.id ? " activa" : ""}`}
                    onClick={() => setInsignia(i.id)}
                  >
                    <span className="ci-logro-ico" style={{ background: i.color }}>
                      <i className={i.icono} />
                    </span>
                    {t(i.etiqueta)}
                  </button>
                ))}
              </div>
              <label className="ci-campo">
                <span>{t("Mensaje (opcional)")}</span>
                <input className="ci-input" value={texto} onChange={(e) => setTexto(e.target.value)} />
              </label>
              <button className="ci-btn bloque" type="submit">
                {t("Entregar reconocimiento")}
              </button>
            </form>
          </section>
          {lista.length > 0 && (
            <section className="ci-card">
              {lista.map((r) => (
                <div className="ci-item ci-fila-just" key={r.id}>
                  <span>
                    {t(INSIGNIAS.find((i) => i.id === r.insignia)?.etiqueta ?? "")} · {r.fecha.split("-").reverse().join("/")}
                  </span>
                  <button className="ci-icon-btn" aria-label="Borrar" onClick={() => quitar(r)}>
                    <i className="fa-regular fa-trash-can" />
                  </button>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </>
  );
}
