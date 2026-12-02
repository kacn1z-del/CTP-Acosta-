import { restablecerClave } from "../lib/auth";
import Privacidad from "../componentes/Privacidad";
import { useEffect, useState, type FormEvent } from "react";
import "../estilos-login.css";
import SelectorIdioma from "../componentes/SelectorIdioma";
import { useIdioma } from "../lib/idiomas";

type Props = {
  onEntrar: (usuario: string, clave: string) => void;
  enviando: boolean;
  error: string | null;
};

const SLIDES = [
  {
    imagen: "/img/s5.png",
    titulo: "Consulta tus notas y asistencia desde cualquier lugar",
    texto: "Revisa calificaciones, evaluaciones, horarios y asistencia en un solo sitio.",
  },
  {
    imagen: "/img/s4.png",
    titulo: "Sigue la ruta de tu bus",
    texto: "Mira en el mapa dónde va el bus del colegio, con el nombre del chofer, la placa y la empresa.",
  },
  {
    imagen: "/img/s6.png",
    titulo: "Comunicación con tu comunidad educativa",
    texto: "Recibe avisos y mensajes de docentes y administración, y escúchalos o conviértelos a braille.",
  },
];

export default function Login({ onEntrar, enviando, error }: Props) {
  const { t } = useIdioma();
  const [actual, setActual] = useState(0);
  // Cambia este número al tocar flechas o puntos para reiniciar el temporizador.
  const [reinicio, setReinicio] = useState(0);
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [privacidadAbierta, setPrivacidadAbierta] = useState(false);
  const [avisoClave, setAvisoClave] = useState<string | null>(null);
  const [errorClave, setErrorClave] = useState<string | null>(null);

  async function olvide() {
    setAvisoClave(null);
    setErrorClave(null);
    try {
      await restablecerClave(usuario);
      setAvisoClave("Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva. Revisa también spam.");
    } catch (e) {
      setErrorClave(e instanceof Error ? e.message : "No se pudo enviar el correo.");
    }
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    onEntrar(usuario, clave);
  }

  useEffect(() => {
    const id = setInterval(() => setActual((i) => (i + 1) % SLIDES.length), 8000);
    return () => clearInterval(id);
  }, [reinicio]);

  function ir(indice: number) {
    setActual((indice + SLIDES.length) % SLIDES.length);
    setReinicio((n) => n + 1);
  }

  return (
    <div className="lg-wrapper">
      <div className="lg-bg" />
      <main className="lg-auth">
        {/* Login */}
        <section className="lg-login-section">
          <div className="lg-card">
            <img src="/img/Layer_2.png" alt="CTP Acosta" className="lg-logo" />
            <SelectorIdioma className="en-login" />
            <h1 className="lg-title">{t("¡Hola de nuevo!")}</h1>
            <form onSubmit={enviar}>
              <div className="lg-group">
                <span className="lg-label">{t("Usuario o Correo electrónico")}</span>
                <div className="lg-field lg-field-usuario">
                  <i className="fa-solid fa-user lft" />
                  <input
                    type="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    aria-label={t("Usuario o Correo electrónico")}
                    placeholder={t("Usuario o correo")}
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="lg-group">
                <span className="lg-label">{t("Contraseña")}</span>
                <div className="lg-field">
                  <i className="fa-solid fa-lock lft" />
                  <input
                    type={verClave ? "text" : "password"}
                    autoComplete="current-password"
                    aria-label={t("Contraseña")}
                    placeholder="******"
                    value={clave}
                    onChange={(e) => setClave(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="rgt"
                    aria-label={t("Mostrar u ocultar contraseña")}
                    aria-pressed={verClave}
                    onClick={() => setVerClave((v) => !v)}
                  >
                    <i className={verClave ? "fa-solid fa-eye-slash" : "fa-solid fa-eye"} />
                  </button>
                </div>
              </div>
              <button className="lg-btn" type="submit" disabled={enviando}>
                {enviando ? t("Entrando...") : t("¡Vamos!")}
              </button>
            </form>
            <button type="button" className="lg-olvide" onClick={olvide}>
              {t("¿Olvidaste tu contraseña?")}
            </button>
            {avisoClave && <p className="lg-aviso" role="status">{avisoClave}</p>}
            {errorClave && <p className="lg-error" role="alert">{errorClave}</p>}
            {error && <p className="lg-error" role="alert">{error}</p>}

            <div className="lg-card-footer">
              <div className="lg-social" aria-label={t("Contacto y redes sociales")}>
                <a href="http://ctpdecosta.com" target="_blank" rel="noopener noreferrer" aria-label={t("Sitio web")}>
                  <i className="fa-solid fa-globe" />
                </a>
                <a href="mailto:ctp.deacosta@mep.go.cr" aria-label={t("Correo electrónico")}>
                  <i className="fa-solid fa-envelope" />
                </a>
                <a
                  href="https://www.facebook.com/share/19xMnGBrwk/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                >
                  <i className="fa-brands fa-facebook-f" />
                </a>
                <a
                  href="https://www.instagram.com/ctpacosta"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  <i className="fa-brands fa-instagram" />
                </a>
              </div>
              <div className="lg-links">
                <a href="tel:+50624102434">
                  <i className="fa-solid fa-phone" /> +506 2410 2434
                </a>
              </div>
              <div className="lg-links">
                <a href="mailto:ctp.deacosta@mep.go.cr">ctp.deacosta@mep.go.cr</a>
              </div>
              <div className="lg-links">
                <button type="button" className="lg-olvide" onClick={() => setPrivacidadAbierta(true)}>
                  {t("Privacidad y términos")}
                </button>
              </div>
              <div className="lg-year">Colegio Técnico Profesional de Acosta</div>
            </div>
          </div>
        </section>

        {/* Slider */}
        <section className="lg-slider-section">
          <div className="lg-slider">
            {SLIDES.map((s, i) => (
              <div
                key={s.imagen}
                className={`lg-slide lg-slide${i + 1}${i === actual ? " active" : ""}`}
              >
                <div className="lg-slide-image" style={{ backgroundImage: `url('${s.imagen}')` }} />
                <div className="lg-slide-caption">
                  <h3>{t(s.titulo)}</h3>
                  <p>{t(s.texto)}</p>
                </div>
              </div>
            ))}
            <div className="lg-nav">
              <button className="lg-arrow" aria-label="Anterior" onClick={() => ir(actual - 1)}>
                <i className="fa-solid fa-chevron-left" />
              </button>
              {SLIDES.map((s, i) => (
                <button
                  key={s.imagen}
                  className={`lg-dot${i === actual ? " active" : ""}`}
                  aria-label={`Ir a la diapositiva ${i + 1}`}
                  onClick={() => ir(i)}
                />
              ))}
              <button className="lg-arrow" aria-label="Siguiente" onClick={() => ir(actual + 1)}>
                <i className="fa-solid fa-chevron-right" />
              </button>
            </div>
          </div>
        </section>
      </main>
      {privacidadAbierta && <Privacidad onCerrar={() => setPrivacidadAbierta(false)} />}
    </div>
  );
}
