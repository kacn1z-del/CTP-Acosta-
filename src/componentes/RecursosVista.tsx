import type { Curso, Recurso } from "../types";
import { useIdioma } from "../lib/idiomas";

type Props = {
  recursos: Recurso[];
  cursos: Curso[];
  // Si se pasa, cada recurso muestra el botón de eliminar.
  onEliminar?: (recurso: Recurso) => void;
};

function fechaCorta(fecha: string): string {
  const p = fecha.split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}` : fecha;
}

export default function RecursosVista({ recursos, cursos, onEliminar }: Props) {
  const { t } = useIdioma();
  if (recursos.length === 0) {
    return <p className="ci-vacio">{t("Aún no hay recursos publicados.")}</p>;
  }

  const idsConRecursos = Array.from(new Set(recursos.map((r) => r.cursoId)));

  return (
    <>
      {idsConRecursos.map((cursoId) => {
        const curso = cursos.find((c) => c.id === cursoId);
        return (
          <section className="ci-card" key={cursoId}>
            <h3 className="ci-h2">{curso ? curso.nombre : "Curso"}</h3>
            {recursos
              .filter((r) => r.cursoId === cursoId)
              .map((r) => (
                <div className="ci-item" key={r.id}>
                  <div className="ci-recurso">
                    <div className="ico">
                      <i className={r.archivoRuta ? "fa-solid fa-file-arrow-down" : "fa-solid fa-link"} />
                    </div>
                    <div className="txt">
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        {r.titulo}
                      </a>
                      {r.archivoNombre && <small>Archivo: {r.archivoNombre}</small>}
                      {r.descripcion && <p>{r.descripcion}</p>}
                      <small>
                        {r.publicadoPor} · {fechaCorta(r.fecha)}
                      </small>
                    </div>
                    {onEliminar && (
                      <button className="ci-icon-btn" aria-label="Eliminar recurso" onClick={() => onEliminar(r)}>
                        <i className="fa-regular fa-trash-can" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </section>
        );
      })}
    </>
  );
}
