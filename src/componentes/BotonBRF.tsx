import { aBraille, descargarBRF } from "../lib/braille";
import { useIdioma } from "../lib/idiomas";

// Baja el contenido de la pantalla como archivo .brf, listo para una impresora braille.
export default function BotonBRF({ texto, nombre }: { texto: string; nombre: string }) {
  const { t } = useIdioma();
  return (
    <div className="ci-acciones-acc">
      <button className="ci-btn-sec" onClick={() => descargarBRF(aBraille(texto), nombre)}>
        <i className="fa-solid fa-braille" /> {t("Imprimir en braille (.brf)")}
      </button>
    </div>
  );
}
