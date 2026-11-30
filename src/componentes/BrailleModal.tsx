import { useEffect, useState } from "react";
import { aBraille, descargarBRF, simbolosSinConvertir } from "../lib/braille";
import { useIdioma } from "../lib/idiomas";
import AyudaLectorPantalla from "./AyudaLectorPantalla";

export default function BrailleModal({
  onCerrar,
  textoInicial = "",
}: {
  onCerrar: () => void;
  textoInicial?: string;
}) {
  const { t } = useIdioma();
  const [texto, setTexto] = useState(textoInicial);
  const [copiado, setCopiado] = useState(false);
  const [matematico, setMatematico] = useState(false);
  const braille = aBraille(texto, { matematico });
  const sinConvertir = matematico ? simbolosSinConvertir(texto) : [];

  useEffect(() => {
    function alTecla(e: KeyboardEvent) {
      if (e.key === "Escape") onCerrar();
    }
    window.addEventListener("keydown", alTecla);
    return () => window.removeEventListener("keydown", alTecla);
  }, [onCerrar]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(braille);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // si el navegador no permite copiar, se puede seleccionar el texto a mano
    }
  }

  function descargar() {
    descargarBRF(braille);
  }

  return (
    <>
      <div className="ci-velo" onClick={onCerrar} />
      <div className="ci-modal" role="dialog" aria-modal="true" aria-label={t("Convertir a braille")}>
        <button className="ci-masc-cerrar" aria-label={t("Cerrar")} onClick={onCerrar} autoFocus>
          <i className="fa-solid fa-xmark" />
        </button>
        <h2 className="ci-h2">{t("Convertir a braille")}</h2>
        <label className="ci-campo">
          <span>{t("Texto en español")}</span>
          <textarea
            className="ci-input"
            rows={4}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </label>
        <label className="ci-check">
          <input type="checkbox" checked={matematico} onChange={(e) => setMatematico(e.target.checked)} />
          <span>{t("Modo matemático (borrador)")}</span>
        </label>
        {matematico && (
          <p className="ci-cuenta" role="note">
            {t("Convierte + − × ÷ = y números. Fracciones, potencias, raíces y otros símbolos aún no se convierten. Pide a una persona especialista en braille matemático que lo revise.")}
            {sinConvertir.length > 0 && (
              <>
                {" "}
                {t("Sin convertir en este texto:")} <b>{sinConvertir.join(" ")}</b>
              </>
            )}
          </p>
        )}
        <p className="ci-cuenta">{t("Braille")}</p>
        <div className="ci-braille" aria-label={t("Texto en braille")} lang="es">
          {braille || "⠀"}
        </div>
        <div className="ci-fila-trad">
          <button className="ci-btn-sec" onClick={copiar} disabled={!braille}>
            {copiado ? t("Copiado") : t("Copiar")}
          </button>
          <button className="ci-btn-sec" onClick={descargar} disabled={!braille}>
            {t("Descargar para imprimir (.brf)")}
          </button>
        </div>
        <AyudaLectorPantalla />
        <p className="ci-cuenta">
          {t(
            "Para leer en una línea braille usa VoiceOver, no estos símbolos. Para imprimir, lleva el archivo .brf a una institución con impresora braille y pide que lo revise una persona que domine el braille."
          )}
        </p>
      </div>
    </>
  );
}
