import { useState } from "react";
import type { Evento } from "../lib/campus";
import { parsearFechaISO } from "../lib/evaluaciones";
import { useIdioma } from "../lib/idiomas";
import BotonBRF from "./BotonBRF";
import { textoCalendario } from "../lib/textoBraille";

const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

function tarjeta(x: Evento) {
  const f = parsearFechaISO(x.ev.fechaAplicacion);
  return (
    <div className="ci-card ci-evento-card" key={x.ev.id + (x.quien ?? "")} style={x.pasada ? { opacity: 0.55 } : undefined}>
      <div className="ci-evento">
        <div className="ci-fecha">
          <b>{f.getDate()}</b>
          <span>{MESES[f.getMonth()]}</span>
        </div>
        <div className="txt">
          <strong>{x.ev.nombre}</strong>
          <small>
            {x.curso.nombre}
            {x.quien ? ` · ${x.quien}` : ""}
          </small>
        </div>
      </div>
    </div>
  );
}

export default function ListaEventos({ eventos: todos }: { eventos: Evento[] }) {
  const { t } = useIdioma();
  const [materia, setMateria] = useState("");
  const materias = [...new Set(todos.map((x) => x.curso.nombre))].sort((a, b) => a.localeCompare(b, "es"));
  const eventos = materia ? todos.filter((x) => x.curso.nombre === materia) : todos;
  const ordenados = eventos
    .slice()
    .sort((a, b) => (a.ev.fechaAplicacion < b.ev.fechaAplicacion ? -1 : 1));
  const proximos = ordenados.filter((x) => !x.pasada);
  const pasados = ordenados.filter((x) => x.pasada).reverse();

  return (
    <>
      {materias.length > 1 && (
        <div className="ci-chips ci-chips-scroll" role="group" aria-label={t("Materia")}>
          <button className={`ci-chip${materia === "" ? " activa" : ""}`} onClick={() => setMateria("")}>
            {t("Todas")}
          </button>
          {materias.map((m) => (
            <button key={m} className={`ci-chip${materia === m ? " activa" : ""}`} onClick={() => setMateria(m)}>
              {m}
            </button>
          ))}
        </div>
      )}
      {eventos.length === 0 && <p className="ci-vacio">{t("No hay evaluaciones programadas.")}</p>}
      {proximos.length > 0 && (
        <>
          <div className="ci-h-fila" style={{ marginTop: 0 }}>
            <h3>{t("Próximas")}</h3>
          </div>
          {proximos.map(tarjeta)}
        </>
      )}
      {pasados.length > 0 && (
        <>
          <div className="ci-h-fila">
            <h3>{t("Anteriores")}</h3>
          </div>
          {pasados.map(tarjeta)}
        </>
      )}
      {eventos.length > 0 && <BotonBRF texto={textoCalendario(eventos)} nombre="calendario.brf" />}
    </>
  );
}
