import { useEffect, useState } from "react";
import type { Ruta } from "../types";
import { escucharRutas } from "../lib/rutas";
import { useIdioma } from "../lib/idiomas";
import MapaRuta from "./MapaRuta";
import Esqueleto from "./Esqueleto";

const MS_SENAL = 3 * 60 * 1000; // pasado este tiempo sin señal, se considera sin GPS

type Props = {
  onEditar?: (ruta: Ruta) => void;
  onEliminar?: (ruta: Ruta) => void;
};

export default function RutasVista({ onEditar, onEliminar }: Props) {
  const { t } = useIdioma();
  const [rutas, setRutas] = useState<Ruta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [ahora, setAhora] = useState(Date.now());

  useEffect(() => {
    const quitar = escucharRutas(setRutas, (e) => {
      console.error(e);
      setError("No se pudieron cargar las rutas.");
    });
    const id = setInterval(() => setAhora(Date.now()), 30000);
    return () => {
      quitar();
      clearInterval(id);
    };
  }, []);

  if (error) return <p className="ci-error" role="alert">{t(error)}</p>;
  if (rutas === null) return <Esqueleto />;
  if (rutas.length === 0) return <p className="ci-vacio">{t("Aún no hay rutas registradas.")}</p>;

  return (
    <>
      {rutas.map((r) => {
        const fecha = r.ubicacion ? Date.parse(r.ubicacion.fecha) : 0;
        const activa = !!(r.enRecorrido && r.ubicacion && ahora - fecha < MS_SENAL);
        const minutos = Math.max(0, Math.round((ahora - fecha) / 60000));
        const tieneUbicacion = !!r.ubicacion;
        return (
          <section className="ci-card ci-ruta" key={r.id}>
            <div className="ci-ruta-cab">
              <h3 className="ci-h2">
                <i className="fa-solid fa-bus" /> {r.nombre}
              </h3>
              <span className={`ci-estado-ruta ${activa ? "activa" : "sin"}`}>
                {activa ? t("En recorrido") : r.enRecorrido ? t("Sin señal") : t("Fuera de recorrido")}
              </span>
            </div>
            <dl className="ci-ruta-datos">
              <div>
                <dt>{t("Empresa")}</dt>
                <dd>{r.empresa}</dd>
              </div>
              <div>
                <dt>{t("Placa del autobús")}</dt>
                <dd>{r.placa}</dd>
              </div>
              <div>
                <dt>{t("Chofer")}</dt>
                <dd>
                  {r.chofer}
                  {r.telefono && (
                    <>
                      {" · "}
                      <a href={`tel:${r.telefono}`}>{r.telefono}</a>
                    </>
                  )}
                </dd>
              </div>
            </dl>
            {r.recorrido && <p className="ci-ruta-recorrido">{r.recorrido}</p>}
            {activa && (
              <p className="ci-cuenta">
                {t("Actualizado hace")} {minutos} {t("min")}
              </p>
            )}
            {tieneUbicacion && (
              <button className="ci-btn-sec" onClick={() => setAbierta(abierta === r.id ? null : r.id)}>
                <i className="fa-solid fa-map-location-dot" /> {abierta === r.id ? t("Ocultar mapa") : t("Ver en el mapa")}
              </button>
            )}
            {!tieneUbicacion && <p className="ci-cuenta">{t("Aún no hay ubicación de esta ruta.")}</p>}
            {abierta === r.id && r.ubicacion && (
              <>
                {!activa && <p className="ci-cuenta">{t("Última ubicación conocida (sin señal en este momento).")}</p>}
                <MapaRuta lat={r.ubicacion.lat} lng={r.ubicacion.lng} nombre={r.nombre} />
              </>
            )}
            {(onEditar || onEliminar) && (
              <div className="ci-fila-trad">
                {onEditar && (
                  <button className="ci-btn-sec" onClick={() => onEditar(r)}>
                    {t("Editar")}
                  </button>
                )}
                {onEliminar && (
                  <button className="ci-icon-btn" aria-label={`${t("Eliminar")} ${r.nombre}`} onClick={() => onEliminar(r)}>
                    <i className="fa-regular fa-trash-can" />
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
