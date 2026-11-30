import { useEffect, useState } from "react";
import { aBraille, descargarBRF } from "../lib/braille";
import { useIdioma } from "../lib/idiomas";
import BrailleModal from "./BrailleModal";
import AyudaLectorPantalla from "./AyudaLectorPantalla";

// Botones para leer un comunicado de otra forma: escucharlo o verlo/imprimirlo en braille.
export default function AccionesAccesibles({ texto, nombreArchivo = "comunicado.brf" }: { texto: string; nombreArchivo?: string }) {
  const { t } = useIdioma();
  const [hablando, setHablando] = useState(false);
  const [brailleAbierto, setBrailleAbierto] = useState(false);
  const puedeHablar = typeof window !== "undefined" && "speechSynthesis" in window;

  // Si se sale de la pantalla, se detiene la lectura.
  useEffect(() => {
    return () => {
      if (puedeHablar) window.speechSynthesis.cancel();
    };
  }, [puedeHablar]);

  function alternarLectura() {
    if (!puedeHablar) return;
    if (hablando) {
      window.speechSynthesis.cancel();
      setHablando(false);
      return;
    }
    const voz = new SpeechSynthesisUtterance(texto);
    voz.lang = "es-MX";
    voz.rate = 0.95;
    voz.onend = () => setHablando(false);
    voz.onerror = () => setHablando(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(voz);
    setHablando(true);
  }

  return (
    <>
      <div className="ci-acciones-acc">
        {puedeHablar && (
          <button className="ci-btn-sec" onClick={alternarLectura} aria-pressed={hablando}>
            <i className={hablando ? "fa-solid fa-stop" : "fa-solid fa-volume-high"} />{" "}
            {hablando ? t("Detener") : t("Escuchar")}
          </button>
        )}
        <button className="ci-btn-sec" onClick={() => setBrailleAbierto(true)}>
          <i className="fa-solid fa-braille" /> {t("Ver en braille")}
        </button>
        <button className="ci-btn-sec" onClick={() => descargarBRF(aBraille(texto), nombreArchivo)}>
          <i className="fa-solid fa-download" /> {t("Descargar braille (.brf)")}
        </button>
      </div>
      <AyudaLectorPantalla />
      {brailleAbierto && <BrailleModal textoInicial={texto} onCerrar={() => setBrailleAbierto(false)} />}
    </>
  );
}
