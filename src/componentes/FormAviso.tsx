import { useState, type FormEvent } from "react";
import type { Nivel } from "../types";
import { publicarAviso } from "../lib/campus";
import { useIdioma } from "../lib/idiomas";

const NIVELES: Nivel[] = [7, 8, 9, 10, 11, 12];

type Props = {
  autor: string;
  onPublicado?: () => void;
};

export default function FormAviso({ autor, onPublicado }: Props) {
  const { t } = useIdioma();
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [niveles, setNiveles] = useState<Nivel[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function alternarNivel(n: Nivel) {
    setNiveles((actual) => (actual.includes(n) ? actual.filter((x) => x !== n) : [...actual, n]));
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMensaje(null);
    setError(null);
    if (!titulo.trim() || !texto.trim()) {
      setError("Escribe el título y el texto del aviso.");
      return;
    }
    setEnviando(true);
    try {
      await publicarAviso(titulo, texto, niveles, autor);
      setTitulo("");
      setTexto("");
      setNiveles([]);
      setMensaje("Aviso publicado.");
      onPublicado?.();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "No se pudo publicar el aviso.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="ci-card">
      <h2 className="ci-h2">{t("Publicar aviso")}</h2>
      <form className="ci-form" onSubmit={enviar}>
        <label className="ci-campo">
          <span>{t("Título")}</span>
          <input className="ci-input" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </label>
        <label className="ci-campo">
          <span>{t("Texto")}</span>
          <textarea
            className="ci-input"
            rows={5}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </label>
        <div className="ci-campo">
          <span>{t("Niveles (sin marcar = para todos)")}</span>
          <div className="ci-niveles">
            {NIVELES.map((n) => (
              <button
                type="button"
                key={n}
                className={`ci-nivel${niveles.includes(n) ? " activa" : ""}`}
                onClick={() => alternarNivel(n)}
              >
                {n}°
              </button>
            ))}
          </div>
        </div>
        {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
        {error && <p className="ci-error" role="alert">{error}</p>}
        <button className="ci-btn bloque" type="submit" disabled={enviando}>
          {enviando ? t("Publicando...") : t("Publicar")}
        </button>
      </form>
    </section>
  );
}
