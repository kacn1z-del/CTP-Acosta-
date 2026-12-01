import { useIdioma } from "../lib/idiomas";

// Tarjetas "fantasma" que se ven mientras cargan los datos (en lugar de "Cargando...").
export default function Esqueleto({ tarjetas = 3 }: { tarjetas?: number }) {
  const { t } = useIdioma();
  return (
    <div className="ci-esq" role="status" aria-busy="true">
      <span className="ci-solo-lector">{t("Cargando...")}</span>
      {Array.from({ length: tarjetas }).map((_, i) => (
        <div className="ci-esq-card" key={i} aria-hidden="true">
          <div className="ci-esq-linea corta" />
          <div className="ci-esq-linea" />
          <div className="ci-esq-linea media" />
        </div>
      ))}
    </div>
  );
}
