import { useEffect, useState, type FormEvent } from "react";
import type { Curso, Nivel, Periodo, Rol, Usuario } from "../types";
import { obtenerCursos, obtenerPreregistros, obtenerUsuarios, type Preregistro } from "../lib/datos";
import { crearCurso, eliminarPreregistro, guardarNota, guardarPreregistro } from "../lib/admin";
import { notaValida } from "../lib/mep";
import Carcasa, { type ItemNav } from "../componentes/Carcasa";
import FormAviso from "../componentes/FormAviso";

type Seccion = "personas" | "cursos" | "notas" | "avisos";

const PERSONAS: ItemNav = { id: "personas", etiqueta: "Personas", icono: "fa-solid fa-users" };
const CURSOS: ItemNav = { id: "cursos", etiqueta: "Cursos", icono: "fa-solid fa-book-open" };
const NOTAS: ItemNav = { id: "notas", etiqueta: "Notas", icono: "fa-solid fa-chart-simple" };
const AVISOS: ItemNav = { id: "avisos", etiqueta: "Avisos", icono: "fa-regular fa-newspaper" };

const MENU = [PERSONAS, CURSOS, NOTAS, AVISOS];

const NIVELES: Nivel[] = [7, 8, 9, 10, 11, 12];
const PERIODOS: Periodo[] = [1, 2, 3];
const ROLES: Rol[] = ["estudiante", "profesor", "administrativo"];
const ETIQUETA_ROL: Record<Rol, string> = {
  estudiante: "Estudiante",
  profesor: "Profesor",
  administrativo: "Administrativo",
};

type Props = {
  perfil: Usuario;
  onSalir: () => void;
};

export default function Administracion({ perfil, onSalir }: Props) {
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
        await guardarPreregistro(correo, nombre, rol, rol === "estudiante" ? nivelPersona : undefined);
        setCorreo("");
        setNombre("");
      },
      "Persona registrada. Al entrar con su correo, su perfil se creará con el rol asignado."
    );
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
      nombre={perfil.nombre}
      textoBanner="Panel de administración de Campus CTP Acosta. Registra personas, crea cursos, ingresa notas y publica avisos."
      pestanas={MENU}
      inferior={MENU}
      lateral={MENU}
      vista={seccion}
      onIr={cambiarSeccion}
      onSalir={onSalir}
    >
      {mensaje && <p className="ci-ok">{mensaje}</p>}
      {error && <p className="ci-error">{error}</p>}

      {seccion === "personas" && (
        <>
          <section className="ci-card">
            <h2 className="ci-h2">Registrar persona</h2>
            <form className="ci-form" onSubmit={guardarPersona}>
              <label className="ci-campo">
                <span>Correo</span>
                <input
                  className="ci-input"
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="nombre@mep.go.cr"
                />
              </label>
              <label className="ci-campo">
                <span>Nombre completo</span>
                <input className="ci-input" value={nombre} onChange={(e) => setNombre(e.target.value)} />
              </label>
              <label className="ci-campo">
                <span>Rol</span>
                <select className="ci-input" value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ETIQUETA_ROL[r]}
                    </option>
                  ))}
                </select>
              </label>
              {rol === "estudiante" && (
                <label className="ci-campo">
                  <span>Nivel</span>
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
              <button className="ci-btn bloque" type="submit" disabled={enviando}>
                Guardar
              </button>
            </form>
          </section>

          <section className="ci-card">
            <h2 className="ci-h2">Pendientes de primer ingreso</h2>
            {pendientes.length === 0 && <p className="ci-vacio">No hay pendientes.</p>}
            {pendientes.map((p) => (
              <div className="ci-item" key={p.correo}>
                <strong>{p.nombre || p.correo}</strong>
                <small>
                  {p.correo} · {ETIQUETA_ROL[p.rol]}
                  {p.nivel ? ` · ${p.nivel}°` : ""}
                </small>
                <button
                  className="ci-btn-sec"
                  onClick={() => eliminarPendiente(p.correo)}
                  disabled={enviando}
                >
                  Eliminar
                </button>
              </div>
            ))}
          </section>

          <section className="ci-card">
            <h2 className="ci-h2">Personas registradas</h2>
            {usuarios.map((u) => (
              <div className="ci-item" key={u.uid}>
                <strong>{u.nombre}</strong>
                <small>
                  {u.correo} · {ETIQUETA_ROL[u.rol]}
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
            <h2 className="ci-h2">Crear curso</h2>
            <form className="ci-form" onSubmit={guardarCursoForm}>
              <label className="ci-campo">
                <span>Nombre del curso</span>
                <input
                  className="ci-input"
                  value={nombreCurso}
                  onChange={(e) => setNombreCurso(e.target.value)}
                />
              </label>
              <label className="ci-campo">
                <span>Nivel</span>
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
                <span>Grupo</span>
                <input
                  className="ci-input"
                  value={grupo}
                  onChange={(e) => setGrupo(e.target.value)}
                  placeholder="11-2"
                />
              </label>
              <label className="ci-campo">
                <span>Profesor</span>
                <select className="ci-input" value={profesorId} onChange={(e) => setProfesorId(e.target.value)}>
                  <option value="">Sin asignar</option>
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
                Especialidad técnica
              </label>
              <button className="ci-btn bloque" type="submit" disabled={enviando}>
                Crear curso
              </button>
            </form>
          </section>

          <section className="ci-card">
            <h2 className="ci-h2">Cursos</h2>
            {cursos.length === 0 && <p className="ci-vacio">Aún no hay cursos.</p>}
            {cursos.map((c) => (
              <div className="ci-item" key={c.id}>
                <strong>{c.nombre}</strong>
                <small>
                  {c.nivel}° · Grupo {c.grupo}
                  {c.especialidadTecnica ? " · Especialidad técnica" : ""}
                </small>
              </div>
            ))}
          </section>
        </>
      )}

      {seccion === "notas" && (
        <section className="ci-card">
          <h2 className="ci-h2">Registrar nota</h2>
          <form className="ci-form" onSubmit={guardarNotaForm}>
            <label className="ci-campo">
              <span>Estudiante</span>
              <select className="ci-input" value={estudianteId} onChange={(e) => setEstudianteId(e.target.value)}>
                <option value="">Elige un estudiante</option>
                {estudiantes.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.nombre}
                    {u.nivel ? ` · ${u.nivel}°` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="ci-campo">
              <span>Curso</span>
              <select className="ci-input" value={cursoId} onChange={(e) => setCursoId(e.target.value)}>
                <option value="">Elige un curso</option>
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} · {c.nivel}° {c.grupo}
                  </option>
                ))}
              </select>
            </label>
            <label className="ci-campo">
              <span>Periodo</span>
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
              <span>Nota (0 a 100)</span>
              <input
                className="ci-input"
                inputMode="decimal"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
            </label>
            <button className="ci-btn bloque" type="submit" disabled={enviando}>
              Guardar nota
            </button>
          </form>
        </section>
      )}

      {seccion === "avisos" && <FormAviso autor={perfil.nombre} />}
    </Carcasa>
  );
}
