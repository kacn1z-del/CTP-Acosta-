import { useEffect, useMemo, useState } from "react";
import type { Aviso, Curso, Evaluacion, Nota, Periodo, Usuario } from "../types";
import { obtenerAvisos, obtenerCursos, obtenerNotasDeEstudiante } from "../lib/datos";
import { obtenerEvaluaciones, hoyISO } from "../lib/campus";
import { parsearFechaISO } from "../lib/evaluaciones";
import { estadoAcademico, promedioPeriodos, type EstadoAcademico } from "../lib/mep";
import Carcasa, { type ItemNav } from "../componentes/Carcasa";
import Carnet from "../componentes/Carnet";

const PERIODOS: Periodo[] = [1, 2, 3];

const ETIQUETA_PERIODO: Record<Periodo, string> = {
  1: "I",
  2: "II",
  3: "III",
};

const ETIQUETA_ESTADO: Record<EstadoAcademico, string> = {
  aprobado: "Aprobado",
  reprobado: "Reprobado",
  pendiente: "Pendiente",
};

const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

type Vista = "inicio" | "notas" | "calendario" | "carnet" | "avisos";

const INICIO: ItemNav = { id: "inicio", etiqueta: "Inicio", icono: "fa-solid fa-house" };
const NOTAS: ItemNav = { id: "notas", etiqueta: "Mis notas", icono: "fa-solid fa-chart-pie" };
const CALENDARIO: ItemNav = {
  id: "calendario",
  etiqueta: "Calendario",
  icono: "fa-regular fa-calendar",
};
const CARNET: ItemNav = { id: "carnet", etiqueta: "Carnet", icono: "fa-regular fa-id-card" };
const AVISOS: ItemNav = { id: "avisos", etiqueta: "Publicaciones", icono: "fa-regular fa-newspaper" };

const PESTANAS = [INICIO, NOTAS, CALENDARIO, CARNET];
const INFERIOR = [CARNET, CALENDARIO, INICIO, AVISOS];
const LATERAL = [AVISOS, CALENDARIO, NOTAS, CARNET];
const FAVORITOS = [AVISOS, NOTAS, CALENDARIO, CARNET];
const ACCESOS_EXTRA: ItemNav[] = [];

type Props = {
  perfil: Usuario;
  onSalir: () => void;
};

// "2026-11-06" -> "06/11"
function fechaCorta(fecha: string): string {
  const partes = fecha.split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}` : fecha;
}

export default function Inicio({ perfil, onSalir }: Props) {
  const [vista, setVista] = useState<Vista>("inicio");
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "general">("todos");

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

      // El calendario se carga aparte: si falla, el resto de la app sigue funcionando.
      try {
        const lista = await obtenerEvaluaciones();
        if (!cancelado) setEvaluaciones(lista);
      } catch (e) {
        console.error(e);
      }

      if (!cancelado) setCargando(false);
    }

    cargar();
    return () => {
      cancelado = true;
    };
  }, [perfil.uid]);

  const resumen = useMemo(() => {
    return cursos
      .map((curso) => {
        const notasCurso = notas.filter((n) => n.cursoId === curso.id);
        const valores = PERIODOS.map(
          (p) => notasCurso.find((n) => n.periodo === p)?.valor ?? null
        );
        const promedio = promedioPeriodos(valores);
        return { curso, valores, promedio, estado: estadoAcademico(promedio) };
      })
      .filter((fila) => fila.valores.some((v) => v !== null));
  }, [cursos, notas]);

  const promedioGeneral = promedioPeriodos(resumen.map((f) => f.promedio));

  const avisosVisibles = avisos.filter(
    (a) =>
      a.niveles.length === 0 ||
      (perfil.nivel !== undefined && a.niveles.includes(perfil.nivel))
  );

  // Evaluaciones de los cursos del nivel del estudiante.
  const eventos = useMemo(() => {
    const hoy = hoyISO();
    return evaluaciones
      .map((ev) => ({ ev, curso: cursos.find((c) => c.id === ev.cursoId) }))
      .filter((x) => x.curso && x.curso.nivel === perfil.nivel)
      .map((x) => ({ ...x, pasada: x.ev.fechaAplicacion < hoy }));
  }, [evaluaciones, cursos, perfil.nivel]);

  const proximos = eventos.filter((x) => !x.pasada);
  const pasados = eventos.filter((x) => x.pasada).reverse();

  // Por ahora todos los accesos son favoritos, así que esta lista queda vacía.
  const masAccesos = ACCESOS_EXTRA.filter((a) => {
    if (filtro === "general" && a.id !== "inicio") return false;
    return a.etiqueta.toLowerCase().includes(busqueda.trim().toLowerCase());
  });

  function tarjetaAviso(a: Aviso, completa = false) {
    return (
      <div className={`ci-pub${completa ? " completa" : ""}`} key={a.id}>
        <div className="ico">
          <i className="fa-regular fa-newspaper" />
        </div>
        <div className="txt">
          <div className="tit">{a.titulo}</div>
          <div className="aut">{a.publicadoPor}</div>
          <div className="pre">{a.texto}</div>
        </div>
        <div className="fec">{fechaCorta(a.fecha)}</div>
      </div>
    );
  }

  function tarjetaEvento(x: (typeof eventos)[number]) {
    const f = parsearFechaISO(x.ev.fechaAplicacion);
    return (
      <div className="ci-card ci-evento-card" key={x.ev.id} style={x.pasada ? { opacity: 0.55 } : undefined}>
        <div className="ci-evento">
          <div className="ci-fecha">
            <b>{f.getDate()}</b>
            <span>{MESES[f.getMonth()]}</span>
          </div>
          <div className="txt">
            <strong>{x.ev.nombre}</strong>
            <small>{x.curso?.nombre}</small>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Carcasa
      nombre={perfil.nombre}
      textoBanner="Bienvenido a Campus CTP Acosta. Aquí puedes acceder rápidamente a tus herramientas y gestionar todo en un solo lugar."
      botonBanner={{ etiqueta: "Ir a Mis notas", destino: "notas" }}
      pestanas={PESTANAS}
      inferior={INFERIOR}
      lateral={LATERAL}
      vista={vista}
      onIr={(id) => setVista(id as Vista)}
      onSalir={onSalir}
    >
      {cargando && <p className="ci-vacio">Cargando tus datos...</p>}
      {error && <p className="ci-error">{error}</p>}

      {/* INICIO */}
      {vista === "inicio" && (
        <>
          <h2 className="ci-h">
            <i className="fa-solid fa-star" /> Favoritos
          </h2>
          <div className="ci-grid">
            {FAVORITOS.map((a) => (
              <button className="ci-acceso" key={a.id} onClick={() => setVista(a.id as Vista)}>
                <span className="ico">
                  <i className={a.icono} />
                </span>
                <span className="nom">{a.etiqueta}</span>
                <span className="fav">
                  <i className="fa-solid fa-star" />
                </span>
              </button>
            ))}
          </div>

          <h2 className="ci-h" style={{ marginTop: 26 }}>
            Más accesos
          </h2>
          <label className="ci-buscar">
            <i className="fa-solid fa-magnifying-glass" />
            <input
              type="search"
              placeholder="Buscar un acceso"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </label>
          <div className="ci-chips">
            <button
              className={`ci-chip${filtro === "todos" ? " activa" : ""}`}
              onClick={() => setFiltro("todos")}
            >
              Todos
            </button>
            <button
              className={`ci-chip${filtro === "general" ? " activa" : ""}`}
              onClick={() => setFiltro("general")}
            >
              General
            </button>
          </div>
          <p className="ci-cuenta">{masAccesos.length} accesos disponibles</p>

          <div className="ci-h-fila">
            <h3>Publicaciones</h3>
            <button className="ci-link" onClick={() => setVista("avisos")}>
              Ver todas
            </button>
          </div>
          {!cargando && !error && avisosVisibles.length === 0 && (
            <p className="ci-vacio">No hay avisos para tu nivel.</p>
          )}
          {avisosVisibles.slice(0, 3).map((a) => tarjetaAviso(a))}
        </>
      )}

      {/* PUBLICACIONES */}
      {vista === "avisos" && (
        <>
          <h2 className="ci-h">Publicaciones</h2>
          {!cargando && !error && avisosVisibles.length === 0 && (
            <p className="ci-vacio">No hay avisos para tu nivel.</p>
          )}
          {avisosVisibles.map((a) => tarjetaAviso(a, true))}
        </>
      )}

      {/* NOTAS */}
      {vista === "notas" && !cargando && !error && (
        <>
          <h2 className="ci-h">Mis notas</h2>
          <div className="ci-prom">
            <small>Promedio general</small>
            <strong>{promedioGeneral === null ? "—" : promedioGeneral.toFixed(1)}</strong>
          </div>
          {resumen.length === 0 && <p className="ci-vacio">Aún no tienes notas registradas.</p>}
          {resumen.map((fila) => (
            <div className="ci-curso" key={fila.curso.id}>
              <div>
                <div className="nom">{fila.curso.nombre}</div>
                <div className="per">
                  {PERIODOS.map((p, i) => (
                    <span key={p}>
                      {ETIQUETA_PERIODO[p]}: {fila.valores[i] ?? "—"}
                    </span>
                  ))}
                </div>
              </div>
              <div className="der">
                <strong>{fila.promedio === null ? "—" : fila.promedio.toFixed(1)}</strong>
                <div>
                  <span className={`ci-est ${fila.estado}`}>{ETIQUETA_ESTADO[fila.estado]}</span>
                </div>
              </div>
            </div>
          ))}
        </>
      )}

      {/* CALENDARIO */}
      {vista === "calendario" && !cargando && (
        <>
          <h2 className="ci-h">Calendario</h2>
          {perfil.nivel === undefined && (
            <p className="ci-vacio">Tu perfil no tiene nivel asignado. Consulta con administración.</p>
          )}
          {perfil.nivel !== undefined && eventos.length === 0 && (
            <p className="ci-vacio">No hay evaluaciones programadas para tu nivel.</p>
          )}
          {proximos.length > 0 && (
            <>
              <div className="ci-h-fila" style={{ marginTop: 0 }}>
                <h3>Próximas</h3>
              </div>
              {proximos.map(tarjetaEvento)}
            </>
          )}
          {pasados.length > 0 && (
            <>
              <div className="ci-h-fila">
                <h3>Anteriores</h3>
              </div>
              {pasados.map(tarjetaEvento)}
            </>
          )}
        </>
      )}

      {/* CARNET */}
      {vista === "carnet" && <Carnet perfil={perfil} />}
    </Carcasa>
  );
}
