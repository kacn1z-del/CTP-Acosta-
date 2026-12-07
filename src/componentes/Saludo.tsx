import { useIdioma } from "../lib/idiomas";
import { saludoHora } from "../lib/hoy";

export type ChipHoy = { icono: string; texto: string; destino?: string };

type Props = { nombre: string; chips: ChipHoy[]; onIr: (destino: string) => void };

export default function Saludo({ nombre, chips, onIr }: Props) {
  const { t, idioma } = useIdioma();
  const primero = nombre.trim().split(/\s+/)[0] ?? "";
  const fecha = new Date().toLocaleDateString(idioma === "en" ? "en-US" : "es-CR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return (
    <section className="ci-saludo" aria-label={t("Resumen de hoy")}>
      <small>{fecha}</small>
      <h2>
        {t(saludoHora())}, {primero}
      </h2>
      {chips.length > 0 && (
        <div className="ci-hoy">
          {chips.map((c, i) => (
            <button
              key={c.texto}
              className="ci-hoy-chip"
              style={{ animationDelay: `${0.08 * i}s` }}
              disabled={!c.destino}
              onClick={() => c.destino && onIr(c.destino)}
            >
              <i className={c.icono} /> {c.texto}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
