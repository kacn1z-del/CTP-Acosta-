import { useEffect, useMemo, useState } from "react";
import type { Aviso, Curso, Nota, Periodo, Usuario } from "../types";
import { obtenerAvisos, obtenerCursos, obtenerNotasDeEstudiante } from "../lib/datos";
import { estadoAcademico, promedioPeriodos, type EstadoAcademico } from "../lib/mep";
import "../estilos-inicio.css";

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

type Vista = "inicio" | "notas" | "carnet" | "avisos";

type Acceso = {
  vista: Vista;
  nombre: string;
  icono: string;
  favorito: boolean;
};

const ACCESOS: Acceso[] = [
  { vista: "avisos", nombre: "Publicaciones", icono: "fa-regular fa-newspaper", favorito: true },
  { vista: "notas", nombre: "Notas", icono: "fa-solid fa-chart-simple", favorito: true },
  { vista: "carnet", nombre: "Carnet", icono: "fa-regular fa-id-card", favorito: true },
];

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
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [vista, setVista] = useState<Vista>("inicio");
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [opcionesAbiertas, setOpcionesAbiertas] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "general">("todos");
  const [carnetReverso, setCarnetReverso] = useState(false);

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
      } finally {
        if (!cancelado) setCargando(false);
      }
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

  const favoritos = ACCESOS.filter((a) => a.favorito);
  const masAccesos = ACCESOS.filter((a) => {
    if (a.favorito) return false;
    if (filtro === "general" && a.vista !== "inicio") return false;
    return a.nombre.toLowerCase().includes(busqueda.trim().toLowerCase());
  });

  function ir(v: Vista) {
    setVista(v);
    setMenuAbierto(false);
    setOpcionesAbiertas(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const iniciales = perfil.nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();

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

  return (
    <div className="ci">
      <div className="ci-col">
        {/* Encabezado */}
        <header className="ci-top">
          <div className="ci-barra">
            <button className="ci-icon-btn" aria-label="Menú" onClick={() => setMenuAbierto(true)}>
              <i className="fa-solid fa-bars" />
            </button>
            <div className="ci-marca">
              <b>CTP</b> Acosta
            </div>
            <button
              className="ci-icon-btn"
              aria-label="Opciones"
              onClick={() => setOpcionesAbiertas((v) => !v)}
            >
              <i className="fa-solid fa-ellipsis-vertical" />
            </button>
            {opcionesAbiertas && (
              <div className="ci-menu-op">
                <button onClick={onSalir}>
                  <i className="fa-solid fa-right-from-bracket" /> Cerrar sesión
                </button>
              </div>
            )}
          </div>
          <img className="ci-escudo" src="/img/Layer_2.png" alt="Escudo CTP Acosta" />
          <h1 className="ci-colegio">Colegio Técnico Profesional de Acosta</h1>
        </header>

        <div className="ci-cuerpo">
          {/* Banner */}
          <section className="ci-banner">
            <h2>Hola, {perfil.nombre.toUpperCase()}</h2>
            <p>
              Bienvenido a Campus CTP Acosta. Aquí puedes acceder rápidamente a tus herramientas y
              gestionar todo en un solo lugar.
            </p>
            <button className="ci-btn" onClick={() => ir("notas")}>
              Ir a Mis notas <i className="fa-solid fa-arrow-right" />
            </button>
          </section>

          {/* Pestañas */}
          <nav className="ci-tabs" aria-label="Secciones">
            <button
              className={`ci-tab${vista === "inicio" ? " activa" : ""}`}
              onClick={() => ir("inicio")}
            >
              <i className="fa-solid fa-house" /> Inicio
            </button>
            <button
              className={`ci-tab${vista === "notas" ? " activa" : ""}`}
              onClick={() => ir("notas")}
            >
              <i className="fa-solid fa-chart-pie" /> Mis notas
            </button>
            <button
              className={`ci-tab${vista === "carnet" ? " activa" : ""}`}
              onClick={() => ir("carnet")}
            >
              <i className="fa-regular fa-id-card" /> Carnet
            </button>
          </nav>
          <hr className="ci-sep" />

          {cargando && <p className="ci-vacio">Cargando tus datos...</p>}
          {error && <p className="ci-error">{error}</p>}

          {/* INICIO */}
          {vista === "inicio" && (
            <>
              <h2 className="ci-h">
                <i className="fa-solid fa-star" /> Favoritos
              </h2>
              <div className="ci-grid">
                {favoritos.map((a) => (
                  <button className="ci-acceso" key={a.vista} onClick={() => ir(a.vista)}>
                    <span className="ico">
                      <i className={a.icono} />
                    </span>
                    <span className="nom">{a.nombre}</span>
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
                <button className="ci-link" onClick={() => ir("avisos")}>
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

          {/* CARNET */}
          {vista === "carnet" && (
            <>
              <h2 className="ci-h">Mi carnet</h2>
              <div className="ci-carnet-wrap">
                <div className="ci-carnet" onClick={() => setCarnetReverso((v) => !v)}>
                  {!carnetReverso ? (
                    <>
                      <div className="ci-carnet-cab">
                        <img src="/img/Layer_2.png" alt="Escudo" />
                        <div className="col">Colegio Técnico Profesional de Acosta</div>
                        <div className="lema">Verdad y Luz · Desde 1966</div>
                      </div>
                      <div className="ci-foto">{iniciales}</div>
                      <div className="ci-carnet-cuerpo">
                        <div className="nom">{perfil.nombre}</div>
                        <span className="ci-rol">Estudiante</span>
                        <div className="ci-datos">
                          {perfil.nivel && (
                            <div>
                              <small>Nivel</small>
                              <b>{perfil.nivel}°</b>
                            </div>
                          )}
                          <div>
                            <small>Correo institucional</small>
                            <b>{perfil.correo}</b>
                          </div>
                        </div>
                      </div>
                      <div className="ci-carnet-pie">CTP ACOSTA · CARNET DIGITAL</div>
                    </>
                  ) : (
                    <>
                      <div className="ci-carnet-cab" style={{ paddingBottom: 18 }}>
                        <div className="col">Validación de carnet</div>
                      </div>
                      <div className="legal">
                        <div className="lema">Verdad y Luz</div>
                        <div>
                          Este carnet es personal e intransferible. Si lo encuentras, repórtalo al
                          Colegio Técnico Profesional de Acosta.
                        </div>
                      </div>
                      <div className="ci-carnet-pie">VERDAD Y LUZ</div>
                    </>
                  )}
                </div>
                <button className="ci-girar" onClick={() => setCarnetReverso((v) => !v)}>
                  <i className="fa-solid fa-rotate" /> Girar
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Barra inferior */}
      <div className="ci-nav">
        <div className="ci-nav-in">
          <button
            className={vista === "carnet" ? "activa" : ""}
            aria-label="Carnet"
            onClick={() => ir("carnet")}
          >
            <i className="fa-regular fa-id-card" />
          </button>
          <button
            className={vista === "notas" ? "activa" : ""}
            aria-label="Notas"
            onClick={() => ir("notas")}
          >
            <i className="fa-regular fa-comment-dots" />
          </button>
          <button
            className={vista === "inicio" ? "activa" : ""}
            aria-label="Inicio"
            onClick={() => ir("inicio")}
          >
            <i className="fa-solid fa-house" />
          </button>
          <button
            className={vista === "avisos" ? "activa" : ""}
            aria-label="Publicaciones"
            onClick={() => ir("avisos")}
          >
            <i className="fa-regular fa-envelope" />
          </button>
          <button aria-label="Perfil" onClick={() => setMenuAbierto(true)}>
            <i className="fa-regular fa-user" />
          </button>
        </div>
      </div>

      {/* Menú lateral */}
      {menuAbierto && (
        <>
          <div className="ci-velo" onClick={() => setMenuAbierto(false)} />
          <aside className="ci-drawer">
            <div className="marca">
              <b>CTP</b> Acosta
            </div>
            <div className="caja">
              <img src="/img/Layer_2.png" alt="Escudo CTP Acosta" />
            </div>
            <hr />
            <button onClick={() => ir("avisos")}>
              <i className="fa-regular fa-newspaper" /> Publicaciones
            </button>
            <button onClick={() => ir("notas")}>
              <i className="fa-solid fa-chart-simple" /> Notas
            </button>
            <button onClick={() => ir("carnet")}>
              <i className="fa-regular fa-id-card" /> Carnet
            </button>
            <button onClick={onSalir}>
              <i className="fa-solid fa-right-from-bracket" /> Cerrar sesión
            </button>
          </aside>
        </>
      )}
    </div>
  );
}
