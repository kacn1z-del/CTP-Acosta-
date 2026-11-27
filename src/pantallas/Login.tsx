import { useEffect, useState } from "react";
import "../estilos-login.css";

type Props = {
  onEntrar: () => void;
  enviando: boolean;
  error: string | null;
};

const SLIDES = [
  {
    imagen: "/img/s5.png",
    titulo: "Facilita los pagos desde cualquier lugar",
    texto:
      "Con Campus Pay padres y estudiantes pueden pagar en línea de forma segura, rápida y sin filas.",
    enlace: "https://hola.cloudcampuspro.com/pay",
    boton: "¡Más información!",
  },
  {
    imagen: "/img/s4.png",
    titulo: "¿Ya conectaste tus herramientas favoritas?",
    texto:
      "Integra CTP Acosta con otras plataformas educativas y administrativas que ya usas.",
    enlace: "https://hola.cloudcampuspro.com/integraciones",
    boton: "Consulta las opciones disponibles",
  },
  {
    imagen: "/img/s6.png",
    titulo: "Comunicación efectiva con tu comunidad educativa",
    texto:
      "Activa Campus Chat y mantén a estudiantes, docentes y padres siempre informados en tiempo real.",
    enlace: "https://hola.cloudcampuspro.com/chat",
    boton: "Solicita la activación",
  },
];

export default function Login({ onEntrar, enviando, error }: Props) {
  const [actual, setActual] = useState(0);
  // Cambia este número al tocar flechas o puntos para reiniciar el temporizador.
  const [reinicio, setReinicio] = useState(0);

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
            <h1 className="lg-title">¡Hola de nuevo!</h1>
            <p className="lg-sub">Ingresa con tu correo institucional.</p>

            <button className="lg-btn" type="button" onClick={onEntrar} disabled={enviando}>
              <i className="fa-brands fa-google" />
              {enviando ? "Entrando..." : "¡Vamos!"}
            </button>
            {error && <p className="lg-error">{error}</p>}

            <div className="lg-card-footer">
              <div className="lg-social" aria-label="Redes sociales">
                <a href="https://hola.cloudcampuspro.com/"><i className="fa-solid fa-globe" /></a>
                <a href="https://api.whatsapp.com/send/?phone=50671734366"><i className="fa-brands fa-whatsapp" /></a>
                <a href="https://www.facebook.com/cloudcampuspro"><i className="fa-brands fa-facebook-f" /></a>
                <a href="https://www.instagram.com/cloudcampuspro/"><i className="fa-brands fa-instagram" /></a>
                <a href="https://www.youtube.com/@cloudcampuspro3564"><i className="fa-brands fa-youtube" /></a>
                <a href="https://www.linkedin.com/company/cloudcampuspro/mycompany/"><i className="fa-brands fa-linkedin-in" /></a>
              </div>
              <div className="lg-links">
                <a href="https://cloudcampuspro.com/home/terminos/index.html">Términos y Condiciones</a> ·
                <a href="https://cloudcampuspro.com/home/privacidad.html">Política de Privacidad</a>
              </div>
              <div className="lg-year">Derechos Reservados 2025</div>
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
                  <h3>{s.titulo}</h3>
                  <p>{s.texto}</p>
                  <a href={s.enlace} className="lg-cta">{s.boton}</a>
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
    </div>
  );
}
