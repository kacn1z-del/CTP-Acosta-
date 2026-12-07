import { useEffect, useState } from "react";
import type { Reconocimiento } from "../types";
import { useIdioma } from "../lib/idiomas";
import { INSIGNIAS, obtenerReconocimientos } from "../lib/extras";

export default function Logros({ estudianteId, titulo = true }: { estudianteId: string; titulo?: boolean }) {
  const { t } = useIdioma();
  const [lista, setLista] = useState<Reconocimiento[]>([]);
  useEffect(() => {
    obtenerReconocimientos(estudianteId).then(setLista).catch((e) => console.error(e));
  }, [estudianteId]);
  if (lista.length === 0) return null;
  return (
    <>
      {titulo && (
        <div className="ci-h-fila">
          <h3>{t("Mis logros")}</h3>
        </div>
      )}
      <div className="ci-logros">
        {lista.map((r) => {
          const ins = INSIGNIAS.find((i) => i.id === r.insignia) ?? INSIGNIAS[0];
          return (
            <div className="ci-logro" key={r.id}>
              <span className="ci-logro-ico" style={{ background: ins.color }}>
                <i className={ins.icono} />
              </span>
              <div>
                <strong>{t(ins.etiqueta)}</strong>
                {r.texto && <small style={{ display: "block" }}>{r.texto}</small>}
                <small>
                  {r.fecha.split("-").reverse().join("/")} · {r.otorgadoPor}
                </small>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
