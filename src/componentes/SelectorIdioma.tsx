import { IDIOMAS, useIdioma, type CodigoIdioma } from "../lib/idiomas";

export default function SelectorIdioma({ className = "" }: { className?: string }) {
  const { idioma, setIdioma, t } = useIdioma();
  return (
    <label className={`sel-idioma ${className}`}>
      <i className="fa-solid fa-language" aria-hidden="true" />
      <span className="sr-solo">{t("Idioma")}</span>
      <select value={idioma} onChange={(e) => setIdioma(e.target.value as CodigoIdioma)}>
        {IDIOMAS.map((i) => (
          <option key={i.codigo} value={i.codigo}>
            {i.nombre}
          </option>
        ))}
      </select>
    </label>
  );
}
