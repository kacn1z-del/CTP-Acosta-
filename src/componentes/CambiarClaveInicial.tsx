import { useState, type FormEvent } from "react";
import { doc, updateDoc } from "firebase/firestore";
import type { Usuario } from "../types";
import { cambiarClave, validarClaveNueva } from "../lib/auth";
import { db } from "../lib/firebase";

type Props = {
  perfil: Usuario;
  onListo: () => void;
  onSalir: () => void;
};

// Pantalla del primer ingreso: la persona cambia la clave que le dio el colegio.
export default function CambiarClaveInicial({ perfil, onListo, onSalir }: Props) {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetir, setRepetir] = useState("");
  const [ver, setVer] = useState(false);
  const [enviando, setEnviando] = useState(false);
  // true cuando la contraseña ya se cambió pero falta registrarlo (por ejemplo, si se cortó internet).
  const [pendienteRegistro, setPendienteRegistro] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!pendienteRegistro) {
      const problema = validarClaveNueva(nueva);
      if (problema) return setError(problema);
      if (nueva !== repetir) return setError("Las contraseñas nuevas no coinciden.");
    }
    setEnviando(true);
    try {
      if (!pendienteRegistro) {
        await cambiarClave(actual, nueva);
        setPendienteRegistro(true);
      }
      await updateDoc(doc(db, "usuarios", perfil.uid), { claveCambiada: true });
      onListo();
    } catch (err) {
      console.error(err);
      if (pendienteRegistro || (err as { code?: string })?.code?.startsWith("permission") || (err as { code?: string })?.code === "unavailable") {
        setPendienteRegistro(true);
        setError("Tu contraseña ya cambió, pero falta registrarlo. Toca el botón otra vez. Si no funciona, sal y entra con la contraseña nueva.");
      } else {
        setError(err instanceof Error ? err.message : "No se pudo cambiar la contraseña.");
      }
    } finally {
      setEnviando(false);
    }
  }

  const tipo = ver ? "text" : "password";
  return (
    <div className="ci ci-centrado">
      <form className="ci-form" onSubmit={enviar} style={{ maxWidth: 380, width: "100%", padding: 20, display: "grid", gap: 12 }}>
        <img src="/img/Layer_2.png" alt="" style={{ width: 70, margin: "0 auto" }} />
        <h1 style={{ fontSize: "1.4rem", textAlign: "center" }}>Crea tu contraseña</h1>
        <p style={{ textAlign: "center" }}>
          Hola, {perfil.nombre.split(" ")[0]}. Por seguridad, cambia la contraseña que te dio el colegio. Usa al menos
          8 caracteres, con letras y números.
        </p>
        <input
          className="ci-input"
          type={tipo}
          autoComplete="current-password"
          placeholder="Contraseña que te dio el colegio"
          aria-label="Contraseña que te dio el colegio"
          value={actual}
          onChange={(e) => setActual(e.target.value)}
          required
        />
        <input
          className="ci-input"
          type={tipo}
          autoComplete="new-password"
          placeholder="Contraseña nueva"
          aria-label="Contraseña nueva"
          value={nueva}
          onChange={(e) => setNueva(e.target.value)}
          required
        />
        <input
          className="ci-input"
          type={tipo}
          autoComplete="new-password"
          placeholder="Repite la contraseña nueva"
          aria-label="Repite la contraseña nueva"
          value={repetir}
          onChange={(e) => setRepetir(e.target.value)}
          required
        />
        <label className="ci-check">
          <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} />
          <span>Mostrar contraseñas</span>
        </label>
        {error && (
          <p className="ci-error" role="alert">
            {error}
          </p>
        )}
        <button className="ci-btn-principal" type="submit" disabled={enviando}>
          {enviando ? "Guardando..." : pendienteRegistro ? "Reintentar" : "Guardar y entrar"}
        </button>
        <button className="ci-btn-sec" type="button" onClick={onSalir} style={{ marginTop: 8 }}>
          Salir
        </button>
      </form>
    </div>
  );
}
