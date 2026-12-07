import { useState, type ReactNode } from "react";
import type { Usuario } from "../types";
import Mascota from "./Mascota";
import { cumpleLocal } from "../lib/mensajesLucho";
import PerfilModal from "./PerfilModal";
import SelectorIdioma from "./SelectorIdioma";
import BrailleModal from "./BrailleModal";
import Privacidad from "./Privacidad";
import { useEnLinea } from "../lib/conexion";
import { useIdioma } from "../lib/idiomas";
import { useTema } from "../lib/tema";
import "../estilos-inicio.css";

const NOMBRE_COLEGIO = "Colegio Técnico Profesional de Acosta";

// Cada letra se anima con un pequeño retraso: efecto de ola.
function TituloAnimado() {
  let n = 0;
  return (
    <h1 className="ci-colegio" aria-label={NOMBRE_COLEGIO}>
      {NOMBRE_COLEGIO.split(" ").map((palabra, i) => (
        <span className="ci-palabra" aria-hidden="true" key={i}>
          {palabra.split("").map((letra) => (
            <span className="ci-letra" key={n} style={{ animationDelay: `${(n++ * 0.08).toFixed(2)}s` }}>
              {letra}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}

export type ItemNav = {
  id: string;
  etiqueta: string;
  icono: string; // clases de FontAwesome, ej: "fa-solid fa-house"
  contador?: number; // globito rojo, ej: mensajes sin leer
};

type Props = {
  perfil: Usuario;
  textoBanner: string;
  botonBanner?: { etiqueta: string; destino: string };
  pestanas: ItemNav[]; // la primera es el inicio: ahí se muestra el banner
  inferior: ItemNav[]; // hasta 4; el botón de perfil se agrega solo
  lateral: ItemNav[];
  vista: string;
  onIr: (id: string) => void;
  onSalir: () => void;
  children: ReactNode;
};

function Globito({ n }: { n?: number }) {
  if (!n) return null;
  return (
    <span className="ci-badge">
      {n > 99 ? "99+" : n}
    </span>
  );
}

export default function Carcasa({
  perfil,
  textoBanner,
  botonBanner,
  pestanas,
  inferior,
  lateral,
  vista,
  onIr,
  onSalir,
  children,
}: Props) {
  const { t } = useIdioma();
  const { oscuro, alternar: alternarTema } = useTema();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [opcionesAbiertas, setOpcionesAbiertas] = useState(false);
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [brailleAbierto, setBrailleAbierto] = useState(false);
  const [privacidadAbierta, setPrivacidadAbierta] = useState(false);
  const enLinea = useEnLinea();

  function ir(id: string) {
    setMenuAbierto(false);
    setOpcionesAbiertas(false);
    onIr(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const mostrarBanner = pestanas.length > 0 && vista === pestanas[0].id;
  const nombreBanner = perfil.nombre.trim().split(/\s+/).slice(0, 2).join(" ").toUpperCase();

  return (
    <div className="ci">
      {!enLinea && (
        <div className="ci-offline" role="status">
          <i className="fa-solid fa-wifi" /> {t("Sin internet. Estás viendo la información guardada.")}
        </div>
      )}
      <a className="ci-saltar" href="#contenido">
        {t("Saltar al contenido")}
      </a>
      <div className="ci-col">
        <header className="ci-top">
          <div className="ci-barra">
            <button className="ci-icon-btn" aria-label={t("Menú")} onClick={() => setMenuAbierto(true)}>
              <i className="fa-solid fa-bars" />
            </button>
            <div className="ci-marca">
              <b>CTP</b> Acosta
            </div>
            <button
              className="ci-icon-btn"
              aria-label="Opciones"
              onClick={() => setOpcionesAbiertas((v) => !v)}
            >
              <i className="fa-solid fa-ellipsis-vertical" />
            </button>
            {opcionesAbiertas && (
              <div className="ci-menu-op">
                <button
                  onClick={() => {
                    setOpcionesAbiertas(false);
                    setPerfilAbierto(true);
                  }}
                >
                  <i className="fa-regular fa-user" /> {t("Mi perfil")}
                </button>
                <SelectorIdioma />
                <button
                  onClick={() => {
                    setOpcionesAbiertas(false);
                    setBrailleAbierto(true);
                  }}
                >
                  <i className="fa-solid fa-braille" /> {t("Braille")}
                </button>
                <button onClick={alternarTema}>
                  <i className={oscuro ? "fa-solid fa-sun" : "fa-solid fa-moon"} /> {oscuro ? t("Modo claro") : t("Modo oscuro")}
                </button>
                <button
                  onClick={() => {
                    setOpcionesAbiertas(false);
                    setPrivacidadAbierta(true);
                  }}
                >
                  <i className="fa-solid fa-shield-halved" /> {t("Privacidad y términos")}
                </button>
                <button onClick={onSalir}>
                  <i className="fa-solid fa-right-from-bracket" /> {t("Cerrar sesión")}
                </button>
              </div>
            )}
          </div>
          <img className="ci-escudo" src="/img/escudo.png" alt="Escudo CTP Acosta" />
          <TituloAnimado />
        </header>

        <main className="ci-cuerpo" id="contenido" tabIndex={-1}>
          {mostrarBanner && (
            <section className="ci-banner con-foto">
              <button className="ci-banner-lapiz" aria-label="Mi perfil" onClick={() => setPerfilAbierto(true)}>
                <i className="fa-solid fa-pencil" />
              </button>
              <h2>{t("Hola")}, {nombreBanner}</h2>
              <p>{t(textoBanner)}</p>
              {botonBanner && (
                <button className="ci-btn" onClick={() => ir(botonBanner.destino)}>
                  {t(botonBanner.etiqueta)} <i className="fa-solid fa-arrow-right" />
                </button>
              )}
            </section>
          )}

          <nav className="ci-tabs" aria-label="Secciones">
            {pestanas.map((p) => (
              <button
                key={p.id}
                className={`ci-tab${vista === p.id ? " activa" : ""}`}
                aria-current={vista === p.id ? "page" : undefined}
                onClick={() => ir(p.id)}
              >
                <i className={p.icono} /> {t(p.etiqueta)}
                <Globito n={p.contador} />
              </button>
            ))}
          </nav>
          <hr className="ci-sep" />

          <div key={vista} className="ci-vista">
            {children}
          </div>
        </main>
      </div>

      <Mascota nombre={perfil.nombre} cumple={perfil.cumple ?? cumpleLocal()} atajos={pestanas} onIr={ir} />

      <div className="ci-nav">
        <div className="ci-nav-in">
          {inferior.map((i) => (
            <button
              key={i.id}
              className={vista === i.id ? "activa" : ""}
              aria-current={vista === i.id ? "page" : undefined}
              aria-label={i.contador ? `${t(i.etiqueta)} (${i.contador})` : t(i.etiqueta)}
              onClick={() => ir(i.id)}
            >
              <i className={i.icono} />
              <Globito n={i.contador} />
            </button>
          ))}
          <button aria-label="Perfil" onClick={() => setMenuAbierto(true)}>
            <i className="fa-regular fa-user" />
          </button>
        </div>
      </div>

      {menuAbierto && (
        <>
          <div className="ci-velo" onClick={() => setMenuAbierto(false)} />
          <aside className="ci-drawer">
            <div className="marca">
              <b>CTP</b> Acosta
            </div>
            <div className="caja">
              <img src="/img/escudo.png" alt="Escudo CTP Acosta" />
            </div>
            <hr />
            {lateral.map((i) => (
              <button key={i.id} onClick={() => ir(i.id)}>
                <i className={i.icono} /> {t(i.etiqueta)}
                {i.contador ? <span className="ci-badge en-linea">{i.contador}</span> : null}
              </button>
            ))}
            <button
              onClick={() => {
                setMenuAbierto(false);
                setPerfilAbierto(true);
              }}
            >
              <i className="fa-regular fa-user" /> {t("Mi perfil")}
            </button>
            <SelectorIdioma />
            <button
              onClick={() => {
                setMenuAbierto(false);
                setBrailleAbierto(true);
              }}
            >
              <i className="fa-solid fa-braille" /> {t("Braille")}
            </button>
            <button onClick={alternarTema}>
              <i className={oscuro ? "fa-solid fa-sun" : "fa-solid fa-moon"} /> {oscuro ? t("Modo claro") : t("Modo oscuro")}
            </button>
            <button
              onClick={() => {
                setMenuAbierto(false);
                setPrivacidadAbierta(true);
              }}
            >
              <i className="fa-solid fa-shield-halved" /> {t("Privacidad y términos")}
            </button>
            <button onClick={onSalir}>
              <i className="fa-solid fa-right-from-bracket" /> {t("Cerrar sesión")}
            </button>
          </aside>
        </>
      )}

      {privacidadAbierta && <Privacidad onCerrar={() => setPrivacidadAbierta(false)} />}
      {brailleAbierto && <BrailleModal onCerrar={() => setBrailleAbierto(false)} />}
      {perfilAbierto && <PerfilModal perfil={perfil} onCerrar={() => setPerfilAbierto(false)} />}
    </div>
  );
}
