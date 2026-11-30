import { useState } from "react";
import { useIdioma } from "../lib/idiomas";

type Plataforma = "ios" | "android" | "otra";

function detectar(): Plataforma {
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "otra";
}

// Una página web no puede encender VoiceOver ni TalkBack (Apple y Google lo bloquean por seguridad).
// Este botón explica cómo activarlos y, en Android, abre los ajustes de accesibilidad.
export default function AyudaLectorPantalla() {
  const { t } = useIdioma();
  const [abierto, setAbierto] = useState(false);
  const plataforma = detectar();

  return (
    <div className="ci-ayuda-lector">
      <button
        className="ci-btn-sec"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
      >
        <i className="fa-solid fa-universal-access" /> {t("Activar VoiceOver / TalkBack")}
      </button>

      {abierto && (
        <div className="ci-ayuda-panel" role="region" aria-label={t("Cómo activar el lector de pantalla")}>
          <p>{t("Tu teléfono no permite que una página encienda el lector de pantalla. Actívalo así:")}</p>

          {(plataforma === "ios" || plataforma === "otra") && (
            <>
              <h4>iPhone / iPad (VoiceOver)</h4>
              <ol>
                <li>{t("Dile a Siri: «Activa VoiceOver».")}</li>
                <li>{t("O entra a Ajustes > Accesibilidad > VoiceOver y enciéndelo.")}</li>
                <li>{t("Para encenderlo rápido: Ajustes > Accesibilidad > Atajo de accesibilidad > VoiceOver. Después, presiona tres veces el botón lateral.")}</li>
                <li>{t("Para usar una línea braille: Ajustes > Accesibilidad > VoiceOver > Braille.")}</li>
              </ol>
            </>
          )}

          {(plataforma === "android" || plataforma === "otra") && (
            <>
              <h4>Android (TalkBack)</h4>
              <ol>
                <li>{t("Entra a Ajustes > Accesibilidad > TalkBack y enciéndelo.")}</li>
                <li>{t("Para encenderlo rápido: activa el atajo y mantén presionadas las dos teclas de volumen durante 3 segundos.")}</li>
                <li>{t("Para usar una línea braille: en los ajustes de TalkBack busca la opción de Braille.")}</li>
              </ol>
              {plataforma === "android" && (
                <a
                  className="ci-btn-sec"
                  href="intent:#Intent;action=android.settings.ACCESSIBILITY_SETTINGS;end"
                >
                  <i className="fa-solid fa-gear" /> {t("Abrir ajustes de accesibilidad")}
                </a>
              )}
            </>
          )}

          <p className="ci-cuenta">
            {t("Los nombres de los menús pueden variar un poco según el modelo del teléfono.")}
          </p>
        </div>
      )}
    </div>
  );
}
