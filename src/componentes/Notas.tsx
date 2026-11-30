import type { Periodo } from "../types";
import type { EstadoAcademico } from "../lib/mep";
import type { FilaNota } from "../lib/campus";
import { useIdioma } from "../lib/idiomas";
import BotonBRF from "./BotonBRF";
import { textoNotas } from "../lib/textoBraille";

const PERIODOS: Periodo[] = [1, 2, 3];
const ETIQUETA_PERIODO: Record<Periodo, string> = { 1: "I", 2: "II", 3: "III" };
const ETIQUETA_ESTADO: Record<EstadoAcademico, string> = {
  aprobado: "Aprobado",
  reprobado: "Reprobado",
  pendiente: "Pendiente",
};

type Props = {
  filas: FilaNota[];
  promedioGeneral: number | null;
};

export default function ListaNotas({ filas, promedioGeneral }: Props) {
  const { t } = useIdioma();
  return (
    <>
      <div className="ci-prom">
        <small>{t("Promedio general")}</small>
        <strong>{promedioGeneral === null ? "—" : promedioGeneral.toFixed(1)}</strong>
      </div>
      {filas.length === 0 && <p className="ci-vacio">{t("Aún no hay notas registradas.")}</p>}
      {filas.map((fila) => (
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
              <span className={`ci-est ${fila.estado}`}>{t(ETIQUETA_ESTADO[fila.estado])}</span>
            </div>
          </div>
        </div>
      ))}
      {filas.length > 0 && <BotonBRF texto={textoNotas(filas, promedioGeneral)} nombre="notas.brf" />}
    </>
  );
}
