import { useEffect, useState } from "react";
import { activarNotificaciones, desactivarNotificaciones, estadoNotificaciones, type EstadoNotif } from "../lib/notificaciones";
import { useIdioma } from "../lib/idiomas";

// Sección del perfil para activar o desactivar los avisos en el teléfono.
export default function Notificaciones({ uid }: { uid: string }) {
  const { t } = useIdioma();
  const [estado, setEstado] = useState<EstadoNotif | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    estadoNotificaciones().then(setEstado).catch(() => setEstado("no-soportado"));
  }, []);

  async function alternar() {
    setError(null);
    setOcupado(true);
    try {
      if (estado === "activo") await desactivarNotificaciones(uid);
      else await activarNotificaciones(uid);
      setEstado(await estadoNotificaciones());
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "No se pudo cambiar.");
    } finally {
      setOcupado(false);
    }
  }

  if (estado === null) return null;

  return (
    <>
      <h3 className="ci-h2" style={{ marginTop: 20, fontSize: "1.05rem" }}>
        {t("Notificaciones")}
      </h3>
      {estado === "sin-configurar" && <p className="ci-cuenta">{t("Las notificaciones aún no están configuradas.")}</p>}
      {estado === "no-soportado" && <p className="ci-cuenta">{t("Este teléfono o navegador no permite notificaciones.")}</p>}
      {estado === "instalar" && (
        <p className="ci-cuenta">
          {t("En iPhone, primero añade la app a la pantalla de inicio (Compartir → Añadir a pantalla de inicio) y ábrela desde ahí.")}
        </p>
      )}
      {estado === "bloqueado" && (
        <p className="ci-cuenta">{t("Las notificaciones están bloqueadas. Actívalas en los Ajustes del teléfono para esta app.")}</p>
      )}
      {(estado === "inactivo" || estado === "activo") && (
        <>
          <p className="ci-cuenta">
            {estado === "activo"
              ? t("Recibirás avisos y mensajes en este teléfono.")
              : t("Recibe avisos y mensajes nuevos aunque tengas la app cerrada.")}
          </p>
          <button className="ci-btn-sec" onClick={alternar} disabled={ocupado}>
            <i className={estado === "activo" ? "fa-regular fa-bell-slash" : "fa-regular fa-bell"} />{" "}
            {estado === "activo" ? t("Desactivar notificaciones") : t("Activar notificaciones")}
          </button>
        </>
      )}
      {error && (
        <p className="ci-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
