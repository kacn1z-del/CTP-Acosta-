import type { Dia, Leccion } from "../types";
import { useIdioma } from "../lib/idiomas";
import BotonBRF from "./BotonBRF";
import { textoHorario } from "../lib/textoBraille";

export const DIAS: Dia[] = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

export function ordenarLecciones(lecciones: Leccion[]): Leccion[] {
  return lecciones
    .slice()
    .sort((a, b) =>
      DIAS.indexOf(a.dia) !== DIAS.indexOf(b.dia)
        ? DIAS.indexOf(a.dia) - DIAS.indexOf(b.dia)
        : a.inicio.localeCompare(b.inicio)
    );
}

export default function HorarioVista({ lecciones, grupo }: { lecciones: Leccion[]; grupo?: string }) {
  const { t } = useIdioma();
  if (lecciones.length === 0) {
    return <p className="ci-vacio">{t("Aún no hay un horario cargado para tu grupo.")}</p>;
  }
  const hoy = DIAS[new Date().getDay() - 1]; // domingo y sábado quedan sin resaltar

  return (
    <>
      {DIAS.map((dia) => {
        const delDia = ordenarLecciones(lecciones).filter((l) => l.dia === dia);
        if (delDia.length === 0) return null;
        return (
          <section className="ci-card" key={dia}>
            <h3 className="ci-h2">
              {dia}
              {dia === hoy && <span className="ci-hoy">{t("Hoy")}</span>}
            </h3>
            {delDia.map((l, i) => (
              <div className="ci-leccion" key={`${l.inicio}-${i}`}>
                <div className="hora">
                  {l.inicio}
                  <small>{l.fin}</small>
                </div>
                <div className="txt">
                  <strong>{l.materia}</strong>
                  {l.aula && <small>Aula {l.aula}</small>}
                </div>
              </div>
            ))}
          </section>
        );
      })}
      <BotonBRF texto={textoHorario(lecciones, grupo)} nombre="horario.brf" />
    </>
  );
}
