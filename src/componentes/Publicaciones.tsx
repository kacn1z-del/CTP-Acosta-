import type { Aviso } from "../types";
import { useIdioma } from "../lib/idiomas";
import AccionesAccesibles from "./AccionesAccesibles";

// "2026-11-06" -> "06/11"
export function fechaCorta(fecha: string): string {
  const partes = fecha.split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}` : fecha;
}

function fechaLarga(fecha: string): string {
  const partes = fecha.split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : fecha;
}

type TarjetaProps = {
  aviso: Aviso;
  onAbrir: (aviso: Aviso) => void;
  // Si es true se muestran los niveles en lugar del autor (vista del profesor).
  mostrarNiveles?: boolean;
};

export function TarjetaAviso({ aviso, onAbrir, mostrarNiveles }: TarjetaProps) {
  const { t } = useIdioma();
  const niveles =
    aviso.niveles.length === 0 ? t("Todos los niveles") : aviso.niveles.map((n) => `${n}°`).join(", ");
  return (
    <div
      className="ci-pub"
      role="button"
      tabIndex={0}
      onClick={() => onAbrir(aviso)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onAbrir(aviso);
      }}
    >
      <div className="ico">
        <i className="fa-regular fa-newspaper" />
      </div>
      <div className="txt">
        <div className="tit">{aviso.titulo}</div>
        <div className="aut">{mostrarNiveles ? niveles : aviso.publicadoPor}</div>
        <div className="pre">{aviso.texto}</div>
      </div>
      <div className="fec">{fechaCorta(aviso.fecha)}</div>
    </div>
  );
}

type DetalleProps = {
  aviso: Aviso;
  onVolver: () => void;
};

export function DetalleAviso({ aviso, onVolver }: DetalleProps) {
  const { t } = useIdioma();
  const niveles =
    aviso.niveles.length === 0 ? t("Todos los niveles") : aviso.niveles.map((n) => `${n}°`).join(", ");
  return (
    <>
      <button className="ci-volver" onClick={onVolver}>
        <i className="fa-solid fa-arrow-left" /> {t("Volver")}
      </button>
      <article className="ci-card ci-detalle">
        <h2>{aviso.titulo}</h2>
        <div className="meta">
          <span>
            <i className="fa-regular fa-user" /> {aviso.publicadoPor}
          </span>
          <span>
            <i className="fa-regular fa-calendar" /> {fechaLarga(aviso.fecha)}
          </span>
          <span>
            <i className="fa-solid fa-users" /> {niveles}
          </span>
        </div>
        <p className="cuerpo">{aviso.texto}</p>
        <AccionesAccesibles texto={`${aviso.titulo}. ${aviso.texto}`} />
      </article>
    </>
  );
}
