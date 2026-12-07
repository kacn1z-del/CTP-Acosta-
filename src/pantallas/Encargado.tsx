import { useEffect, useState } from "react";
import type { Asistencia, Aviso, Curso, Evaluacion, Nota, Usuario } from "../types";
import { obtenerAvisos, obtenerCursos } from "../lib/datos";
import {
  construirEventos,
  obtenerAsistenciaDeEstudiante,
  obtenerEvaluaciones,
  obtenerHijos,
  obtenerNotasDeCurso,
  obtenerRecibidos,
  resumenNotas,
  type Evento,
} from "../lib/campus";
import Carcasa, { type ItemNav } from "../componentes/Carcasa";
import Accesos, { type Acceso } from "../componentes/Accesos";
import ListaNotas from "../componentes/Notas";
import ListaEventos from "../componentes/Calendario";
import AsistenciaVista from "../componentes/AsistenciaVista";
import { useAvisosNuevos } from "../lib/novedades";
import Mensajes from "../componentes/Mensajes";
import RutasVista from "../componentes/RutasVista";
import Diccionario from "../componentes/Diccionario";
import { DetalleAviso, TarjetaAviso } from "../componentes/Publicaciones";
import { useIdioma } from "../lib/idiomas";
import Comedor from "../componentes/Comedor";
import Citas from "../componentes/Citas";
import Encuestas from "../componentes/Encuestas";
import Tareas from "../componentes/Tareas";
import Logros from "../componentes/Logros";
import BotonBoletin from "../componentes/BotonBoletin";
import Saludo, { type ChipHoy } from "../componentes/Saludo";
import { proximaEvaluacion, textoDias } from "../lib/hoy";

import { AlertasEncargado, SeguimientoHijo } from "../componentes/SeguimientoFamilia";
import Esqueleto from "../componentes/Esqueleto";

type Vista = "inicio" | "hijos" | "resumen" | "calendario" | "avisos" | "publicacion" | "mensajes" | "rutas" | "diccionario" | "tareas" | "comedor" | "citas" | "encuestas";

const INICIO: ItemNav = { id: "inicio", etiqueta: "Inicio", icono: "fa-solid fa-house" };
const HIJOS: ItemNav = { id: "hijos", etiqueta: "Mis hijos", icono: "fa-solid fa-children" };
const RESUMEN: ItemNav = { id: "resumen", etiqueta: "Resumen familiar", icono: "fa-solid fa-chart-simple" };
const CALENDARIO: ItemNav = { id: "calendario", etiqueta: "Calendario", icono: "fa-regular fa-calendar" };
const AVISOS: ItemNav = { id: "avisos", etiqueta: "Avisos", icono: "fa-regular fa-newspaper" };
const RUTAS: ItemNav = { id: "rutas", etiqueta: "Rutas de bus", icono: "fa-solid fa-bus" };
const DICC: ItemNav = { id: "diccionario", etiqueta: "Diccionario", icono: "fa-solid fa-language" };
const TAREAS: ItemNav = { id: "tareas", etiqueta: "Tareas", icono: "fa-solid fa-list-check" };
const COMEDOR: ItemNav = { id: "comedor", etiqueta: "Comedor", icono: "fa-solid fa-utensils" };
const CITAS: ItemNav = { id: "citas", etiqueta: "Citas", icono: "fa-regular fa-calendar-plus" };
const ENCUESTAS: ItemNav = { id: "encuestas", etiqueta: "Encuestas", icono: "fa-solid fa-square-poll-vertical" };
const MENSAJES: ItemNav = { id: "mensajes", etiqueta: "Mensajes", icono: "fa-regular fa-comment-dots" };

type Props = { perfil: Usuario; onSalir: () => void };

export default function Encargado({ perfil, onSalir }: Props) {
  const { t } = useIdioma();
  const [vista, setVista] = useState<Vista>("inicio");
  const [avisoAbierto, setAvisoAbierto] = useState<Aviso | null>(null);
  const [hijos, setHijos] = useState<Usuario[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([]);
  const [notasPorHijo, setNotasPorHijo] = useState<Record<string, Nota[]>>({});
  const [asistenciaPorHijo, setAsistenciaPorHijo] = useState<Record<string, Asistencia[]>>({});
  const [hijoSel, setHijoSel] = useState<string>("");
  const [noLeidos, setNoLeidos] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const [h, c, a] = await Promise.all([obtenerHijos(perfil.correo), obtenerCursos(), obtenerAvisos()]);
        if (cancelado) return;
        setHijos(h);
        setCursos(c);
        setAvisos(a);
        if (h.length > 0) setHijoSel(h[0].uid);

        const mapa: Record<string, Nota[]> = {};
        await Promise.all(
          h.map(async (hijo) => {
            const cursosHijo = c.filter((x) => (hijo.grupo ? x.grupo === hijo.grupo : x.nivel === hijo.nivel));
            const listas = await Promise.allSettled(cursosHijo.map((x) => obtenerNotasDeCurso(x.id)));
            const todas: Nota[] = [];
            listas.forEach((l) => {
              if (l.status === "fulfilled") todas.push(...l.value.filter((n) => n.estudianteId === hijo.uid));
            });
            mapa[hijo.uid] = todas;
          })
        );
        if (!cancelado) setNotasPorHijo(mapa);

        const asis: Record<string, Asistencia[]> = {};
        await Promise.all(
          h.map(async (hijo) => {
            try {
              asis[hijo.uid] = await obtenerAsistenciaDeEstudiante(hijo.uid);
            } catch (e) {
              console.error(e);
              asis[hijo.uid] = [];
            }
          })
        );
        if (!cancelado) setAsistenciaPorHijo(asis);
      } catch (e) {
        console.error(e);
        if (!cancelado) setError("No se pudieron cargar los datos de tus hijos.");
      }
      const op = await Promise.allSettled([obtenerEvaluaciones(), obtenerRecibidos(perfil.uid)]);
      if (cancelado) return;
      if (op[0].status === "fulfilled") setEvaluaciones(op[0].value);
      if (op[1].status === "fulfilled") setNoLeidos(op[1].value.filter((m) => !m.leido).length);
      setCargando(false);
    })();
    return () => {
      cancelado = true;
    };
  }, [perfil.correo, perfil.uid]);

  function cursosDe(h: Usuario): Curso[] {
    return cursos.filter((x) => (h.grupo ? x.grupo === h.grupo : x.nivel === h.nivel));
  }

  const hijo = hijos.find((h) => h.uid === hijoSel) ?? null;
  const eventos: Evento[] = hijos.flatMap((h) =>
    construirEventos(evaluaciones, cursos, (c) => cursosDe(h).some((x) => x.id === c.id), h.nombre.split(" ")[0])
  );
  eventos.sort((a, b) => a.ev.fechaAplicacion.localeCompare(b.ev.fechaAplicacion));

  const avisosHijos = avisos.filter(
    (a) => !a.niveles || a.niveles.length === 0 || hijos.some((h) => h.nivel && a.niveles.includes(h.nivel))
  );
  const { nuevos, marcarVistos } = useAvisosNuevos(perfil.uid, avisosHijos, !cargando);
  useEffect(() => {
    if (vista === "avisos" || vista === "publicacion") marcarVistos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista]);
  const AVISOS_N = { ...AVISOS, contador: nuevos };

  const proxima = proximaEvaluacion(eventos);
  const chipsHoy: ChipHoy[] = [];
  if (proxima)
    chipsHoy.push({
      icono: "fa-regular fa-calendar",
      texto: `${proxima.curso}: ${proxima.nombre} ${t(textoDias(proxima.dias))}`,
      destino: "calendario",
    });
  if (nuevos > 0) chipsHoy.push({ icono: "fa-regular fa-newspaper", texto: `${nuevos} ${t("avisos nuevos")}`, destino: "avisos" });
  if (noLeidos > 0) chipsHoy.push({ icono: "fa-regular fa-comment-dots", texto: `${noLeidos} ${t("mensajes sin leer")}`, destino: "mensajes" });

  const pestanas = [INICIO, HIJOS, RESUMEN, CALENDARIO, AVISOS_N, RUTAS, DICC, { ...MENSAJES, contador: noLeidos }];
  const inferior = [HIJOS, { ...MENSAJES, contador: noLeidos }, INICIO, AVISOS_N];
  const lateral = [HIJOS, RESUMEN, CALENDARIO, TAREAS, AVISOS_N, COMEDOR, CITAS, ENCUESTAS, RUTAS, DICC, { ...MENSAJES, contador: noLeidos }];
  const accesos: Acceso[] = [
    { ...HIJOS, categoria: "academico", favoritoPorDefecto: true },
    { ...RESUMEN, categoria: "academico", favoritoPorDefecto: true },
    { ...CALENDARIO, categoria: "academico", favoritoPorDefecto: true },
    { ...AVISOS_N, categoria: "general", favoritoPorDefecto: true },
    { ...RUTAS, categoria: "general", favoritoPorDefecto: true },
    { ...TAREAS, categoria: "academico", favoritoPorDefecto: true },
    { ...COMEDOR, categoria: "general", favoritoPorDefecto: false },
    { ...CITAS, categoria: "general", favoritoPorDefecto: false },
    { ...ENCUESTAS, categoria: "general", favoritoPorDefecto: false },
    { ...DICC, categoria: "general", favoritoPorDefecto: false },
    { ...MENSAJES, contador: noLeidos, categoria: "general", favoritoPorDefecto: true },
  ];

  function abrirAviso(a: Aviso) {
    setAvisoAbierto(a);
    setVista("publicacion");
    window.scrollTo({ top: 0 });
  }

  return (
    <Carcasa
      perfil={perfil}
      textoBanner="Bienvenido a CTP Acosta. Aquí puedes seguir las notas, evaluaciones y avisos de tus hijos."
      botonBanner={{ etiqueta: "Ver resumen familiar", destino: "resumen" }}
      pestanas={pestanas}
      inferior={inferior}
      lateral={lateral}
      vista={vista === "publicacion" ? "avisos" : vista}
      onIr={(id) => setVista(id as Vista)}
      onSalir={onSalir}
    >
      {cargando && <Esqueleto />}
      {error && <p className="ci-error" role="alert">{error}</p>}

      {vista === "inicio" && !cargando && (
        <>
          <Saludo nombre={perfil.nombre} chips={chipsHoy} onIr={(id) => setVista(id as Vista)} />
          <AlertasEncargado correo={perfil.correo} />
          <Accesos uid={perfil.uid} accesos={accesos} onIr={(id) => setVista(id as Vista)} />
          <div className="ci-h-fila">
            <h3>{t("Últimas publicaciones")}</h3>
          </div>
          {avisosHijos.length === 0 && <p className="ci-vacio">{t("No hay publicaciones.")}</p>}
          {avisosHijos.slice(0, 3).map((a) => (
            <TarjetaAviso key={a.id} aviso={a} onAbrir={abrirAviso} />
          ))}
        </>
      )}

      {vista === "hijos" && !cargando && (
        <>
          <h2 className="ci-h">{t("Mis hijos")}</h2>
          {hijos.length === 0 && (
            <p className="ci-vacio">
              {t("Aún no hay estudiantes vinculados a tu correo. Consulta con administración.")}
            </p>
          )}
          {hijos.length > 1 && (
            <label className="ci-campo" style={{ marginBottom: 14 }}>
              <span>{t("Estudiante")}</span>
              <select className="ci-input" value={hijoSel} onChange={(e) => setHijoSel(e.target.value)}>
                {hijos.map((h) => (
                  <option key={h.uid} value={h.uid}>
                    {h.nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
          {hijo && (
            <>
              <div className="ci-card">
                <strong>{hijo.nombre}</strong>
                <small style={{ display: "block" }}>
                  {hijo.nivel ? `${hijo.nivel}°` : ""}
                  {hijo.grupo ? ` · Grupo ${hijo.grupo}` : ""}
                </small>
              </div>
              {(() => {
                const r = resumenNotas(cursosDe(hijo), notasPorHijo[hijo.uid] ?? []);
                return (
                  <>
                    <ListaNotas filas={r.filas} promedioGeneral={r.promedioGeneral} />
                    <BotonBoletin
                      estudiante={hijo}
                      filas={r.filas}
                      promedioGeneral={r.promedioGeneral}
                      asistencia={asistenciaPorHijo[hijo.uid] ?? []}
                    />
                  </>
                );
              })()}
              <h2 className="ci-h" style={{ marginTop: 22 }}>
                {t("Asistencia")}
              </h2>
              <AsistenciaVista
                registros={asistenciaPorHijo[hijo.uid] ?? []}
                cursos={cursos}
                estudiante={{ uid: hijo.uid, nombre: hijo.nombre }}
                quien={{ uid: perfil.uid, nombre: perfil.nombre }}
              />
              <Logros estudianteId={hijo.uid} titulo={false} />
              <SeguimientoHijo estudianteId={hijo.uid} />
            </>
          )}
        </>
      )}

      {vista === "resumen" && !cargando && (
        <>
          <h2 className="ci-h">{t("Resumen familiar")}</h2>
          {hijos.length === 0 && <p className="ci-vacio">{t("No hay estudiantes vinculados.")}</p>}
          {hijos.map((h) => {
            const r = resumenNotas(cursosDe(h), notasPorHijo[h.uid] ?? []);
            return (
              <div
                className="ci-pub"
                key={h.uid}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setHijoSel(h.uid);
                  setVista("hijos");
                }}
              >
                <div className="ico">
                  <i className="fa-solid fa-user-graduate" />
                </div>
                <div className="txt">
                  <div className="tit" style={{ textTransform: "none" }}>{h.nombre}</div>
                  <div className="aut">
                    {h.nivel ? `${h.nivel}°` : ""}
                    {h.grupo ? ` · ${h.grupo}` : ""}
                  </div>
                  <div className="pre">
                    Promedio general: {r.promedioGeneral === null ? "—" : r.promedioGeneral.toFixed(1)}
                  </div>
                </div>
                <div className="fec">
                  <i className="fa-solid fa-chevron-right" />
                </div>
              </div>
            );
          })}
        </>
      )}

      {vista === "calendario" && !cargando && (
        <>
          <h2 className="ci-h">{t("Calendario")}</h2>
          <ListaEventos eventos={eventos} />
        </>
      )}

      {vista === "avisos" && !cargando && (
        <>
          <h2 className="ci-h">{t("Avisos")}</h2>
          {avisosHijos.length === 0 && <p className="ci-vacio">{t("No hay publicaciones.")}</p>}
          {avisosHijos.map((a) => (
            <TarjetaAviso key={a.id} aviso={a} onAbrir={abrirAviso} />
          ))}
        </>
      )}

      {vista === "publicacion" && avisoAbierto && (
        <DetalleAviso aviso={avisoAbierto} onVolver={() => setVista("avisos")} />
      )}

      {vista === "tareas" && (
        <Tareas perfil={perfil} cursosIds={new Set(hijos.flatMap((h) => cursosDe(h).map((c) => c.id)))} />
      )}
      {vista === "comedor" && <Comedor puedeEditar={false} />}
      {vista === "citas" && <Citas perfil={perfil} />}
      {vista === "encuestas" && <Encuestas perfil={perfil} />}

      {vista === "diccionario" && <Diccionario perfil={perfil} puedeEditar={false} />}

      {vista === "rutas" && (
        <>
          <h2 className="ci-h">{t("Rutas de bus")}</h2>
          <RutasVista />
        </>
      )}

      {vista === "mensajes" && <Mensajes perfil={perfil} onNoLeidos={setNoLeidos} />}
    </Carcasa>
  );
}
