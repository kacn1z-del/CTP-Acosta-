import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Mensaje, Usuario } from "../types";
import { useIdioma } from "../lib/idiomas";
import AccionesAccesibles from "./AccionesAccesibles";
import {
  enviarMensaje,
  marcarLeido,
  obtenerDestinatarios,
  obtenerEnviados,
  obtenerRecibidos, MAX_ADJUNTOS, MAX_ADJUNTO_MB } from "../lib/campus";

type Pestana = "recibidos" | "enviados" | "nuevo";

type Props = {
  perfil: Usuario;
  // Avisa a la pantalla cuántos mensajes sin leer quedan (para el globito rojo).
  onNoLeidos: (cantidad: number) => void;
};

function fechaCorta(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function fechaCompleta(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("es-CR", { dateStyle: "medium", timeStyle: "short" });
}

export default function Mensajes({ perfil, onNoLeidos }: Props) {
  const { t } = useIdioma();
  const [pestana, setPestana] = useState<Pestana>("recibidos");
  const [recibidos, setRecibidos] = useState<Mensaje[]>([]);
  const [enviados, setEnviados] = useState<Mensaje[]>([]);
  const [abierto, setAbierto] = useState<Mensaje | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [destinatarios, setDestinatarios] = useState<Usuario[]>([]);
  const [paraUid, setParaUid] = useState("");
  const [asunto, setAsunto] = useState("");
  const [texto, setTexto] = useState("");
  const [archivos, setArchivos] = useState<File[]>([]);
  const [menuAdjuntar, setMenuAdjuntar] = useState(false);
  const [pistaTexto, setPistaTexto] = useState(false);
  const entradaArchivo = useRef<HTMLInputElement>(null);
  const entradaFototeca = useRef<HTMLInputElement>(null);
  const entradaCamara = useRef<HTMLInputElement>(null);
  const entradaDocumento = useRef<HTMLInputElement>(null);
  const cuadroMensaje = useRef<HTMLTextAreaElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function cargar() {
    try {
      const [r, e] = await Promise.all([obtenerRecibidos(perfil.uid), obtenerEnviados(perfil.uid)]);
      setRecibidos(r);
      setEnviados(e);
      onNoLeidos(r.filter((m) => !m.leido).length);
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar los mensajes.");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil.uid]);

  // La lista de destinatarios se carga solo la primera vez que se abre "Redactar".
  useEffect(() => {
    if (pestana !== "nuevo" || destinatarios.length > 0) return;
    obtenerDestinatarios(perfil)
      .then(setDestinatarios)
      .catch((err) => {
        console.error(err);
        setError("No se pudo cargar la lista de destinatarios.");
      });
  }, [pestana, destinatarios.length, perfil]);

  async function abrir(m: Mensaje) {
    setAbierto(m);
    if (m.para === perfil.uid && !m.leido) {
      try {
        await marcarLeido(m.id);
        const actualizados = recibidos.map((x) => (x.id === m.id ? { ...x, leido: true } : x));
        setRecibidos(actualizados);
        onNoLeidos(actualizados.filter((x) => !x.leido).length);
      } catch (err) {
        console.error(err);
      }
    }
  }

  // Para "Escanear documento" el nombre del archivo dice que es un documento.
  function agregarDocumento(lista: FileList | null) {
    if (!lista) return;
    const renombrados = Array.from(lista).map(
      (f, i) =>
        new File([f], `documento_${new Date().toISOString().slice(0, 10)}_${i + 1}.${f.type.split("/")[1] || "jpg"}`, {
          type: f.type,
        })
    );
    agregarArchivos(renombrados);
  }

  function agregarArchivos(lista: FileList | File[] | null) {
    if (!lista) return;
    setError(null);
    const nuevos = [...archivos, ...Array.from(lista)];
    if (nuevos.length > MAX_ADJUNTOS) {
      setError(`Puedes adjuntar hasta ${MAX_ADJUNTOS} archivos por mensaje (máx. ${MAX_ADJUNTO_MB} MB cada uno).`);
    }
    setArchivos(nuevos.slice(0, MAX_ADJUNTOS));
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    const para = destinatarios.find((d) => d.uid === paraUid);
    if (!para) {
      setError("Elige a quién enviar el mensaje.");
      return;
    }
    if (!asunto.trim() || !texto.trim()) {
      setError("Escribe el asunto y el mensaje.");
      return;
    }
    setEnviando(true);
    try {
      await enviarMensaje(perfil, para, asunto, texto, archivos);
      setArchivos([]);
      setAsunto("");
      setTexto("");
      setParaUid("");
      setMensaje("Mensaje enviado.");
      await cargar();
      setPestana("enviados");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "No se pudo enviar el mensaje.");
    } finally {
      setEnviando(false);
    }
  }

  const noLeidos = recibidos.filter((m) => !m.leido).length;

  if (abierto) {
    const esMio = abierto.de === perfil.uid;
    return (
      <>
        <button className="ci-volver" onClick={() => setAbierto(null)}>
          <i className="fa-solid fa-arrow-left" /> Volver
        </button>
        <article className="ci-card ci-detalle">
          <h2>{abierto.asunto}</h2>
          <div className="meta">
            <span>
              <i className="fa-regular fa-user" /> {esMio ? `Para: ${abierto.paraNombre}` : `De: ${abierto.deNombre}`}
            </span>
            <span>
              <i className="fa-regular fa-clock" /> {fechaCompleta(abierto.fecha)}
            </span>
          </div>
          <p className="cuerpo">{abierto.texto}</p>
          {abierto.adjuntos && abierto.adjuntos.length > 0 && (
            <div className="ci-adjuntos">
              {abierto.adjuntos.map((a) =>
                a.tipo.startsWith("video/") ? (
                  <video key={a.ruta} src={a.url} controls preload="metadata" aria-label={a.nombre} />
                ) : a.tipo.startsWith("image/") ? (
                  <a key={a.ruta} href={a.url} target="_blank" rel="noopener noreferrer">
                    <img src={a.url} alt={a.nombre} loading="lazy" />
                  </a>
                ) : a.tipo.startsWith("video/") ? (
                  <video key={a.ruta} src={a.url} controls preload="metadata" aria-label={a.nombre} />
                ) : (
                  <a key={a.ruta} className="ci-btn-sec" href={a.url} target="_blank" rel="noopener noreferrer">
                    <i className="fa-solid fa-file-arrow-down" /> {a.nombre}
                  </a>
                )
              )}
            </div>
          )}
          <AccionesAccesibles texto={`${abierto.asunto}. ${abierto.texto}`} nombreArchivo="mensaje.brf" />
          {!esMio && (
            <button
              className="ci-btn"
              onClick={() => {
                const remitente = destinatarios.find((d) => d.uid === abierto.de);
                setParaUid(remitente ? remitente.uid : "");
                setAsunto(abierto.asunto.startsWith("Re: ") ? abierto.asunto : `Re: ${abierto.asunto}`);
                setAbierto(null);
                setPestana("nuevo");
                if (!remitente) {
                  obtenerDestinatarios(perfil)
                    .then((lista) => {
                      setDestinatarios(lista);
                      setParaUid(lista.find((d) => d.uid === abierto.de)?.uid ?? "");
                    })
                    .catch(console.error);
                }
              }}
            >
              <i className="fa-solid fa-reply" /> Responder
            </button>
          )}
        </article>
      </>
    );
  }

  const lista = pestana === "recibidos" ? recibidos : enviados;

  return (
    <>
      <h2 className="ci-h">{t("Mensajes")}</h2>
      <div className="ci-chips" style={{ marginTop: 0 }}>
        <button
          className={`ci-chip${pestana === "recibidos" ? " activa" : ""}`}
          onClick={() => setPestana("recibidos")}
        >
          {t("Recibidos")}{noLeidos > 0 ? ` (${noLeidos})` : ""}
        </button>
        <button
          className={`ci-chip${pestana === "enviados" ? " activa" : ""}`}
          onClick={() => setPestana("enviados")}
        >
          {t("Enviados")}
        </button>
        <button
          className={`ci-chip${pestana === "nuevo" ? " activa" : ""}`}
          onClick={() => {
            setMensaje(null);
            setPestana("nuevo");
          }}
        >
          {t("Redactar")}
        </button>
      </div>

      {error && <p className="ci-error" role="alert">{error}</p>}
      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {cargando && <p className="ci-vacio">{t("Cargando mensajes...")}</p>}

      {pestana !== "nuevo" && !cargando && lista.length === 0 && (
        <p className="ci-vacio">{pestana === "recibidos" ? t("No tienes mensajes.") : t("Aún no has enviado mensajes.")}</p>
      )}

      {pestana !== "nuevo" &&
        lista.map((m) => {
          const sinLeer = pestana === "recibidos" && !m.leido;
          return (
            <div
              className={`ci-pub${sinLeer ? " sin-leer" : ""}`}
              key={m.id}
              role="button"
              tabIndex={0}
              onClick={() => abrir(m)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") abrir(m);
              }}
            >
              <div className="ico">
                <i className={sinLeer ? "fa-solid fa-envelope" : "fa-regular fa-envelope-open"} />
              </div>
              <div className="txt">
                <div className="tit" style={{ textTransform: "none" }}>
                  {m.asunto}
                </div>
                <div className="aut">
                  {pestana === "recibidos" ? m.deNombre : `Para: ${m.paraNombre}`}
                  {m.adjuntos && m.adjuntos.length > 0 && (
                    <i className="fa-solid fa-paperclip" style={{ marginLeft: 8 }} aria-label={t("Tiene archivos adjuntos")} />
                  )}
                </div>
                <div className="pre">{m.texto}</div>
              </div>
              <div className="fec">{fechaCorta(m.fecha)}</div>
            </div>
          );
        })}

      {pestana === "nuevo" && (
        <section className="ci-card">
          <form className="ci-form" onSubmit={enviar}>
            <label className="ci-campo">
              <span>{t("Para")}</span>
              <select className="ci-input" value={paraUid} onChange={(e) => setParaUid(e.target.value)}>
                <option value="">{t("Elige a quién escribir")}</option>
                {destinatarios.map((d) => (
                  <option key={d.uid} value={d.uid}>
                    {d.nombre}
                    {d.rol === "profesor" ? ` · ${t("Docente")}` : d.rol === "administrativo" ? ` · ${t("Administración")}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="ci-campo">
              <span>{t("Asunto")}</span>
              <input className="ci-input" value={asunto} onChange={(e) => setAsunto(e.target.value)} />
            </label>
            <label className="ci-campo">
              <span>{t("Mensaje")}</span>
              <textarea
                ref={cuadroMensaje}
                className="ci-input"
                rows={6}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
              />
            </label>
            <div className="ci-adjuntar">
              <button
                type="button"
                className="ci-btn-sec"
                aria-haspopup="menu"
                aria-expanded={menuAdjuntar}
                onClick={() => setMenuAdjuntar((v) => !v)}
              >
                <i className="fa-solid fa-paperclip" /> {t("Adjuntar")}
              </button>
            </div>
            {menuAdjuntar && (
              <div className="ci-menu-adjuntar" role="menu">
                <button type="button" role="menuitem" onClick={() => { setMenuAdjuntar(false); entradaArchivo.current?.click(); }}>
                  <i className="fa-regular fa-file" /> {t("Adjuntar archivo")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAdjuntar(false);
                    setPistaTexto(true);
                    cuadroMensaje.current?.focus();
                  }}
                >
                  <i className="fa-solid fa-text-width" /> {t("Escanear texto")}
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuAdjuntar(false); entradaDocumento.current?.click(); }}>
                  <i className="fa-solid fa-file-lines" /> {t("Escanear documento")}
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuAdjuntar(false); entradaFototeca.current?.click(); }}>
                  <i className="fa-regular fa-images" /> {t("Fototeca")}
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuAdjuntar(false); entradaCamara.current?.click(); }}>
                  <i className="fa-solid fa-camera" /> {t("Tomar foto o grabar video")}
                </button>
              </div>
            )}
            {pistaTexto && (
              <p className="ci-cuenta" role="status">
                {t("Para escanear texto con la cámara: toca el cuadro del mensaje, mantén presionado y elige «Escanear texto» (iPhone).")}
              </p>
            )}
            <input ref={entradaArchivo} type="file" multiple style={{ display: "none" }} onChange={(e) => { agregarArchivos(e.target.files); e.target.value = ""; }} />
            <input ref={entradaFototeca} type="file" accept="image/*,video/*" multiple style={{ display: "none" }} onChange={(e) => { agregarArchivos(e.target.files); e.target.value = ""; }} />
            <input ref={entradaCamara} type="file" accept="image/*,video/*" capture="environment" style={{ display: "none" }} onChange={(e) => { agregarArchivos(e.target.files); e.target.value = ""; }} />
            <input ref={entradaDocumento} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => { agregarDocumento(e.target.files); e.target.value = ""; }} />
            {archivos.map((a, i) => (
              <div className="ci-adjunto-sel" key={`${a.name}-${i}`}>
                <i className={a.type.startsWith("image/") ? "fa-regular fa-image" : a.type.startsWith("video/") ? "fa-solid fa-film" : "fa-regular fa-file"} />
                <span>{a.name}</span>
                <button
                  type="button"
                  className="ci-icon-btn"
                  aria-label={`${t("Quitar")} ${a.name}`}
                  onClick={() => setArchivos((l) => l.filter((_, j) => j !== i))}
                >
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>
            ))}
            <button className="ci-btn bloque" type="submit" disabled={enviando}>
              {enviando ? t("Enviando...") : t("Enviar")}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
