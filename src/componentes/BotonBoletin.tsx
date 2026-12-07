import { useState } from "react";
import type { Asistencia, Usuario } from "../types";
import type { FilaNota } from "../lib/campus";
import { useIdioma } from "../lib/idiomas";
import { descargarBoletin } from "../lib/boletin";

type Props = { estudiante: Usuario; filas: FilaNota[]; promedioGeneral: number | null; asistencia: Asistencia[] };

export default function BotonBoletin({ estudiante, filas, promedioGeneral, asistencia }: Props) {
  const { t } = useIdioma();
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generar() {
    setError(null);
    setTrabajando(true);
    try {
      await descargarBoletin(estudiante, filas, promedioGeneral, asistencia);
    } catch (e) {
      console.error(e);
      setError("No se pudo crear el boletín. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <div className="ci-acciones-acc">
      <button className="ci-btn-sec" onClick={generar} disabled={trabajando || filas.length === 0}>
        <i className="fa-solid fa-file-pdf" /> {trabajando ? t("Creando...") : t("Descargar boletín (PDF)")}
      </button>
      {error && <p className="ci-error" role="alert">{error}</p>}
    </div>
  );
}
