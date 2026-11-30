import type { Asistencia, Curso, EstadoAsistencia } from "../types";
import BotonBRF from "./BotonBRF";
import { textoAsistencia } from "../lib/textoBraille";
import { useIdioma } from "../lib/idiomas";

export const ETIQUETA_ESTADO: Record<EstadoAsistencia, string> = {
  presente: "Presente",
  ausente: "Ausente",
  tardia: "Tardía",
  justificada: "Justificada",
};

function fechaCorta(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

type Props = { registros: Asistencia[]; cursos: Curso[] };

export default function AsistenciaVista({ registros, cursos }: Props) {
  const { t } = useIdioma();
  if (registros.length === 0) {
    return <p className="ci-vacio">{t("Aún no hay asistencia registrada.")}</p>;
  }
  const cuenta = (e: EstadoAsistencia) => registros.filter((r) => r.estado === e).length;
  const novedades = registros.filter((r) => r.estado !== "presente");

  return (
    <>
      <div className="ci-resumen-asis">
        {(Object.keys(ETIQUETA_ESTADO) as EstadoAsistencia[]).map((e) => (
          <div className={`ci-asis-caja ${e}`} key={e}>
            <b>{cuenta(e)}</b>
            <span>{t(ETIQUETA_ESTADO[e])}</span>
          </div>
        ))}
      </div>
      <div className="ci-h-fila">
        <h3>{t("Ausencias y tardías")}</h3>
      </div>
      {novedades.length === 0 && <p className="ci-vacio">{t("Sin ausencias ni tardías. ¡Excelente!")}</p>}
      {novedades.map((r) => {
        const curso = cursos.find((c) => c.id === r.cursoId);
        return (
          <div className="ci-pub" key={r.id}>
            <div className={`ico asis-${r.estado}`}>
              <i className="fa-regular fa-calendar-check" />
            </div>
            <div className="txt">
              <div className="tit" style={{ textTransform: "none" }}>
                {curso ? curso.nombre : "Curso"}
              </div>
              <div className="aut">{t(ETIQUETA_ESTADO[r.estado])}</div>
            </div>
            <div className="fec">{fechaCorta(r.fecha)}</div>
          </div>
        );
      })}
      <BotonBRF texto={textoAsistencia(registros, cursos)} nombre="asistencia.brf" />
    </>
  );
}
