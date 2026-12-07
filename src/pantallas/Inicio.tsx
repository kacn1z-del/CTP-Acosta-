import { useEffect, useMemo, useState } from "react";
import type { Asistencia, Aviso, Curso, Evaluacion, Leccion, Nota, Recurso, Usuario } from "../types";
import { obtenerAvisos, obtenerCursos, obtenerNotasDeEstudiante } from "../lib/datos";
import {
  construirEventos,
  obtenerAsistenciaDeEstudiante,
  obtenerEvaluaciones,
  obtenerHorario,
  obtenerRecibidos,
  obtenerRecursos,
  resumenNotas,
} from "../lib/campus";
import Carcasa, { type ItemNav } from "../componentes/Carcasa";
import Accesos, { type Acceso } from "../componentes/Accesos";
import Carnet from "../componentes/Carnet";
import ListaNotas from "../componentes/Notas";
import ListaEventos from "../componentes/Calendario";
import HorarioVista from "../componentes/HorarioVista";
import RecursosVista from "../componentes/RecursosVista";
import Mensajes from "../componentes/Mensajes";
import RutasVista from "../componentes/RutasVista";
import Diccionario from "../componentes/Diccionario";
import AsistenciaVista from "../componentes/AsistenciaVista";
import { useAvisosNuevos } from "../lib/novedades";
import { DetalleAviso, TarjetaAviso } from "../componentes/Publicaciones";
import { useIdioma } from "../lib/idiomas";
import Comedor from "../componentes/Comedor";
import Citas from "../componentes/Citas";
import Encuestas from "../componentes/Encuestas";
import Tareas from "../componentes/Tareas";
import Logros from "../componentes/Logros";
import BotonBoletin from "../componentes/BotonBoletin";
import { diasHasta, obtenerTareas, obtenerTareasHechas } from "../lib/extras";
import type { Tarea } from "../types";
import Saludo, { type ChipHoy } from "../componentes/Saludo";
import { leccionesDeHoy, proximaEvaluacion, textoDias } from "../lib/hoy";

import Esqueleto from "../componentes/Esqueleto";

type Vista =
  | "inicio"
  | "avisos"
  | "publicacion"
  | "notas"
  | "calendario"
  | "horarios"
  | "asistencia"
  | "recursos"
  | "rutas"
  | "diccionario"
  | "tareas"
  | "comedor"
  | "citas"
  | "encuestas"
  | "mensajes"
  | "carnet";

const INICIO: ItemNav = { id: "inicio", etiqueta: "Inicio", icono: "fa-solid fa-house" };
const NOTAS: ItemNav = { id: "notas", etiqueta: "Mis notas", icono: "fa-solid fa-chart-pie" };
const CALENDARIO: ItemNav = { id: "calendario", etiqueta: "Calendario", icono: "fa-regular fa-calendar" };
const HORARIOS: ItemNav = { id: "horarios", etiqueta: "Horarios", icono: "fa-solid fa-table-cells-large" };
const ASISTENCIA: ItemNav = { id: "asistencia", etiqueta: "Asistencia", icono: "fa-regular fa-calendar-check" };
const RECURSOS: ItemNav = { id: "recursos", etiqueta: "Recursos", icono: "fa-regular fa-folder-open" };
const RUTAS: ItemNav = { id: "rutas", etiqueta: "Rutas de bus", icono: "fa-solid fa-bus" };
const DICC: ItemNav = { id: "diccionario", etiqueta: "Diccionario", icono: "fa-solid fa-language" };
const MENSAJES: ItemNav = { id: "mensajes", etiqueta: "Mensajes", icono: "fa-regular fa-comment-dots" };
const TAREAS: ItemNav = { id: "tareas", etiqueta: "Tareas", icono: "fa-solid fa-list-check" };
const COMEDOR: ItemNav = { id: "comedor", etiqueta: "Comedor", icono: "fa-solid fa-utensils" };
const CITAS: ItemNav = { id: "citas", etiqueta: "Citas", icono: "fa-regular fa-calendar-plus" };
const ENCUESTAS: ItemNav = { id: "encuestas", etiqueta: "Encuestas", icono: "fa-solid fa-square-poll-vertical" };
const CARNET: ItemNav = { id: "carnet", etiqueta: "Carnet", icono: "fa-regular fa-id-card" };
const AVISOS: ItemNav = { id: "avisos", etiqueta: "Publicaciones", icono: "fa-regular fa-newspaper" };

type Props = {
  perfil: Usuario;
  onSalir: () => void;
};

export default function Inicio({ perfil, onSalir }: Props) {
  const { t } = useIdioma();
  const [vista, setVista] = useState<Vista>("inicio");
  const [avisoAbierto, setAvisoAbierto] = useState<Aviso | null>(null);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([]);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [lecciones, setLecciones] = useState<Leccion[]>([]);
  const [asistencia, setAsistencia] = useState<Asistencia[]>([]);
  const [noLeidos, setNoLeidos] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;

    async function cargar() {
      try {
        const [listaCursos, listaNotas, listaAvisos] = await Promise.all([
          obtenerCursos(),
          obtenerNotasDeEstudiante(perfil.uid),
          obtenerAvisos(),
        ]);
        if (!cancelado) {
          setCursos(listaCursos);
          setNotas(listaNotas);
          setAvisos(listaAvisos);
        }
      } catch (e) {
        console.error(e);
        if (!cancelado) setError("No se pudieron cargar tus datos. Intenta de nuevo.");
      }

      // Lo demás se carga aparte: si algo falla, el resto de la app sigue funcionando.
      const opcionales = await Promise.allSettled([
        obtenerEvaluaciones(),
        obtenerRecursos(),
        perfil.grupo ? obtenerHorario(perfil.grupo) : Promise.resolve([] as Leccion[]),
        obtenerRecibidos(perfil.uid),
        obtenerAsistenciaDeEstudiante(perfil.uid),
      ]);
      if (!cancelado) {
        if (opcionales[0].status === "fulfilled") setEvaluaciones(opcionales[0].value);
        if (opcionales[1].status === "fulfilled") setRecursos(opcionales[1].value);
        if (opcionales[2].status === "fulfilled") setLecciones(opcionales[2].value);
        if (opcionales[3].status === "fulfilled") {
          setNoLeidos(opcionales[3].value.filter((m) => !m.leido).length);
        }
        if (opcionales[4].status === "fulfilled") setAsistencia(opcionales[4].value);
        setCargando(false);
      }
    }

    cargar();
    return () => {
      cancelado = true;
    };
  }, [perfil.uid, perfil.grupo]);

  const { filas, promedioGeneral } = useMemo(() => resumenNotas(cursos, notas), [cursos, notas]);

  const avisosVisibles = avisos.filter(
    (a) =>
      a.niveles.length === 0 ||
      (perfil.nivel !== undefined && a.niveles.includes(perfil.nivel))
  );

  const { nuevos, marcarVistos } = useAvisosNuevos(perfil.uid, avisosVisibles, !cargando);
  useEffect(() => {
    if (vista === "avisos" || vista === "publicacion") marcarVistos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista]);
  const AVISOS_N = { ...AVISOS, contador: nuevos };

  // Cursos del estudiante: los de su grupo; si no tiene grupo, los de su nivel.
  const esMiCurso = (c: Curso) => (perfil.grupo ? c.grupo === perfil.grupo : c.nivel === perfil.nivel);
  const eventos = useMemo(
    () => construirEventos(evaluaciones, cursos, esMiCurso),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [evaluaciones, cursos, perfil.grupo, perfil.nivel]
  );
  const misCursos = cursos.filter(esMiCurso);
  const idsMisCursos = new Set(misCursos.map((c) => c.id));
  const misRecursos = recursos.filter((r) => idsMisCursos.has(r.cursoId));

  const [tareasTodas, setTareasTodas] = useState<Tarea[]>([]);
  const [tareasHechas, setTareasHechas] = useState<string[]>([]);
  useEffect(() => {
    obtenerTareas().then(setTareasTodas).catch((e) => console.error(e));
    obtenerTareasHechas(perfil.uid).then(setTareasHechas).catch((e) => console.error(e));
  }, [perfil.uid, vista]);
  const tareasPendientes = tareasTodas.filter(
    (x) => idsMisCursos.has(x.cursoId) && !tareasHechas.includes(x.id) && diasHasta(x.fechaEntrega) >= 0 && diasHasta(x.fechaEntrega) <= 3
  );

  const proxima = proximaEvaluacion(eventos);
  const nLecc = leccionesDeHoy(lecciones);
  const chipsHoy: ChipHoy[] = [];
  if (nLecc > 0) chipsHoy.push({ icono: "fa-regular fa-clock", texto: `${nLecc} ${t("lecciones hoy")}`, destino: "horarios" });
  if (proxima)
    chipsHoy.push({
      icono: "fa-regular fa-calendar",
      texto: `${proxima.curso}: ${proxima.nombre} ${t(textoDias(proxima.dias))}`,
      destino: "calendario",
    });
  if (tareasPendientes.length > 0)
    chipsHoy.push({ icono: "fa-solid fa-list-check", texto: `${tareasPendientes.length} ${t("tareas por entregar")}`, destino: "tareas" });
  if (nuevos > 0) chipsHoy.push({ icono: "fa-regular fa-newspaper", texto: `${nuevos} ${t("avisos nuevos")}`, destino: "avisos" });
  if (noLeidos > 0) chipsHoy.push({ icono: "fa-regular fa-comment-dots", texto: `${noLeidos} ${t("mensajes sin leer")}`, destino: "mensajes" });

  const pestanas = [INICIO, NOTAS, ASISTENCIA, CALENDARIO, HORARIOS, RECURSOS, RUTAS, DICC, { ...MENSAJES, contador: noLeidos }, CARNET];
  const inferior = [CARNET, { ...MENSAJES, contador: noLeidos }, INICIO, AVISOS_N];
  const lateral = [
    AVISOS_N,
    ASISTENCIA,
    CALENDARIO,
    RECURSOS,
    RUTAS,
    TAREAS,
    COMEDOR,
    CITAS,
    ENCUESTAS,
    DICC,
    { ...MENSAJES, contador: noLeidos },
    HORARIOS,
    NOTAS,
    CARNET,
  ];

  const accesos: Acceso[] = [
    { ...AVISOS_N, categoria: "general", favoritoPorDefecto: true },
    { ...ASISTENCIA, categoria: "academico", favoritoPorDefecto: false },
    { ...NOTAS, etiqueta: "Notas", categoria: "academico", favoritoPorDefecto: true },
    { ...CALENDARIO, categoria: "academico", favoritoPorDefecto: true },
    { ...HORARIOS, categoria: "academico", favoritoPorDefecto: true },
    { ...RECURSOS, categoria: "academico", favoritoPorDefecto: false },
    { ...RUTAS, categoria: "general", favoritoPorDefecto: true },
    { ...TAREAS, categoria: "academico", favoritoPorDefecto: true },
    { ...COMEDOR, categoria: "general", favoritoPorDefecto: false },
    { ...CITAS, categoria: "general", favoritoPorDefecto: false },
    { ...ENCUESTAS, categoria: "general", favoritoPorDefecto: false },
    { ...DICC, categoria: "general", favoritoPorDefecto: false },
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
      textoBanner="Bienvenido a CTP Acosta. Accede rápido a tus herramientas y gestiona todo en un solo lugar."
      botonBanner={{ etiqueta: "Ir a Mis notas", destino: "notas" }}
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
      {vista === "inicio" && (
        <>
          <Saludo nombre={perfil.nombre} chips={chipsHoy} onIr={(id) => setVista(id as Vista)} />
          <Accesos uid={perfil.uid} accesos={accesos} onIr={(id) => setVista(id as Vista)} />
          <Logros estudianteId={perfil.uid} />

          <div className="ci-h-fila">
            <h3>{t("Publicaciones")}</h3>
            <button className="ci-link" onClick={() => setVista("avisos")}>
              {t("Ver todas")}
            </button>
          </div>
          {!cargando && !error && avisosVisibles.length === 0 && (
            <p className="ci-vacio">{t("No hay avisos para tu nivel.")}</p>
          )}
          {avisosVisibles.slice(0, 3).map((a) => (
            <TarjetaAviso key={a.id} aviso={a} onAbrir={abrirAviso} />
          ))}
        </>
      )}

      {/* PUBLICACIONES */}
      {vista === "avisos" && (
        <>
          <h2 className="ci-h">{t("Publicaciones")}</h2>
          {!cargando && !error && avisosVisibles.length === 0 && (
            <p className="ci-vacio">{t("No hay avisos para tu nivel.")}</p>
          )}
          {avisosVisibles.map((a) => (
            <TarjetaAviso key={a.id} aviso={a} onAbrir={abrirAviso} />
          ))}
        </>
      )}

      {vista === "publicacion" && avisoAbierto && (
        <DetalleAviso aviso={avisoAbierto} onVolver={() => setVista("avisos")} />
      )}

      {/* NOTAS */}
      {vista === "notas" && !cargando && !error && (
        <>
          <h2 className="ci-h">{t("Mis notas")}</h2>
          <ListaNotas filas={filas} promedioGeneral={promedioGeneral} />
          <BotonBoletin estudiante={perfil} filas={filas} promedioGeneral={promedioGeneral} asistencia={asistencia} />
        </>
      )}

      {/* CALENDARIO */}
      {vista === "calendario" && !cargando && (
        <>
          <h2 className="ci-h">{t("Calendario")}</h2>
          <ListaEventos eventos={eventos} />
        </>
      )}

      {/* ASISTENCIA */}
      {vista === "asistencia" && !cargando && (
        <>
          <h2 className="ci-h">{t("Asistencia")}</h2>
          <AsistenciaVista
            registros={asistencia}
            cursos={cursos}
            estudiante={{ uid: perfil.uid, nombre: perfil.nombre }}
            quien={{ uid: perfil.uid, nombre: perfil.nombre }}
          />
        </>
      )}

      {/* HORARIOS */}
      {vista === "horarios" && !cargando && (
        <>
          <h2 className="ci-h">{t("Horarios")}</h2>
          {!perfil.grupo ? (
            <p className="ci-vacio">{t("Tu perfil no tiene grupo asignado. Consulta con administración.")}</p>
          ) : (
            <>
              <p className="ci-cuenta" style={{ marginBottom: 14 }}>
                Grupo {perfil.grupo}
              </p>
              <HorarioVista lecciones={lecciones} grupo={perfil.grupo} />
            </>
          )}
        </>
      )}

      {/* RECURSOS */}
      {vista === "recursos" && !cargando && (
        <>
          <h2 className="ci-h">{t("Recursos")}</h2>
          <RecursosVista recursos={misRecursos} cursos={cursos} />
        </>
      )}

      {vista === "tareas" && <Tareas perfil={perfil} cursosIds={idsMisCursos} />}
      {vista === "comedor" && <Comedor puedeEditar={false} />}
      {vista === "citas" && <Citas perfil={perfil} />}
      {vista === "encuestas" && <Encuestas perfil={perfil} />}

      {vista === "diccionario" && <Diccionario perfil={perfil} puedeEditar={false} />}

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
