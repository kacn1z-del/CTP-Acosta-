import { useEffect, useState } from "react";
import { useIdioma } from "../lib/idiomas";
import { DIAS_COMEDOR, guardarMenu, lunesDe, obtenerMenu, type MenuSemana } from "../lib/extras";
import Esqueleto from "./Esqueleto";

const NOMBRES: Record<(typeof DIAS_COMEDOR)[number], string> = {
  lunes: "Lunes",
  martes: "Martes",
  miercoles: "Miércoles",
  jueves: "Jueves",
  viernes: "Viernes",
};

function fechaCorta(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

export default function Comedor({ puedeEditar }: { puedeEditar: boolean }) {
  const { t } = useIdioma();
  const [semanas, setSemanas] = useState(0);
  const lunes = lunesDe(new Date(), semanas);
  const [menu, setMenu] = useState<MenuSemana>({});
  const [edicion, setEdicion] = useState<MenuSemana>({});
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCargando(true);
    setMensaje(null);
    obtenerMenu(lunes)
      .then((m) => {
        setMenu(m);
        setEdicion(m);
      })
      .catch((e) => {
        console.error(e);
        setError("No se pudo cargar el menú. ¿Publicaste las reglas nuevas?");
      })
      .finally(() => setCargando(false));
  }, [lunes]);

  async function guardar() {
    setError(null);
    try {
      await guardarMenu(lunes, edicion);
      setMenu(edicion);
      setMensaje("Menú guardado.");
    } catch (e) {
      console.error(e);
      setError("No se pudo guardar el menú.");
    }
  }

  const hoy = DIAS_COMEDOR[(new Date().getDay() + 6) % 7];
  const viernes = (() => {
    const d = new Date(lunes + "T00:00:00");
    d.setDate(d.getDate() + 4);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();

  return (
    <>
      <h2 className="ci-h">{t("Comedor")}</h2>
      <div className="ci-fila-just" style={{ marginBottom: 10 }}>
        <button className="ci-icon-btn" aria-label={t("Semana anterior")} onClick={() => setSemanas((s) => s - 1)}>
          <i className="fa-solid fa-chevron-left" />
        </button>
        <strong>
          {fechaCorta(lunes)} – {fechaCorta(viernes)}
        </strong>
        <button className="ci-icon-btn" aria-label={t("Semana siguiente")} onClick={() => setSemanas((s) => s + 1)}>
          <i className="fa-solid fa-chevron-right" />
        </button>
      </div>
      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {error && <p className="ci-error" role="alert">{error}</p>}
      {cargando && <Esqueleto />}
      {!cargando && !puedeEditar && Object.keys(menu).length === 0 && (
        <p className="ci-vacio">{t("Aún no se ha publicado el menú de esta semana.")}</p>
      )}
      {!cargando &&
        (puedeEditar || Object.keys(menu).length > 0) &&
        DIAS_COMEDOR.map((d) => (
          <div className={`ci-card ci-comida${semanas === 0 && d === hoy ? " hoy" : ""}`} key={d}>
            <strong>{t(NOMBRES[d])}</strong>
            {puedeEditar ? (
              <textarea
                className="ci-input"
                rows={2}
                value={edicion[d] ?? ""}
                onChange={(e) => setEdicion((p) => ({ ...p, [d]: e.target.value }))}
                aria-label={NOMBRES[d]}
              />
            ) : (
              <p style={{ margin: "4px 0 0" }}>{menu[d] || "—"}</p>
            )}
          </div>
        ))}
      {!cargando && menu.nota && !puedeEditar && <p className="ci-cuenta">{menu.nota}</p>}
      {puedeEditar && !cargando && (
        <>
          <label className="ci-campo">
            <span>{t("Nota (opcional)")}</span>
            <input className="ci-input" value={edicion.nota ?? ""} onChange={(e) => setEdicion((p) => ({ ...p, nota: e.target.value }))} />
          </label>
          <button className="ci-btn bloque" onClick={guardar}>
            {t("Guardar menú")}
          </button>
        </>
      )}
    </>
  );
}
