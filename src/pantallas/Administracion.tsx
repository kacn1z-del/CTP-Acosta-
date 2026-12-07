import { useEffect, useState, type FormEvent } from "react";
import type { Curso, Dia, Leccion, Nivel, Periodo, Rol, Ruta, Usuario } from "../types";
import { obtenerCursos, obtenerPreregistros, obtenerUsuarios, type Preregistro } from "../lib/datos";
import { crearCurso, eliminarPreregistro, guardarNota, guardarPreregistro } from "../lib/admin";
import { notaValida } from "../lib/mep";
import Carcasa, { type ItemNav } from "../componentes/Carcasa";
import { agregarLeccion, obtenerHorario, quitarLeccion } from "../lib/campus";
import FormAviso from "../componentes/FormAviso";
import Mensajes from "../componentes/Mensajes";
import Diccionario from "../componentes/Diccionario";
import RutasAdmin from "../componentes/RutasAdmin";
import { obtenerRutasUnaVez as obtenerRutas } from "../lib/rutas";
import HorarioVista, { DIAS, ordenarLecciones } from "../componentes/HorarioVista";
import { useIdioma } from "../lib/idiomas";
import Comedor from "../componentes/Comedor";
import Citas from "../componentes/Citas";
import Encuestas from "../componentes/Encuestas";

import Seguimiento from "../componentes/Seguimiento";

type Seccion = "personas" | "cursos" | "notas" | "horarios" | "seguimiento" | "comedor" | "citas" | "encuestas" | "rutas" | "diccionario" | "avisos" | "mensajes";

const PERSONAS: ItemNav = { id: "personas", etiqueta: "Personas", icono: "fa-solid fa-users" };
const CURSOS: ItemNav = { id: "cursos", etiqueta: "Cursos", icono: "fa-solid fa-book-open" };
const NOTAS: ItemNav = { id: "notas", etiqueta: "Notas", icono: "fa-solid fa-chart-simple" };
const HORARIOS: ItemNav = { id: "horarios", etiqueta: "Horarios", icono: "fa-regular fa-clock" };
const MENSAJES: ItemNav = { id: "mensajes", etiqueta: "Mensajes", icono: "fa-regular fa-comment-dots" };
const RUTAS: ItemNav = { id: "rutas", etiqueta: "Rutas de bus", icono: "fa-solid fa-bus" };
const DICC: ItemNav = { id: "diccionario", etiqueta: "Diccionario", icono: "fa-solid fa-language" };
const SEGUIMIENTO: ItemNav = { id: "seguimiento", etiqueta: "Seguimiento", icono: "fa-solid fa-user-shield" };
const TAREAS: ItemNav = { id: "tareas", etiqueta: "Tareas", icono: "fa-solid fa-list-check" };
const COMEDOR: ItemNav = { id: "comedor", etiqueta: "Comedor", icono: "fa-solid fa-utensils" };
const CITAS: ItemNav = { id: "citas", etiqueta: "Citas", icono: "fa-regular fa-calendar-plus" };
const ENCUESTAS: ItemNav = { id: "encuestas", etiqueta: "Encuestas", icono: "fa-solid fa-square-poll-vertical" };
const AVISOS: ItemNav = { id: "avisos", etiqueta: "Avisos", icono: "fa-regular fa-newspaper" };

const MENU = [PERSONAS, CURSOS, NOTAS, HORARIOS, SEGUIMIENTO, COMEDOR, CITAS, ENCUESTAS, RUTAS, DICC, AVISOS, MENSAJES];

const NIVELES: Nivel[] = [7, 8, 9, 10, 11, 12];
const PERIODOS: Periodo[] = [1, 2, 3];
const ROLES: Rol[] = ["estudiante", "encargado", "chofer", "profesor", "administrativo"];
const ETIQUETA_ROL: Record<Rol, string> = {
  estudiante: "Estudiante",
  encargado: "Encargado",
  chofer: "Chofer",
  profesor: "Profesor",
  administrativo: "Administrativo",
};

type Props = {
  perfil: Usuario;
  onSalir: () => void;
};

export default function Administracion({ perfil, onSalir }: Props) {
  const { t } = useIdioma();
  const [seccion, setSeccion] = useState<Seccion>("personas");
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [preregistros, setPreregistros] = useState<Preregistro[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Persona
  const [correo, setCorreo] = useState("");
  const [nombre, setNombre] = useState("");
  const [rol, setRol] = useState<Rol>("estudiante");
  const [nivelPersona, setNivelPersona] = useState<Nivel>(11);
  const [grupoPersona, setGrupoPersona] = useState("");
  const [encargadoCorreo, setEncargadoCorreo] = useState("");
  const [rutaPersona, setRutaPersona] = useState("");
  const [rutas, setRutas] = useState<Ruta[]>([]);

  // Horarios
  const [grupoHor, setGrupoHor] = useState("");
  const [lecciones, setLecciones] = useState<Leccion[]>([]);
  const [dia, setDia] = useState<Dia>("Lunes");
  const [inicio, setInicio] = useState("07:00");
  const [fin, setFin] = useState("07:40");
  const [materia, setMateria] = useState("");
  const [aula, setAula] = useState("");

  // Curso
  const [nombreCurso, setNombreCurso] = useState("");
  const [nivelCurso, setNivelCurso] = useState<Nivel>(11);
  const [grupo, setGrupo] = useState("");
  const [profesorId, setProfesorId] = useState("");
  const [especialidad, setEspecialidad] = useState(false);

  // Nota
  const [estudianteId, setEstudianteId] = useState("");
  const [cursoId, setCursoId] = useState("");
  const [periodo, setPeriodo] = useState<Periodo>(1);
  const [valor, setValor] = useState("");

  const estudiantes = usuarios.filter((u) => u.rol === "estudiante");
  const profesores = usuarios.filter((u) => u.rol === "profesor");
  const pendientes = preregistros.filter(
    (p) => !usuarios.some((u) => u.correo.toLowerCase() === p.correo)
  );

  async function recargar() {
    try {
      const [u, p, c] = await Promise.all([obtenerUsuarios(), obtenerPreregistros(), obtenerCursos()]);
      setUsuarios(u);
      setPreregistros(p);
      setCursos(c);
    } catch (e) {
      console.error(e);
      setError("No se pudieron cargar los datos.");
    }
    obtenerRutas()
      .then(setRutas)
      .catch((e) => console.error(e)); // si las reglas aún no permiten rutas, el resto sigue funcionando
  }

  useEffect(() => {
    recargar();
  }, []);

  async function ejecutar(accion: () => Promise<void>, ok: string) {
    setError(null);
    setMensaje(null);
    setEnviando(true);
    try {
      await accion();
      setMensaje(ok);
      await recargar();
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Ocurrió un error.");
    } finally {
      setEnviando(false);
    }
  }

  function cambiarSeccion(id: string) {
    setSeccion(id as Seccion);
    setMensaje(null);
    setError(null);
  }

  function guardarPersona(e: FormEvent) {
    e.preventDefault();
    if (!correo.includes("@")) {
      setError("Escribe un correo válido.");
      return;
    }
    if (!nombre.trim()) {
      setError("Escribe el nombre completo.");
      return;
    }
    ejecutar(
      async () => {
        await guardarPreregistro(
          correo,
          nombre,
          rol,
          rol === "estudiante" ? nivelPersona : undefined,
          rol === "estudiante" ? grupoPersona.trim() || undefined : undefined,
          rol === "estudiante" ? encargadoCorreo.trim().toLowerCase() || undefined : undefined,
          rol === "chofer" ? rutaPersona || undefined : undefined
        );
        setCorreo("");
        setNombre("");
        setGrupoPersona("");
        setEncargadoCorreo("");
        setRutaPersona("");
      },
      "Persona registrada. Al entrar con su correo, su perfil se creará con el rol asignado."
    );
  }

  const grupos = Array.from(new Set(cursos.map((c) => c.grupo).filter(Boolean))).sort();

  async function cargarHorario(g: string) {
    setGrupoHor(g);
    setLecciones([]);
    if (!g.trim()) return;
    try {
      setLecciones(await obtenerHorario(g));
    } catch (e) {
      console.error(e);
      setError("No se pudo cargar el horario.");
    }
  }

  function agregarLeccionForm(e: FormEvent) {
    e.preventDefault();
    if (!grupoHor.trim() || !materia.trim()) {
      setError("Escribe el grupo y la materia.");
      return;
    }
    const nueva: Leccion = { dia, inicio, fin, materia: materia.trim(), ...(aula.trim() ? { aula: aula.trim() } : {}) };
    ejecutar(async () => {
      await agregarLeccion(grupoHor, nueva);
      setMateria("");
      setAula("");
      setLecciones(await obtenerHorario(grupoHor));
    }, "Lección agregada.");
  }

  function quitarLeccionForm(l: Leccion) {
    ejecutar(async () => {
      await quitarLeccion(grupoHor, l);
      setLecciones(await obtenerHorario(grupoHor));
    }, "Lección eliminada.");
  }

  function eliminarPendiente(correoPendiente: string) {
    if (!window.confirm(`¿Eliminar el preregistro de ${correoPendiente}?`)) return;
    ejecutar(() => eliminarPreregistro(correoPendiente), "Preregistro eliminado.");
  }

  function guardarCursoForm(e: FormEvent) {
    e.preventDefault();
    if (!nombreCurso.trim()) {
      setError("Escribe el nombre del curso.");
      return;
    }
    ejecutar(
      async () => {
        await crearCurso(nombreCurso, nivelCurso, grupo, profesorId, especialidad);
        setNombreCurso("");
        setGrupo("");
        setProfesorId("");
        setEspecialidad(false);
      },
      "Curso creado."
    );
  }

  function guardarNotaForm(e: FormEvent) {
    e.preventDefault();
    const numero = Number(valor.replace(",", "."));
    if (!estudianteId || !cursoId) {
      setError("Elige estudiante y curso.");
      return;
    }
    if (valor.trim() === "" || !notaValida(numero)) {
      setError("La nota debe estar entre 0 y 100.");
      return;
    }
    ejecutar(
      async () => {
        await guardarNota(estudianteId, cursoId, periodo, numero);
        setValor("");
      },
      "Nota guardada."
    );
  }

  return (
    <Carcasa
      perfil={perfil}
      textoBanner="Panel de administración de CTP Acosta. Registra personas, crea cursos, ingresa notas y publica avisos."
      pestanas={MENU}
      inferior={MENU}
      lateral={MENU}
      vista={seccion}
      onIr={cambiarSeccion}
      onSalir={onSalir}
    >
      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {error && <p className="ci-error" role="alert">{error}</p>}

      {seccion === "personas" && (
        <>
          <section className="ci-card">
            <h2 className="ci-h2">{t("Registrar persona")}</h2>
            <form className="ci-form" onSubmit={guardarPersona}>
              <label className="ci-campo">
                <span>{t("Correo")}</span>
                <input
                  className="ci-input"
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="nombre@mep.go.cr"
                />
              </label>
              <label className="ci-campo">
                <span>{t("Nombre completo")}</span>
                <input className="ci-input" value={nombre} onChange={(e) => setNombre(e.target.value)} />
              </label>
              <label className="ci-campo">
                <span>{t("Rol")}</span>
                <select className="ci-input" value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {t(ETIQUETA_ROL[r])}
                    </option>
                  ))}
                </select>
              </label>
              {rol === "estudiante" && (
                <label className="ci-campo">
                  <span>{t("Nivel")}</span>
                  <select
                    className="ci-input"
                    value={nivelPersona}
                    onChange={(e) => setNivelPersona(Number(e.target.value) as Nivel)}
                  >
                    {NIVELES.map((n) => (
                      <option key={n} value={n}>
                        {n}°
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {rol === "estudiante" && (
                <>
                  <label className="ci-campo">
                    <span>{t("Grupo (ej. 11-2)")}</span>
                    <input
                      className="ci-input"
                      list="lista-grupos"
                      value={grupoPersona}
                      onChange={(e) => setGrupoPersona(e.target.value)}
                    />
                  </label>
                  <label className="ci-campo">
                    <span>{t("Correo del encargado (opcional)")}</span>
                    <input
                      className="ci-input"
                      type="email"
                      value={encargadoCorreo}
                      onChange={(e) => setEncargadoCorreo(e.target.value)}
                    />
                  </label>
                </>
              )}
              {rol === "chofer" && (
                <label className="ci-campo">
                  <span>{t("Ruta")}</span>
                  <select className="ci-input" value={rutaPersona} onChange={(e) => setRutaPersona(e.target.value)}>
                    <option value="">{t("Sin asignar")}</option>
                    {rutas.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nombre} · {r.placa}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button className="ci-btn bloque" type="submit" disabled={enviando}>
                {t("Guardar")}
              </button>
            </form>
          </section>

          <section className="ci-card">
            <h2 className="ci-h2">{t("Pendientes de primer ingreso")}</h2>
            {pendientes.length === 0 && <p className="ci-vacio">{t("No hay pendientes.")}</p>}
            {pendientes.map((p) => (
              <div className="ci-item" key={p.correo}>
                <strong>{p.nombre || p.correo}</strong>
                <small>
                  {p.correo} · {t(ETIQUETA_ROL[p.rol])}
                  {p.nivel ? ` · ${p.nivel}°` : ""}
                  {p.grupo ? ` · ${p.grupo}` : ""}
                </small>
                <button
                  className="ci-btn-sec"
                  onClick={() => eliminarPendiente(p.correo)}
                  disabled={enviando}
                >
                  {t("Eliminar")}
                </button>
              </div>
            ))}
          </section>

          <section className="ci-card">
            <h2 className="ci-h2">{t("Personas registradas")}</h2>
            {usuarios.map((u) => (
              <div className="ci-item" key={u.uid}>
                <strong>{u.nombre}</strong>
                <small>
                  {u.correo} · {t(ETIQUETA_ROL[u.rol])}
                  {u.nivel ? ` · ${u.nivel}°` : ""}
                </small>
              </div>
            ))}
          </section>
        </>
      )}

      {seccion === "cursos" && (
        <>
          <section className="ci-card">
            <h2 className="ci-h2">{t("Crear curso")}</h2>
            <form className="ci-form" onSubmit={guardarCursoForm}>
              <label className="ci-campo">
                <span>{t("Nombre del curso")}</span>
                <input
                  className="ci-input"
                  value={nombreCurso}
                  onChange={(e) => setNombreCurso(e.target.value)}
                />
              </label>
              <label className="ci-campo">
                <span>{t("Nivel")}</span>
                <select
                  className="ci-input"
                  value={nivelCurso}
                  onChange={(e) => setNivelCurso(Number(e.target.value) as Nivel)}
                >
                  {NIVELES.map((n) => (
                    <option key={n} value={n}>
                      {n}°
                    </option>
                  ))}
                </select>
              </label>
              <label className="ci-campo">
                <span>{t("Grupo")}</span>
                <input
                  className="ci-input"
                  value={grupo}
                  onChange={(e) => setGrupo(e.target.value)}
                  placeholder="11-2"
                />
              </label>
              <label className="ci-campo">
                <span>{t("Profesor")}</span>
                <select className="ci-input" value={profesorId} onChange={(e) => setProfesorId(e.target.value)}>
                  <option value="">{t("Sin asignar")}</option>
                  {profesores.map((p) => (
                    <option key={p.uid} value={p.uid}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ci-check">
                <input
                  type="checkbox"
                  checked={especialidad}
                  onChange={(e) => setEspecialidad(e.target.checked)}
                />
                {t("Especialidad técnica")}
              </label>
              <button className="ci-btn bloque" type="submit" disabled={enviando}>
                {t("Crear curso")}
              </button>
            </form>
          </section>

          <section className="ci-card">
            <h2 className="ci-h2">{t("Cursos")}</h2>
            {cursos.length === 0 && <p className="ci-vacio">{t("Aún no hay cursos.")}</p>}
            {cursos.map((c) => (
              <div className="ci-item" key={c.id}>
                <strong>{c.nombre}</strong>
                <small>
                  {c.nivel}° · Grupo {c.grupo}
                  {c.especialidadTecnica ? ` · ${t("Especialidad técnica")}` : ""}
                </small>
              </div>
            ))}
          </section>
        </>
      )}

      {seccion === "notas" && (
        <section className="ci-card">
          <h2 className="ci-h2">{t("Registrar nota")}</h2>
          <form className="ci-form" onSubmit={guardarNotaForm}>
            <label className="ci-campo">
              <span>{t("Estudiante")}</span>
              <select className="ci-input" value={estudianteId} onChange={(e) => setEstudianteId(e.target.value)}>
                <option value="">{t("Elige un estudiante")}</option>
                {estudiantes.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.nombre}
                    {u.nivel ? ` · ${u.nivel}°` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="ci-campo">
              <span>{t("Curso")}</span>
              <select className="ci-input" value={cursoId} onChange={(e) => setCursoId(e.target.value)}>
                <option value="">{t("Elige un curso")}</option>
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} · {c.nivel}° {c.grupo}
                  </option>
                ))}
              </select>
            </label>
            <label className="ci-campo">
              <span>{t("Periodo")}</span>
              <select
                className="ci-input"
                value={periodo}
                onChange={(e) => setPeriodo(Number(e.target.value) as Periodo)}
              >
                {PERIODOS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="ci-campo">
              <span>{t("Nota (0 a 100)")}</span>
              <input
                className="ci-input"
                inputMode="decimal"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
            </label>
            <button className="ci-btn bloque" type="submit" disabled={enviando}>
              {t("Guardar nota")}
            </button>
          </form>
        </section>
      )}

      {seccion === "horarios" && (
        <>
          <section className="ci-card">
            <h2 className="ci-h2">{t("Horario por grupo")}</h2>
            <form className="ci-form" onSubmit={agregarLeccionForm}>
              <label className="ci-campo">
                <span>{t("Grupo")}</span>
                <input
                  className="ci-input"
                  list="lista-grupos"
                  value={grupoHor}
                  onChange={(e) => cargarHorario(e.target.value)}
                  placeholder="11-2"
                />
              </label>
              <label className="ci-campo">
                <span>{t("Día")}</span>
                <select className="ci-input" value={dia} onChange={(e) => setDia(e.target.value as Dia)}>
                  {DIAS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ci-campo">
                <span>{t("Inicio")}</span>
                <input className="ci-input" type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} />
              </label>
              <label className="ci-campo">
                <span>{t("Fin")}</span>
                <input className="ci-input" type="time" value={fin} onChange={(e) => setFin(e.target.value)} />
              </label>
              <label className="ci-campo">
                <span>{t("Materia")}</span>
                <input className="ci-input" value={materia} onChange={(e) => setMateria(e.target.value)} />
              </label>
              <label className="ci-campo">
                <span>{t("Aula (opcional)")}</span>
                <input className="ci-input" value={aula} onChange={(e) => setAula(e.target.value)} />
              </label>
              <button className="ci-btn bloque" type="submit" disabled={enviando}>
                {t("Agregar lección")}
              </button>
            </form>
          </section>
          {lecciones.length > 0 && (
            <>
              <div className="ci-h-fila">
                <h3>Horario del grupo {grupoHor}</h3>
              </div>
              <HorarioVista lecciones={lecciones} />
              <section className="ci-card">
                <h2 className="ci-h2">{t("Quitar lecciones")}</h2>
                {ordenarLecciones(lecciones).map((l, i) => (
                  <div className="ci-item" key={i}>
                    <strong>
                      {l.dia} {l.inicio}–{l.fin}
                    </strong>
                    <small>{l.materia}</small>
                    <button className="ci-btn-sec" onClick={() => quitarLeccionForm(l)} disabled={enviando}>
                      {t("Eliminar")}
                    </button>
                  </div>
                ))}
              </section>
            </>
          )}
        </>
      )}

      {seccion === "rutas" && <RutasAdmin />}

      {seccion === "seguimiento" && <Seguimiento perfil={perfil} />}

      {seccion === "comedor" && <Comedor puedeEditar />}
      {seccion === "citas" && <Citas perfil={perfil} />}
      {seccion === "encuestas" && <Encuestas perfil={perfil} />}

      {seccion === "diccionario" && <Diccionario perfil={perfil} puedeEditar />}

      {seccion === "avisos" && <FormAviso autor={perfil.nombre} />}

      {seccion === "mensajes" && <Mensajes perfil={perfil} onNoLeidos={() => {}} />}

      <datalist id="lista-grupos">
        {grupos.map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>
    </Carcasa>
  );
}
