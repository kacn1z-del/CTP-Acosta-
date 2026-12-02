import { useState, type FormEvent } from "react";
import type { Rol, Usuario } from "../types";
import { cambiarClave, validarClaveNueva } from "../lib/auth";
import Notificaciones from "./Notificaciones";
import { useIdioma } from "../lib/idiomas";

const ETIQUETA_ROL: Record<Rol, string> = {
  estudiante: "Estudiante",
  chofer: "Chofer",
  profesor: "Docente",
  administrativo: "Administrativo",
  encargado: "Encargado",
};

type Props = {
  perfil: Usuario;
  onCerrar: () => void;
};

export default function PerfilModal({ perfil, onCerrar }: Props) {
  const { t } = useIdioma();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetir, setRepetir] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMensaje(null);
    setError(null);
    const problema = validarClaveNueva(nueva);
    if (problema) {
      setError(problema);
      return;
    }
    if (nueva !== repetir) {
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }
    setEnviando(true);
    try {
      await cambiarClave(actual, nueva);
      setActual("");
      setNueva("");
      setRepetir("");
      setMensaje("Contraseña actualizada.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar la contraseña.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="ci-velo" onClick={onCerrar} />
      <div className="ci-modal" role="dialog" aria-label={t("Mi perfil")}>
        <button className="ci-masc-cerrar" aria-label={t("Cerrar")} onClick={onCerrar} autoFocus>
          <i className="fa-solid fa-xmark" />
        </button>
        <h2 className="ci-h2">{t("Mi perfil")}</h2>
        <div className="ci-datos" style={{ marginTop: 0 }}>
          <div>
            <small>{t("Nombre")}</small>
            <b>{perfil.nombre}</b>
          </div>
          <div>
            <small>{t("Correo")}</small>
            <b>{perfil.correo}</b>
          </div>
          <div>
            <small>{t("Rol")}</small>
            <b>{t(ETIQUETA_ROL[perfil.rol])}</b>
          </div>
          {perfil.nivel && (
            <div>
              <small>{t("Nivel")}</small>
              <b>
                {perfil.nivel}°{perfil.grupo ? ` · Grupo ${perfil.grupo}` : ""}
              </b>
            </div>
          )}
        </div>

        <Notificaciones uid={perfil.uid} />

        <h3 className="ci-h2" style={{ marginTop: 20, fontSize: "1.05rem" }}>
          {t("Cambiar contraseña")}
        </h3>
        <form className="ci-form" onSubmit={enviar}>
          <input
            className="ci-input"
            type="password"
            autoComplete="current-password"
            aria-label={t("Contraseña actual")}
            placeholder={t("Contraseña actual")}
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            required
          />
          <input
            className="ci-input"
            type="password"
            autoComplete="new-password"
            aria-label={t("Nueva contraseña")}
            placeholder={t("Nueva contraseña")}
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            required
          />
          <input
            className="ci-input"
            type="password"
            autoComplete="new-password"
            aria-label={t("Repite la nueva contraseña")}
            placeholder={t("Repite la nueva contraseña")}
            value={repetir}
            onChange={(e) => setRepetir(e.target.value)}
            required
          />
          {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
          {error && <p className="ci-error" role="alert">{error}</p>}
          <button className="ci-btn bloque" type="submit" disabled={enviando}>
            {enviando ? t("Guardando...") : t("Guardar contraseña")}
          </button>
        </form>
      </div>
    </>
  );
}
