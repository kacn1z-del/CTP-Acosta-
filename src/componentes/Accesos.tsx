import { useEffect, useState } from "react";
import { useIdioma } from "../lib/idiomas";
import { cargarFavoritosNube, guardarFavoritosNube } from "../lib/favoritos";
import type { ItemNav } from "./Carcasa";

export type Categoria = "general" | "academico";

export type Acceso = ItemNav & {
  categoria: Categoria;
  favoritoPorDefecto: boolean;
};

type Props = {
  uid: string;
  accesos: Acceso[];
  onIr: (id: string) => void;
};

function leerFavoritos(uid: string, accesos: Acceso[]): string[] {
  const porDefecto = accesos.filter((a) => a.favoritoPorDefecto).map((a) => a.id);
  try {
    const guardado = localStorage.getItem(`ctp:fav:${uid}`);
    if (!guardado) return porDefecto;
    const lista = JSON.parse(guardado);
    if (Array.isArray(lista)) {
      return lista.filter((id): id is string => typeof id === "string" && accesos.some((a) => a.id === id));
    }
  } catch {
    // sin almacenamiento disponible: se usan los favoritos por defecto
  }
  return porDefecto;
}

export default function Accesos({ uid, accesos, onIr }: Props) {
  const { t } = useIdioma();
  const [favoritos, setFavoritos] = useState<string[]>(() => leerFavoritos(uid, accesos));
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"todos" | Categoria>("todos");

  // Los favoritos de la cuenta (en la nube) mandan sobre los del dispositivo.
  useEffect(() => {
    let cancelado = false;
    cargarFavoritosNube(uid)
      .then((ids) => {
        if (cancelado || !ids) return;
        setFavoritos(ids.filter((id) => accesos.some((a) => a.id === id)));
      })
      .catch((e) => console.error(e)); // sin permiso o sin conexión: se usan los del dispositivo
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  function alternar(id: string) {
    const nuevo = favoritos.includes(id) ? favoritos.filter((x) => x !== id) : [...favoritos, id];
    setFavoritos(nuevo);
    try {
      localStorage.setItem(`ctp:fav:${uid}`, JSON.stringify(nuevo));
    } catch {
      // si no se puede guardar, igual funciona durante esta sesión
    }
    guardarFavoritosNube(uid, nuevo).catch((e) => console.error(e));
  }

  const listaFavoritos = accesos.filter((a) => favoritos.includes(a.id));
  const termino = busqueda.trim().toLowerCase();
  const masAccesos = accesos.filter(
    (a) =>
      !favoritos.includes(a.id) &&
      (filtro === "todos" || a.categoria === filtro) &&
      a.etiqueta.toLowerCase().includes(termino)
  );

  function tarjeta(a: Acceso, esFavorito: boolean) {
    return (
      <div
        className="ci-acceso"
        key={a.id}
        role="button"
        tabIndex={0}
        onClick={() => onIr(a.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onIr(a.id);
        }}
      >
        <span className="ico">
          <i className={a.icono} />
        </span>
        <span className="nom">
          {t(a.etiqueta)}
          {a.contador ? ` (${a.contador})` : ""}
        </span>
        <button
          className={`fav${esFavorito ? "" : " off"}`}
          aria-label={esFavorito ? `Quitar ${a.etiqueta} de favoritos` : `Agregar ${a.etiqueta} a favoritos`}
          onClick={(e) => {
            e.stopPropagation();
            alternar(a.id);
          }}
        >
          <i className={esFavorito ? "fa-solid fa-star" : "fa-regular fa-star"} />
        </button>
      </div>
    );
  }

  return (
    <>
      <h2 className="ci-h">
        <i className="fa-solid fa-star" /> {t("Favoritos")}
      </h2>
      {listaFavoritos.length === 0 ? (
        <p className="ci-vacio">{t("Toca la estrella de un acceso para agregarlo aquí.")}</p>
      ) : (
        <div className="ci-grid">{listaFavoritos.map((a) => tarjeta(a, true))}</div>
      )}

      <h2 className="ci-h" style={{ marginTop: 26 }}>
        {t("Más accesos")}
      </h2>
      <label className="ci-buscar">
        <i className="fa-solid fa-magnifying-glass" />
        <input
          type="search"
          placeholder={t("Buscar un acceso")}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </label>
      <div className="ci-chips">
        {(
          [
            ["todos", "Todos"],
            ["general", "General"],
            ["academico", "Académico"],
          ] as [typeof filtro, string][]
        ).map(([valor, texto]) => (
          <button
            key={valor}
            className={`ci-chip${filtro === valor ? " activa" : ""}`}
            onClick={() => setFiltro(valor)}
          >
            {t(texto)}
          </button>
        ))}
      </div>
      <p className="ci-cuenta">{masAccesos.length} {t("accesos disponibles")}</p>
      {masAccesos.length > 0 && (
        <div className="ci-grid" style={{ marginTop: 14 }}>
          {masAccesos.map((a) => tarjeta(a, false))}
        </div>
      )}
    </>
  );
}
