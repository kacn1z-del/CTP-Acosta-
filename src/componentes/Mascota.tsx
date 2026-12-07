import { useState } from "react";
import { claveDia, mensajeDelDia, mensajeEspecial } from "../lib/mensajesLucho";
import type { ItemNav } from "./Carcasa";

// Nombre de la mascota del colegio. Se puede cambiar aquí.
export const NOMBRE_MASCOTA = "Lucho";

const CONSEJOS = [
  "Revisa las publicaciones cada día para no perderte ningún aviso.",
  "Tu carnet digital se puede mostrar desde el celular en la entrada del colegio.",
  "Consulta el calendario para preparar tus pruebas con tiempo.",
  "Despacio pero seguro: un poco de estudio cada día rinde más que mucho la noche anterior.",
  "Verdad y Luz: pregunta siempre que tengas dudas.",
];

// Perezoso dibujado en código. Se usa solo si no carga /img/lucho.png.
function PerezosoDibujado() {
  return (
    <svg className="ci-masc-svg" viewBox="0 0 120 120" aria-hidden="true">
      {/* rama y hojas */}
      <path d="M2 16 Q60 8 118 16" stroke="#7a5a3a" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M96 12 q14 -10 20 2 q-12 8 -20 -2z" fill="#4f9d55" />
      <path d="M14 14 q-10 -8 -12 4 q10 6 12 -4z" fill="#5fb064" />
      {/* brazos */}
      <path d="M40 74 Q30 52 42 24" stroke="#8f6c4b" strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M80 74 Q90 52 78 24" stroke="#8f6c4b" strokeWidth="10" strokeLinecap="round" fill="none" />
      {/* garras */}
      <g stroke="#f3ead8" strokeWidth="2.2" strokeLinecap="round">
        <path d="M38 22 l-2 -6 M42 21 l0 -7 M46 22 l2 -6" />
        <path d="M74 22 l-2 -6 M78 21 l0 -7 M82 22 l2 -6" />
      </g>
      {/* cuerpo */}
      <ellipse cx="60" cy="90" rx="27" ry="24" fill="#9b7653" />
      <ellipse cx="60" cy="94" rx="16" ry="15" fill="#b99673" />
      {/* cabeza */}
      <circle cx="60" cy="56" r="27" fill="#a98462" />
      <ellipse cx="60" cy="58" rx="20" ry="17" fill="#f0e2c6" />
      {/* manchas de los ojos */}
      <ellipse cx="49" cy="55" rx="7.5" ry="5.2" fill="#4a3626" transform="rotate(25 49 55)" />
      <ellipse cx="71" cy="55" rx="7.5" ry="5.2" fill="#4a3626" transform="rotate(-25 71 55)" />
      <circle cx="49.5" cy="55" r="2.6" fill="#111" />
      <circle cx="70.5" cy="55" r="2.6" fill="#111" />
      <circle cx="50.3" cy="54.2" r="0.9" fill="#fff" />
      <circle cx="71.3" cy="54.2" r="0.9" fill="#fff" />
      {/* nariz y sonrisa */}
      <ellipse cx="60" cy="63" rx="4.6" ry="3.2" fill="#3a2a20" />
      <path d="M53 68 Q60 74 67 68" stroke="#3a2a20" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Perezoso() {
  const [fallo, setFallo] = useState(false);
  if (fallo) return <PerezosoDibujado />;
  return (
    <img
      className="ci-masc-img"
      src="/img/lucho.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      onError={() => setFallo(true)}
    />
  );
}

type Props = {
  nombre: string;
  cumple?: string;
  atajos: ItemNav[];
  onIr: (id: string) => void;
};

export default function Mascota({ nombre, cumple, atajos, onIr }: Props) {
  const [abierta, setAbierta] = useState(false);
  const hoy = claveDia();
  const especial = mensajeEspecial(nombre, cumple);
  const mensajeHoy = especial ?? mensajeDelDia();
  // El mensaje de Lucho aparece solo una vez al día, hasta que la persona lo toca.
  const [burbuja, setBurbuja] = useState(() => {
    try {
      return localStorage.getItem("lucho_dia") !== hoy;
    } catch {
      return true;
    }
  });

  function marcarVisto() {
    setBurbuja(false);
    try {
      localStorage.setItem("lucho_dia", hoy);
    } catch {
      /* sin almacenamiento: se mostrará de nuevo la próxima vez */
    }
  }

  const primerNombre = nombre.trim().split(/\s+/)[0] ?? "";
  const consejo = CONSEJOS[new Date().getDate() % CONSEJOS.length];

  function ir(id: string) {
    setAbierta(false);
    onIr(id);
  }

  return (
    <>
      {burbuja && !abierta && (
        <div className="ci-masc-burbuja" role="status">
          <button className="ci-masc-burbuja-x" aria-label="Cerrar mensaje de hoy" onClick={marcarVisto}>
            <i className="fa-solid fa-xmark" />
          </button>
          <b>{NOMBRE_MASCOTA} dice:</b> {mensajeHoy}
        </div>
      )}
      {abierta && (
        <>
          <div className="ci-masc-velo" onClick={() => setAbierta(false)} />
          <div className="ci-masc-globo" role="dialog" aria-label={`Mensaje de ${NOMBRE_MASCOTA}`}>
            <button className="ci-masc-cerrar" aria-label="Cerrar" onClick={() => setAbierta(false)}>
              <i className="fa-solid fa-xmark" />
            </button>
            <div className="ci-masc-titulo">{NOMBRE_MASCOTA} · Mascota del CTP</div>
            <div className="ci-masc-cuerpo">
            <p className="ci-masc-texto">
              ¡Pura vida, {primerNombre}! Soy {NOMBRE_MASCOTA}. ¿A dónde quieres ir?
            </p>
            <p className="ci-masc-mensaje">
              <i className="fa-solid fa-heart" aria-hidden="true" /> {mensajeHoy}
            </p>
            <div className="ci-masc-atajos">
              {atajos.map((a) => (
                <button key={a.id} onClick={() => ir(a.id)}>
                  <i className={a.icono} /> {a.etiqueta}
                </button>
              ))}
            </div>
            <p className="ci-masc-consejo">
              <b>Consejo del día:</b> {consejo}
            </p>
            </div>
          </div>
        </>
      )}
      <button
        className="ci-masc-btn"
        aria-label={`Abrir a ${NOMBRE_MASCOTA}, la mascota del CTP Acosta`}
        onClick={() => {
          marcarVisto();
          setAbierta((v) => !v);
        }}
      >
        <Perezoso />
        <span className="ci-masc-nombre">{NOMBRE_MASCOTA.toUpperCase()}</span>
      </button>
    </>
  );
}
