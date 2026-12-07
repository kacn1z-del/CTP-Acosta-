import { useEffect, useState, type FormEvent } from "react";
import type { Curso, Tarea, Usuario } from "../types";
import { useIdioma } from "../lib/idiomas";
import { borrarTarea, crearTarea, diasHasta, marcarTarea, obtenerTareas, obtenerTareasHechas } from "../lib/extras";
import { hoyISO } from "../lib/campus";
import Esqueleto from "./Esqueleto";

type Props = {
  perfil: Usuario;
  // estudiante y encargado: ids de los cursos que les corresponden. profesor: sus cursos.
  cursosIds?: Set<string>;
  misCursos?: Curso[];
};

function fechaCorta(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export default function Tareas({ perfil, cursosIds, misCursos }: Props) {
  const { t } = useIdioma();
  const esProfe = perfil.rol === "profesor" || perfil.rol === "administrativo";
  const esEstudiante = perfil.rol === "estudiante";
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [hechas, setHechas] = useState<string[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cursoId, setCursoId] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [fecha, setFecha] = useState("");

  async function cargar() {
    try {
      setTareas(await obtenerTareas());
      if (esEstudiante) setHechas(await obtenerTareasHechas(perfil.uid));
    } catch (e) {
      console.error(e);
      setError("No se pudieron cargar las tareas. ¿Publicaste las reglas nuevas?");
    } finally {
      setCargando(false);
    }
  }
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!cursoId && misCursos && misCursos.length > 0) setCursoId(misCursos[0].id);
  }, [misCursos, cursoId]);

  async function crear(e: FormEvent) {
    e.preventDefault();
    const curso = misCursos?.find((c) => c.id === cursoId);
    if (!curso || !titulo.trim() || !fecha) return;
    try {
      await crearTarea(curso, titulo, descripcion, fecha, perfil);
      setTitulo("");
      setDescripcion("");
      setFecha("");
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo crear la tarea.");
    }
  }

  async function quitar(id: string) {
    if (!window.confirm("¿Borrar esta tarea?")) return;
    try {
      await borrarTarea(id);
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo borrar.");
    }
  }

  async function alternar(id: string) {
    const ya = hechas.includes(id);
    setHechas((p) => (ya ? p.filter((x) => x !== id) : [...p, id]));
    try {
      await marcarTarea(perfil.uid, id, !ya);
    } catch (err) {
      console.error(err);
      setHechas((p) => (ya ? [...p, id] : p.filter((x) => x !== id)));
    }
  }

  const visibles = tareas.filter((x) =>
    esProfe ? x.creadaPorUid === perfil.uid || perfil.rol === "administrativo" : cursosIds?.has(x.cursoId)
  );
  const hoy = hoyISO();
  const pendientes = visibles.filter((x) => x.fechaEntrega >= hoy && !(esEstudiante && hechas.includes(x.id)));
  const hechasLista = visibles.filter((x) => esEstudiante && hechas.includes(x.id) && x.fechaEntrega >= hoy);
  const vencidas = visibles.filter((x) => x.fechaEntrega < hoy).reverse().slice(0, 10);

  function etiquetaDias(iso: string) {
    const n = diasHasta(iso);
    if (n === 0) return t("hoy");
    if (n === 1) return t("mañana");
    return `${t("en")} ${n} ${t("días")}`;
  }

  function fila(x: Tarea, tipo: "pend" | "hecha" | "venc") {
    const urgente = tipo === "pend" && diasHasta(x.fechaEntrega) <= 1;
    return (
      <div className="ci-card ci-tarea" key={x.id} style={tipo !== "pend" ? { opacity: 0.65 } : undefined}>
        {esEstudiante && tipo !== "venc" && (
          <input
            type="checkbox"
            className="ci-check"
            checked={tipo === "hecha"}
            onChange={() => alternar(x.id)}
            aria-label={t("Marcar como hecha")}
          />
        )}
        <div className="ci-tarea-txt">
          <strong style={tipo === "hecha" ? { textDecoration: "line-through" } : undefined}>{x.titulo}</strong>
          <small style={{ display: "block" }}>
            {x.cursoNombre} · {fechaCorta(x.fechaEntrega)}
          </small>
          {x.descripcion && <p style={{ margin: "6px 0 0" }}>{x.descripcion}</p>}
        </div>
        <div className="ci-tarea-lado">
          {tipo === "pend" && <span className={`ci-estado ${urgente ? "rechazada" : "pendiente"}`}>{etiquetaDias(x.fechaEntrega)}</span>}
          {esProfe && (
            <button className="ci-icon-btn" aria-label="Borrar tarea" onClick={() => quitar(x.id)}>
              <i className="fa-regular fa-trash-can" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <h2 className="ci-h">{t("Tareas")}</h2>
      {error && <p className="ci-error" role="alert">{error}</p>}

      {esProfe && misCursos && (
        <section className="ci-card">
          <h3 className="ci-h2">{t("Nueva tarea")}</h3>
          <form className="ci-form" onSubmit={crear}>
            <label className="ci-campo">
              <span>{t("Curso")}</span>
              <select className="ci-input" value={cursoId} onChange={(e) => setCursoId(e.target.value)}>
                {misCursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} · {c.grupo}
                  </option>
                ))}
              </select>
            </label>
            <label className="ci-campo">
              <span>{t("Título")}</span>
              <input className="ci-input" value={titulo} onChange={(e) => setTitulo(e.target.value)} required />
            </label>
            <label className="ci-campo">
              <span>{t("Descripción")}</span>
              <textarea className="ci-input" rows={2} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </label>
            <label className="ci-campo">
              <span>{t("Fecha de entrega")}</span>
              <input className="ci-input" type="date" min={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} required />
            </label>
            <button className="ci-btn bloque" type="submit" disabled={!titulo.trim() || !fecha || !cursoId}>
              {t("Publicar tarea")}
            </button>
          </form>
          <p className="ci-cuenta">{t("Los estudiantes del curso reciben una notificación.")}</p>
        </section>
      )}

      {cargando && <Esqueleto />}
      {!cargando && pendientes.length === 0 && hechasLista.length === 0 && (
        <p className="ci-vacio">{t("No hay tareas pendientes.")}</p>
      )}
      {pendientes.map((x) => fila(x, "pend"))}
      {hechasLista.length > 0 && (
        <>
          <div className="ci-h-fila">
            <h3>{t("Hechas")}</h3>
          </div>
          {hechasLista.map((x) => fila(x, "hecha"))}
        </>
      )}
      {vencidas.length > 0 && (
        <>
          <div className="ci-h-fila">
            <h3>{t("Anteriores")}</h3>
          </div>
          {vencidas.map((x) => fila(x, "venc"))}
        </>
      )}
    </>
  );
}
