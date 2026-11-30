import { useEffect, useRef, useState } from "react";
import { useIdioma } from "../lib/idiomas";

type Punto = { lat: number; lng: number };

// El mapa se redibuja como máximo cada 15 segundos para que no parpadee con cada señal del GPS.
function useEstable(punto: Punto, ms: number): Punto {
  const [mostrado, setMostrado] = useState(punto);
  const ultimo = useRef(Date.now());
  useEffect(() => {
    const espera = ms - (Date.now() - ultimo.current);
    const poner = () => {
      setMostrado(punto);
      ultimo.current = Date.now();
    };
    if (espera <= 0) {
      poner();
      return;
    }
    const id = setTimeout(poner, espera);
    return () => clearTimeout(id);
  }, [punto.lat, punto.lng, ms]);
  return mostrado;
}

export default function MapaRuta({ lat, lng, nombre }: { lat: number; lng: number; nombre: string }) {
  const { t } = useIdioma();
  const p = useEstable({ lat, lng }, 15000);
  const d = 0.006;
  const src =
    `https://www.openstreetmap.org/export/embed.html?bbox=${p.lng - d}%2C${p.lat - d}%2C${p.lng + d}%2C${p.lat + d}` +
    `&layer=mapnik&marker=${p.lat}%2C${p.lng}`;
  return (
    <div className="ci-mapa">
      <iframe title={`${t("Mapa de la ruta")} ${nombre}`} src={src} loading="lazy" />
      <a
        className="ci-btn-sec"
        href={`https://www.google.com/maps?q=${lat},${lng}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <i className="fa-solid fa-location-arrow" /> {t("Abrir en Google Maps")}
      </a>
    </div>
  );
}
