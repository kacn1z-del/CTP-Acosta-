import { useState, type FormEvent } from "react";
import type { Ruta } from "../types";
import { eliminarRuta, guardarRuta } from "../lib/rutas";
import { useIdioma } from "../lib/idiomas";
import RutasVista from "./RutasVista";

const VACIO = { nombre: "", empresa: "", placa: "", chofer: "", telefono: "", recorrido: "" };

export default function RutasAdmin() {
  const { t } = useIdioma();
  const [form, setForm] = useState(VACIO);
  const [editando, setEditando] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function cambiar(campo: keyof typeof VACIO, valor: string) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    if (!form.nombre.trim() || !form.empresa.trim() || !form.placa.trim() || !form.chofer.trim()) {
      setError("Escribe el nombre de la ruta, la empresa, la placa y el chofer.");
      return;
    }
    setEnviando(true);
    try {
      await guardarRuta(form, editando ?? undefined);
      setForm(VACIO);
      setEditando(null);
      setMensaje("Ruta guardada.");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "No se pudo guardar la ruta.");
    } finally {
      setEnviando(false);
    }
  }

  function editar(r: Ruta) {
    setEditando(r.id);
    setForm({
      nombre: r.nombre,
      empresa: r.empresa,
      placa: r.placa,
      chofer: r.chofer,
      telefono: r.telefono ?? "",
      recorrido: r.recorrido ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function quitar(r: Ruta) {
    if (!window.confirm(`¿Eliminar la ruta "${r.nombre}"?`)) return;
    try {
      await eliminarRuta(r.id);
      if (editando === r.id) {
        setEditando(null);
        setForm(VACIO);
      }
    } catch (err) {
      console.error(err);
      setError("No se pudo eliminar la ruta.");
    }
  }

  return (
    <>
      <section className="ci-card">
        <h2 className="ci-h2">{editando ? t("Editar ruta") : t("Agregar ruta de bus")}</h2>
        <form className="ci-form" onSubmit={guardar}>
          <label className="ci-campo">
            <span>{t("Nombre de la ruta")}</span>
            <input className="ci-input" value={form.nombre} onChange={(e) => cambiar("nombre", e.target.value)} placeholder="Acosta – San Ignacio" />
          </label>
          <label className="ci-campo">
            <span>{t("Empresa")}</span>
            <input className="ci-input" value={form.empresa} onChange={(e) => cambiar("empresa", e.target.value)} />
          </label>
          <label className="ci-campo">
            <span>{t("Placa del autobús")}</span>
            <input className="ci-input" value={form.placa} autoCapitalize="characters" onChange={(e) => cambiar("placa", e.target.value)} />
          </label>
          <label className="ci-campo">
            <span>{t("Nombre del chofer")}</span>
            <input className="ci-input" value={form.chofer} onChange={(e) => cambiar("chofer", e.target.value)} />
          </label>
          <label className="ci-campo">
            <span>{t("Teléfono del chofer (opcional)")}</span>
            <input className="ci-input" type="tel" inputMode="tel" value={form.telefono} onChange={(e) => cambiar("telefono", e.target.value)} />
          </label>
          <label className="ci-campo">
            <span>{t("Recorrido: paradas y horarios (opcional)")}</span>
            <textarea className="ci-input" rows={3} value={form.recorrido} onChange={(e) => cambiar("recorrido", e.target.value)} />
          </label>
          {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
          {error && <p className="ci-error" role="alert">{error}</p>}
          <button className="ci-btn bloque" type="submit" disabled={enviando}>
            {editando ? t("Guardar cambios") : t("Guardar ruta")}
          </button>
          {editando && (
            <button
              type="button"
              className="ci-btn-sec"
              onClick={() => {
                setEditando(null);
                setForm(VACIO);
              }}
            >
              {t("Cancelar")}
            </button>
          )}
        </form>
        <p className="ci-cuenta">
          {t("Para que una ruta tenga GPS, registra al chofer como persona con el rol Chofer y asígnale esta ruta.")}
        </p>
      </section>

      <div className="ci-h-fila">
        <h3>{t("Rutas")}</h3>
      </div>
      <RutasVista onEditar={editar} onEliminar={quitar} />
    </>
  );
}
