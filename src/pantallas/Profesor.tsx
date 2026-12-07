import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Aviso, Curso, Evaluacion, Nota, Periodo, Recurso, Usuario } from "../types";
import { obtenerAvisos, obtenerCursos } from "../lib/datos";
import { guardarNota } from "../lib/admin";
import {
  construirEventos,
  crearEvaluacion,
  crearRecurso,
  eliminarEvaluacion,
  eliminarRecurso,
  obtenerEstudiantesDeNivel,
  obtenerEvaluaciones,
  obtenerNotasDeCurso,
  obtenerRecibidos,
  obtenerRecursos,
} from "../lib/campus";
import { fechasLimitePrueba, parsearFechaISO } from "../lib/evaluaciones";
import { notaValida } from "../lib/mep";
import Carcasa, { type ItemNav } from "../componentes/Carcasa";
import Accesos, { type Acceso } from "../componentes/Accesos";
import Carnet from "../componentes/Carnet";
import FormAviso from "../componentes/FormAviso";
import PasarLista from "../componentes/PasarLista";
import Mensajes from "../componentes/Mensajes";
import RutasVista from "../componentes/RutasVista";
import Diccionario from "../componentes/Diccionario";
import RecursosVista from "../componentes/RecursosVista";
import { DetalleAviso, TarjetaAviso } from "../componentes/Publicaciones";
import { useIdioma } from "../lib/idiomas";
import Comedor from "../componentes/Comedor";
import Citas from "../componentes/Citas";
import Encuestas from "../componentes/Encuestas";
import Tareas from "../componentes/Tareas";
import Saludo, { type ChipHoy } from "../componentes/Saludo";
import { proximaEvaluacion, textoDias } from "../lib/hoy";

import Seguimiento from "../componentes/Seguimiento";
import Esqueleto from "../componentes/Esqueleto";

type Vista =
  | "inicio"
  | "notas"
  | "asistencia"
  | "evaluaciones"
  | "recursos"
  | "rutas"
  | "diccionario"
  | "tareas"
  | "comedor"
  | "citas"
  | "encuestas"
  | "seguimiento"
  | "avisos"
  | "publicacion"
  | "mensajes"
  | "carnet";

const PERIODOS: Periodo[] = [1, 2, 3];
const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

const INICIO: ItemNav = { id: "inicio", etiqueta: "Inicio", icono: "fa-solid fa-house" };
const NOTAS: ItemNav = { id: "notas", etiqueta: "Notas", icono: "fa-solid fa-chart-simple" };
const ASISTENCIA: ItemNav = { id: "asistencia", etiqueta: "Asistencia", icono: "fa-regular fa-calendar-check" };
const EVALUACIONES: ItemNav = {
  id: "evaluaciones",
  etiqueta: "Evaluaciones",
  icono: "fa-regular fa-calendar",
};
const RECURSOS: ItemNav = { id: "recursos", etiqueta: "Recursos", icono: "fa-regular fa-folder-open" };
const AVISOS: ItemNav = { id: "avisos", etiqueta: "Avisos", icono: "fa-regular fa-newspaper" };
const RUTAS: ItemNav = { id: "rutas", etiqueta: "Rutas de bus", icono: "fa-solid fa-bus" };
const DICC: ItemNav = { id: "diccionario", etiqueta: "Diccionario", icono: "fa-solid fa-language" };
const MENSAJES: ItemNav = { id: "mensajes", etiqueta: "Mensajes", icono: "fa-regular fa-comment-dots" };
const SEGUIMIENTO: ItemNav = { id: "seguimiento", etiqueta: "Seguimiento", icono: "fa-solid fa-user-shield" };
const TAREAS: ItemNav = { id: "tareas", etiqueta: "Tareas", icono: "fa-solid fa-list-check" };
const COMEDOR: ItemNav = { id: "comedor", etiqueta: "Comedor", icono: "fa-solid fa-utensils" };
const CITAS: ItemNav = { id: "citas", etiqueta: "Citas", icono: "fa-regular fa-calendar-plus" };
const ENCUESTAS: ItemNav = { id: "encuestas", etiqueta: "Encuestas", icono: "fa-solid fa-square-poll-vertical" };
const CARNET: ItemNav = { id: "carnet", etiqueta: "Carnet", icono: "fa-regular fa-id-card" };

type Props = {
  perfil: Usuario;
  onSalir: () => void;
};

function formatoFecha(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export default function Profesor({ perfil, onSalir }: Props) {
  const { t } = useIdioma();
  const [vista, setVista] = useState<Vista>("inicio");
  const [avisoAbierto, setAvisoAbierto] = useState<Aviso | null>(null);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([]);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [noLeidos, setNoLeidos] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Notas
  const [cursoSel, setCursoSel] = useState("");
  const [cursoAsis, setCursoAsis] = useState("");
  const [estudiantes, setEstudiantes] = useState<Usuario[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [ediciones, setEdiciones] = useState<Record<string, string>>({});
  const [cargandoNotas, setCargandoNotas] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensajeNotas, setMensajeNotas] = useState<string | null>(null);
  const [errorNotas, setErrorNotas] = useState<string | null>(null);

  // Evaluaciones
  const [cursoEval, setCursoEval] = useState("");
  const [nombreEval, setNombreEval] = useState("");
  const [fechaEval, setFechaEval] = useState("");
  const [mensajeEval, setMensajeEval] = useState<string | null>(null);
  const [errorEval, setErrorEval] = useState<string | null>(null);

  // Recursos
  const [cursoRec, setCursoRec] = useState("");
  const [archivoRec, setArchivoRec] = useState<File | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [tituloRec, setTituloRec] = useState("");
  const [urlRec, setUrlRec] = useState("");
  const [descRec, setDescRec] = useState("");
  const [mensajeRec, setMensajeRec] = useState<string | null>(null);
  const [errorRec, setErrorRec] = useState<string | null>(null);

  const misCursos = useMemo(() => cursos.filter((c) => c.profesorId === perfil.uid), [cursos, perfil.uid]);
  const cursoActual = misCursos.find((c) => c.id === cursoSel) ?? null;

  async function recargarGeneral() {
    try {
      const [listaCursos, listaAvisos] = await Promise.all([obtenerCursos(), obtenerAvisos()]);
      setCursos(listaCursos);
      setAvisos(listaAvisos);
    } catch (e) {
      console.error(e);
      setError("No se pudieron cargar tus datos. Intenta de nuevo.");
    }
    const opcionales = await Promise.allSettled([
      obtenerEvaluaciones(),
      obtenerRecursos(),
      obtenerRecibidos(perfil.uid),
    ]);
    if (opcionales[0].status === "fulfilled") setEvaluaciones(opcionales[0].value);
    if (opcionales[1].status === "fulfilled") setRecursos(opcionales[1].value);
    if (opcionales[2].status === "fulfilled") {
      setNoLeidos(opcionales[2].value.filter((m) => !m.leido).length);
    }
    setCargando(false);
  }

  useEffect(() => {
    recargarGeneral();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Al elegir un curso se cargan sus estudiantes (por nivel y grupo) y sus notas.
  useEffect(() => {
    if (!cursoActual) {
      setEstudiantes([]);
      setNotas([]);
      return;
    }
    let cancelado = false;
    setCargandoNotas(true);
    setErrorNotas(null);
    setMensajeNotas(null);
    setEdiciones({});
    Promise.all([obtenerEstudiantesDeNivel(cursoActual.nivel), obtenerNotasDeCurso(cursoActual.id)])
      .then(([est, nts]) => {
        if (cancelado) return;
        // Si el estudiante tiene grupo, solo aparece en los cursos de su grupo.
        setEstudiantes(est.filter((e) => !e.grupo || e.grupo === cursoActual.grupo));
        setNotas(nts);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelado) setErrorNotas("No se pudieron cargar los estudiantes de este curso.");
      })
      .finally(() => {
        if (!cancelado) setCargandoNotas(false);
      });
    return () => {
      cancelado = true;
    };
  }, [cursoActual?.id]);

  function valorMostrado(uid: string, p: Periodo): string {
    const clave = `${uid}_${p}`;
    if (clave in ediciones) return ediciones[clave];
    const existente = notas.find((n) => n.estudianteId === uid && n.periodo === p);
    return existente ? String(existente.valor) : "";
  }

  async function guardarTodas() {
    if (!cursoActual) return;
    setErrorNotas(null);
    setMensajeNotas(null);

    const pendientes: { uid: string; periodo: Periodo; valor: number }[] = [];
    for (const clave of Object.keys(ediciones)) {
      const texto = ediciones[clave].trim().replace(",", ".");
      if (texto === "") continue;
      const [uid, p] = clave.split("_");
      const est = estudiantes.find((e) => e.uid === uid);
      const numero = Number(texto);
      if (!notaValida(numero)) {
        setErrorNotas(`La nota de ${est?.nombre ?? "un estudiante"} debe estar entre 0 y 100.`);
        return;
      }
      pendientes.push({ uid, periodo: Number(p) as Periodo, valor: numero });
    }
    if (pendientes.length === 0) {
      setErrorNotas("No hay cambios para guardar.");
      return;
    }

    setGuardando(true);
    try {
      await Promise.all(pendientes.map((n) => guardarNota(n.uid, cursoActual.id, n.periodo, n.valor)));
      setNotas(await obtenerNotasDeCurso(cursoActual.id));
      setEdiciones({});
      setMensajeNotas(`Se guardaron ${pendientes.length} nota(s).`);
    } catch (e) {
      console.error(e);
      setErrorNotas(e instanceof Error ? e.message : "No se pudieron guardar las notas.");
    } finally {
      setGuardando(false);
    }
  }

  async function guardarEvaluacion(e: FormEvent) {
    e.preventDefault();
    setErrorEval(null);
    setMensajeEval(null);
    if (!cursoEval || !nombreEval.trim() || !fechaEval) {
      setErrorEval("Elige el curso, escribe el nombre y la fecha.");
      return;
    }
    try {
      await crearEvaluacion(cursoEval, nombreEval, fechaEval);
      setNombreEval("");
      setFechaEval("");
      setMensajeEval("Evaluación guardada.");
      setEvaluaciones(await obtenerEvaluaciones());
    } catch (err) {
      console.error(err);
      setErrorEval(err instanceof Error ? err.message : "No se pudo guardar la evaluación.");
    }
  }

  async function quitarEvaluacion(id: string) {
    if (!window.confirm("¿Eliminar esta evaluación?")) return;
    try {
      await eliminarEvaluacion(id);
      setEvaluaciones(await obtenerEvaluaciones());
    } catch (err) {
      console.error(err);
      setErrorEval("No se pudo eliminar la evaluación.");
    }
  }

  async function guardarRecurso(e: FormEvent) {
    e.preventDefault();
    setErrorRec(null);
    setMensajeRec(null);
    if (!cursoRec || !tituloRec.trim() || (!urlRec.trim() && !archivoRec)) {
      setErrorRec("Elige el curso, escribe el título y agrega un enlace o un archivo.");
      return;
    }
    if (!archivoRec && !/^https?:\/\//i.test(urlRec.trim())) {
      setErrorRec("El enlace debe empezar con http:// o https://");
      return;
    }
    setSubiendo(true);
    try {
      await crearRecurso(cursoRec, tituloRec, urlRec, descRec, perfil, archivoRec);
      setTituloRec("");
      setUrlRec("");
      setDescRec("");
      setArchivoRec(null);
      setMensajeRec("Recurso publicado.");
      setRecursos(await obtenerRecursos());
    } catch (err) {
      console.error(err);
      setErrorRec(err instanceof Error ? err.message : "No se pudo publicar el recurso.");
    } finally {
      setSubiendo(false);
    }
  }

  async function quitarRecurso(r: Recurso) {
    if (!window.confirm(`¿Eliminar "${r.titulo}"?`)) return;
    try {
      await eliminarRecurso(r);
      setRecursos(await obtenerRecursos());
    } catch (err) {
      console.error(err);
      setErrorRec("No se pudo eliminar el recurso.");
    }
  }

  const idsMisCursos = new Set(misCursos.map((c) => c.id));
  const misEvaluaciones = evaluaciones.filter((ev) => idsMisCursos.has(ev.cursoId));
  const misRecursos = recursos.filter((r) => r.publicadoPorUid === perfil.uid);
  const misAvisos = avisos.filter((a) => a.publicadoPor === perfil.nombre);

  const proxima = proximaEvaluacion(
    construirEventos(evaluaciones, cursos, (c) => idsMisCursos.has(c.id))
  );
  const chipsHoy: ChipHoy[] = [];
  if (proxima)
    chipsHoy.push({
      icono: "fa-regular fa-calendar",
      texto: `${proxima.curso}: ${proxima.nombre} ${t(textoDias(proxima.dias))}`,
      destino: "evaluaciones",
    });
  if (noLeidos > 0) chipsHoy.push({ icono: "fa-regular fa-comment-dots", texto: `${noLeidos} ${t("mensajes sin leer")}`, destino: "mensajes" });

  const pestanas = [INICIO, NOTAS, ASISTENCIA, EVALUACIONES, SEGUIMIENTO, RECURSOS, RUTAS, DICC, AVISOS, { ...MENSAJES, contador: noLeidos }, CARNET];
  const inferior = [CARNET, { ...MENSAJES, contador: noLeidos }, INICIO, AVISOS];
  const lateral = [NOTAS, ASISTENCIA, EVALUACIONES, TAREAS, SEGUIMIENTO, COMEDOR, CITAS, ENCUESTAS, RECURSOS, RUTAS, DICC, AVISOS, { ...MENSAJES, contador: noLeidos }, CARNET];

  const accesos: Acceso[] = [
    { ...NOTAS, categoria: "academico", favoritoPorDefecto: true },
    { ...ASISTENCIA, categoria: "academico", favoritoPorDefecto: true },
    { ...EVALUACIONES, categoria: "academico", favoritoPorDefecto: true },
    { ...SEGUIMIENTO, categoria: "academico", favoritoPorDefecto: true },
    { ...RECURSOS, categoria: "academico", favoritoPorDefecto: true },
    { ...RUTAS, categoria: "general", favoritoPorDefecto: false },
    { ...TAREAS, categoria: "academico", favoritoPorDefecto: true },
    { ...COMEDOR, categoria: "general", favoritoPorDefecto: false },
    { ...CITAS, categoria: "general", favoritoPorDefecto: false },
    { ...ENCUESTAS, categoria: "general", favoritoPorDefecto: false },
    { ...DICC, categoria: "general", favoritoPorDefecto: false },
    { ...AVISOS, categoria: "general", favoritoPorDefecto: true },
    { ...MENSAJES, contador: noLeidos, categoria: "general", favoritoPorDefecto: true },
    { ...CARNET, categoria: "general", favoritoPorDefecto: false },
  ];

  function abrirAviso(a: Aviso) {
    setAvisoAbierto(a);
    setVista("publicacion");
    window.scrollTo({ top: 0 });
  }

  return (
    <Carcasa
      perfil={perfil}
      textoBanner="Bienvenido a CTP Acosta. Registra notas, programa evaluaciones, comparte recursos y publica avisos desde un solo lugar."
      botonBanner={{ etiqueta: "Ir a Notas", destino: "notas" }}
      pestanas={pestanas}
      inferior={inferior}
      lateral={lateral}
      vista={vista === "publicacion" ? "avisos" : vista}
      onIr={(id) => setVista(id as Vista)}
      onSalir={onSalir}
    >
      {cargando && <Esqueleto />}
      {error && <p className="ci-error" role="alert">{error}</p>}

      {/* INICIO */}
      {vista === "inicio" && !cargando && (
        <>
          <Saludo nombre={perfil.nombre} chips={chipsHoy} onIr={(id) => setVista(id as Vista)} />
          <Accesos uid={perfil.uid} accesos={accesos} onIr={(id) => setVista(id as Vista)} />

          <div className="ci-h-fila">
            <h3>{t("Mis cursos")}</h3>
          </div>
          {misCursos.length === 0 && (
            <p className="ci-vacio">{t("Aún no tienes cursos asignados. Consulta con administración.")}</p>
          )}
          {misCursos.map((c) => (
            <div
              className="ci-pub"
              key={c.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setCursoSel(c.id);
                setVista("notas");
              }}
            >
              <div className="ico">
                <i className="fa-solid fa-book-open" />
              </div>
              <div className="txt">
                <div className="tit" style={{ textTransform: "none" }}>
                  {c.nombre}
                </div>
                <div className="aut">
                  {c.nivel}° · Grupo {c.grupo}
                </div>
                {c.especialidadTecnica && <div className="pre">{t("Especialidad técnica")}</div>}
              </div>
              <div className="fec">
                <i className="fa-solid fa-chevron-right" />
              </div>
            </div>
          ))}
        </>
      )}

      {/* NOTAS */}
      {vista === "notas" && !cargando && (
        <>
          <h2 className="ci-h">{t("Notas")}</h2>
          <label className="ci-campo" style={{ marginBottom: 14 }}>
            <span>{t("Curso")}</span>
            <select className="ci-input" value={cursoSel} onChange={(e) => setCursoSel(e.target.value)}>
              <option value="">{t("Elige un curso")}</option>
              {misCursos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} · {c.nivel}° {c.grupo}
                </option>
              ))}
            </select>
          </label>

          {cargandoNotas && <Esqueleto />}
          {errorNotas && <p className="ci-error" role="alert">{errorNotas}</p>}
          {mensajeNotas && <p className="ci-ok" role="status">{mensajeNotas}</p>}

          {cursoActual && !cargandoNotas && estudiantes.length === 0 && !errorNotas && (
            <p className="ci-vacio">{t("No hay estudiantes registrados para este curso.")}</p>
          )}

          {cursoActual && estudiantes.length > 0 && (
            <>
              <div className="ci-card">
                <div className="ci-notas-cab">
                  <span>{t("Estudiante")}</span>
                  {PERIODOS.map((p) => (
                    <span key={p}>{["I", "II", "III"][p - 1]}</span>
                  ))}
                </div>
                {estudiantes.map((est) => (
                  <div className="ci-notas-fila" key={est.uid}>
                    <span className="nom">{est.nombre}</span>
                    {PERIODOS.map((p) => (
                      <input
                        key={p}
                        className="ci-input ci-nota-inp"
                        inputMode="decimal"
                        aria-label={`${est.nombre}, periodo ${p}`}
                        value={valorMostrado(est.uid, p)}
                        onChange={(e) => setEdiciones((prev) => ({ ...prev, [`${est.uid}_${p}`]: e.target.value }))}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <button className="ci-btn bloque" onClick={guardarTodas} disabled={guardando}>
                {guardando ? t("Guardando...") : t("Guardar notas")}
              </button>
            </>
          )}
        </>
      )}

      {/* ASISTENCIA */}
      {vista === "asistencia" && !cargando && (
        <>
          <h2 className="ci-h">{t("Asistencia")}</h2>
          <label className="ci-campo" style={{ marginBottom: 14 }}>
            <span>{t("Curso")}</span>
            <select className="ci-input" value={cursoAsis} onChange={(e) => setCursoAsis(e.target.value)}>
              <option value="">{t("Elige un curso")}</option>
              {misCursos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} · {c.nivel}° {c.grupo}
                </option>
              ))}
            </select>
          </label>
          {misCursos.find((c) => c.id === cursoAsis) && (
            <PasarLista key={cursoAsis} curso={misCursos.find((c) => c.id === cursoAsis)!} />
          )}
        </>
      )}

      {/* EVALUACIONES */}
      {vista === "evaluaciones" && !cargando && (
        <>
          <h2 className="ci-h">{t("Evaluaciones")}</h2>
          <section className="ci-card">
            <h3 className="ci-h2">{t("Programar evaluación")}</h3>
            <form className="ci-form" onSubmit={guardarEvaluacion}>
              <label className="ci-campo">
                <span>{t("Curso")}</span>
                <select className="ci-input" value={cursoEval} onChange={(e) => setCursoEval(e.target.value)}>
                  <option value="">{t("Elige un curso")}</option>
                  {misCursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} · {c.nivel}° {c.grupo}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ci-campo">
                <span>{t("Nombre")}</span>
                <input
                  className="ci-input"
                  value={nombreEval}
                  onChange={(e) => setNombreEval(e.target.value)}
                  placeholder="Prueba 2"
                />
              </label>
              <label className="ci-campo">
                <span>{t("Fecha de aplicación")}</span>
                <input
                  className="ci-input"
                  type="date"
                  value={fechaEval}
                  onChange={(e) => setFechaEval(e.target.value)}
                />
              </label>
              {mensajeEval && <p className="ci-ok" role="status">{mensajeEval}</p>}
              {errorEval && <p className="ci-error" role="alert">{errorEval}</p>}
              <button className="ci-btn bloque" type="submit">
                {t("Guardar evaluación")}
              </button>
            </form>
          </section>

          <div className="ci-h-fila">
            <h3>{t("Programadas")}</h3>
          </div>
          {misEvaluaciones.length === 0 && <p className="ci-vacio">{t("Aún no has programado evaluaciones.")}</p>}
          {misEvaluaciones.map((ev) => {
            const curso = cursos.find((c) => c.id === ev.cursoId);
            const limites = fechasLimitePrueba(ev.fechaAplicacion);
            const f = parsearFechaISO(ev.fechaAplicacion);
            return (
              <div className="ci-card" key={ev.id}>
                <div className="ci-evento">
                  <div className="ci-fecha">
                    <b>{f.getDate()}</b>
                    <span>{MESES[f.getMonth()]}</span>
                  </div>
                  <div className="txt">
                    <strong>{ev.nombre}</strong>
                    <small>{curso ? `${curso.nombre} · ${curso.nivel}° ${curso.grupo}` : "Curso"}</small>
                  </div>
                  <button
                    className="ci-icon-btn"
                    aria-label={t("Eliminar evaluación")}
                    onClick={() => quitarEvaluacion(ev.id)}
                  >
                    <i className="fa-regular fa-trash-can" />
                  </button>
                </div>
                <div className="ci-limites">
                  <div>Indicadores, a más tardar: <b>{limites.indicadoresA}</b></div>
                  <div>Prueba en duplicado, a más tardar: <b>{limites.duplicadoEntregaA}</b></div>
                  <div>Copia y tabla de especificación, hasta: <b>{limites.copiaEntregaHasta}</b></div>
                </div>
              </div>
            );
          })}
        </>
      )}

      {/* RECURSOS */}
      {vista === "recursos" && !cargando && (
        <>
          <h2 className="ci-h">{t("Recursos")}</h2>
          <section className="ci-card">
            <h3 className="ci-h2">{t("Compartir un recurso")}</h3>
            <form className="ci-form" onSubmit={guardarRecurso}>
              <label className="ci-campo">
                <span>{t("Curso")}</span>
                <select className="ci-input" value={cursoRec} onChange={(e) => setCursoRec(e.target.value)}>
                  <option value="">{t("Elige un curso")}</option>
                  {misCursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} · {c.nivel}° {c.grupo}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ci-campo">
                <span>{t("Título")}</span>
                <input className="ci-input" value={tituloRec} onChange={(e) => setTituloRec(e.target.value)} />
              </label>
              <label className="ci-campo">
                <span>{t("Archivo (PDF, imagen, Word; máx. 10 MB)")}</span>
                <input
                  className="ci-input"
                  type="file"
                  onChange={(e) => setArchivoRec(e.target.files?.[0] ?? null)}
                />
              </label>
              <label className="ci-campo">
                <span>{t("o Enlace (Drive, YouTube, etc.)")}</span>
                <input
                  className="ci-input"
                  type="url"
                  inputMode="url"
                  value={urlRec}
                  onChange={(e) => setUrlRec(e.target.value)}
                  placeholder="https://"
                />
              </label>
              <label className="ci-campo">
                <span>{t("Descripción (opcional)")}</span>
                <input className="ci-input" value={descRec} onChange={(e) => setDescRec(e.target.value)} />
              </label>
              {mensajeRec && <p className="ci-ok" role="status">{mensajeRec}</p>}
              {errorRec && <p className="ci-error" role="alert">{errorRec}</p>}
              <button className="ci-btn bloque" type="submit" disabled={subiendo}>
                {subiendo ? t("Subiendo...") : t("Publicar recurso")}
              </button>
            </form>
          </section>

          <div className="ci-h-fila">
            <h3>{t("Mis recursos")}</h3>
          </div>
          <RecursosVista recursos={misRecursos} cursos={cursos} onEliminar={quitarRecurso} />
        </>
      )}

      {/* AVISOS */}
      {vista === "avisos" && !cargando && (
        <>
          <h2 className="ci-h">{t("Avisos")}</h2>
          <FormAviso autor={perfil.nombre} onPublicado={recargarGeneral} />
          <div className="ci-h-fila">
            <h3>{t("Mis publicaciones")}</h3>
          </div>
          {misAvisos.length === 0 && <p className="ci-vacio">{t("Aún no has publicado avisos.")}</p>}
          {misAvisos.map((a) => (
            <TarjetaAviso key={a.id} aviso={a} onAbrir={abrirAviso} mostrarNiveles />
          ))}
        </>
      )}

      {vista === "publicacion" && avisoAbierto && (
        <DetalleAviso aviso={avisoAbierto} onVolver={() => setVista("avisos")} />
      )}

      {vista === "seguimiento" && <Seguimiento perfil={perfil} />}

      {vista === "tareas" && <Tareas perfil={perfil} misCursos={misCursos} />}
      {vista === "comedor" && <Comedor puedeEditar={false} />}
      {vista === "citas" && <Citas perfil={perfil} />}
      {vista === "encuestas" && <Encuestas perfil={perfil} />}

      {vista === "diccionario" && <Diccionario perfil={perfil} puedeEditar={true} />}

      {/* RUTAS DE BUS */}
      {vista === "rutas" && (
        <>
          <h2 className="ci-h">{t("Rutas de bus")}</h2>
          <RutasVista />
        </>
      )}

      {/* MENSAJES */}
      {vista === "mensajes" && <Mensajes perfil={perfil} onNoLeidos={setNoLeidos} />}

      {/* CARNET */}
      {vista === "carnet" && <Carnet perfil={perfil} />}
    </Carcasa>
  );
}
