import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type Estado = { fallo: boolean };

// Si algo se rompe, en lugar de una pantalla en blanco se muestra este mensaje con un botón para reintentar.
export default class ErrorBoundary extends Component<Props, Estado> {
  state: Estado = { fallo: false };

  static getDerivedStateFromError(): Estado {
    return { fallo: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Error en la app:", error, info.componentStack);
  }

  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <div
        role="alert"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeContent: "center",
          gap: 12,
          textAlign: "center",
          padding: 24,
          background: "#ffffff",
          color: "#1f2a44",
        }}
      >
        <img src="/img/lucho.png" alt="" style={{ width: 130, margin: "0 auto" }} />
        <h1 style={{ fontSize: "1.3rem" }}>Ups, algo salió mal</h1>
        <p>Lucho ya lo anotó. Intenta cargar de nuevo; si sigue pasando, avisa a administración.</p>
        <button
          onClick={() => window.location.reload()}
          style={{ background: "#1d3a8a", color: "#fff", border: 0, borderRadius: 999, padding: "14px 22px", fontWeight: 800, fontSize: "1rem" }}
        >
          Volver a cargar
        </button>
      </div>
    );
  }
}
