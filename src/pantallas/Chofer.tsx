import { useEffect, useState } from "react";
import type { Ruta, Usuario } from "../types";
import { escucharRutas } from "../lib/rutas";
import { useIdioma } from "../lib/idiomas";
import Carcasa, { type ItemNav } from "../componentes/Carcasa";
import RastreoChofer from "../componentes/RastreoChofer";
import Esqueleto from "../componentes/Esqueleto";

const INICIO: ItemNav = { id: "inicio", etiqueta: "Mi ruta", icono: "fa-solid fa-bus" };
const PESTANAS = [INICIO];

type Props = { perfil: Usuario; onSalir: () => void };

export default function Chofer({ perfil, onSalir }: Props) {
  const { t } = useIdioma();
  const [ruta, setRuta] = useState<Ruta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const quitar = escucharRutas(
      (lista) => {
        setRuta(lista.find((r) => r.id === perfil.rutaId) ?? null);
        setCargando(false);
      },
      (e) => {
        console.error(e);
        setError("No se pudo cargar tu ruta.");
        setCargando(false);
      }
    );
    return quitar;
  }, [perfil.rutaId]);

  return (
    <Carcasa
      perfil={perfil}
      textoBanner="Bienvenido a CTP Acosta. Comparte tu ubicación durante el recorrido para que las familias sepan dónde va el bus."
      pestanas={PESTANAS}
      inferior={PESTANAS}
      lateral={PESTANAS}
      vista="inicio"
      onIr={() => {}}
      onSalir={onSalir}
    >
      {cargando && <Esqueleto />}
      {error && <p className="ci-error" role="alert">{t(error)}</p>}
      {!cargando && !ruta && !error && (
        <p className="ci-vacio">{t("Aún no tienes una ruta asignada. Consulta con administración.")}</p>
      )}
      {ruta && (
        <>
          <section className="ci-card ci-ruta">
            <h2 className="ci-h2">
              <i className="fa-solid fa-bus" /> {ruta.nombre}
            </h2>
            <dl className="ci-ruta-datos">
              <div>
                <dt>{t("Empresa")}</dt>
                <dd>{ruta.empresa}</dd>
              </div>
              <div>
                <dt>{t("Placa del autobús")}</dt>
                <dd>{ruta.placa}</dd>
              </div>
            </dl>
            {ruta.recorrido && <p className="ci-ruta-recorrido">{ruta.recorrido}</p>}
          </section>
          <RastreoChofer ruta={ruta} />
        </>
      )}
    </Carcasa>
  );
}
