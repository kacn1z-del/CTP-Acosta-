import { useRef, useState, type ChangeEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { doc, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import type { Rol, Usuario } from "../types";
import { db, storage } from "../lib/firebase";
import { barrasCode39 } from "../lib/codigoBarras";
import { useIdioma } from "../lib/idiomas";

const ETIQUETA_ROL: Record<Rol, string> = {
  estudiante: "Estudiante",
  encargado: "Encargado",
  chofer: "Chofer",
  profesor: "Docente",
  administrativo: "Administrativo",
};

// Recorta la foto al centro y la reduce (480x600) para que pese poco.
async function prepararFoto(archivo: File): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => mal(new Error("No se pudo leer la foto."));
      i.src = url;
    });
    const W = 480;
    const H = 600;
    const escala = Math.max(W / img.width, H / img.height);
    const w = img.width * escala;
    const h = img.height * escala;
    const lienzo = document.createElement("canvas");
    lienzo.width = W;
    lienzo.height = H;
    lienzo.getContext("2d")!.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    return await new Promise<Blob>((ok, mal) =>
      lienzo.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo preparar la foto."))), "image/jpeg", 0.85)
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function Carnet({ perfil }: { perfil: Usuario }) {
  const { t } = useIdioma();
  const [reverso, setReverso] = useState(false);
  const [foto, setFoto] = useState<string | undefined>(perfil.fotoUrl);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);

  const iniciales = perfil.nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();
  const partes = perfil.nombre.trim().split(/\s+/);
  const nombreGrande = partes[0] ?? perfil.nombre;
  const apellidos = partes.slice(1).join(" ");

  const codigo = perfil.uid.slice(0, 8).toUpperCase();
  const { barras, total } = barrasCode39(codigo);

  async function elegirFoto(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setError(null);
    setSubiendo(true);
    try {
      const blob = await prepararFoto(archivo);
      const r = ref(storage, `fotos/${perfil.uid}/perfil.jpg`);
      await uploadBytes(r, blob, { contentType: "image/jpeg" });
      const url = `${await getDownloadURL(r)}`;
      await updateDoc(doc(db, "usuarios", perfil.uid), { fotoUrl: url });
      setFoto(url);
    } catch (err) {
      console.error(err);
      setError("No se pudo guardar la foto. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <>
      <h2 className="ci-h">{t("Mi carnet")}</h2>
      <div className="ci-carnet-wrap">
        <div
          className="cc"
          role="button"
          tabIndex={0}
          aria-label={reverso ? t("Ver el frente del carnet") : t("Ver el reverso del carnet")}
          onClick={() => setReverso((v) => !v)}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setReverso((v) => !v)}
        >
          <span className="cc-cinta cc-cinta-1" aria-hidden="true" />
          <span className="cc-cinta cc-cinta-2" aria-hidden="true" />

          {!reverso ? (
            <>
              <div className="cc-cab">
                <div className="cc-escudo">
                  <img src="/img/Layer_2.png" alt="Escudo del colegio" />
                </div>
                <div className="cc-linea-v" aria-hidden="true" />
                <div className="cc-titulo">
                  <span>COLEGIO TÉCNICO</span>
                  <span>PROFESIONAL DE</span>
                  <b>ACOSTA</b>
                </div>
              </div>
              <div className="cc-lema">Verdad y Luz · Desde 1966</div>

              <div className="cc-medio">
                <div className="cc-foto">
                  {foto ? <img src={foto} alt={`Foto de ${perfil.nombre}`} /> : <span>{iniciales}</span>}
                </div>
                <div className="cc-escena" aria-hidden="true" />
              </div>

              <div className="cc-nombre">
                <span className="cc-gorro" aria-hidden="true">
                  <i className="fa-solid fa-graduation-cap" />
                </span>
                <div className="cc-nombre-txt">
                  <strong className={nombreGrande.length > 11 ? "largo" : ""}>{nombreGrande}</strong>
                  {apellidos && <em>{apellidos}</em>}
                  <small>
                    <i /> {t(ETIQUETA_ROL[perfil.rol]).toUpperCase()} <i />
                  </small>
                </div>
              </div>

              <div className="cc-datos">
                <div className="cc-filas">
                  {perfil.nivel && (
                    <div className="cc-fila">
                      <span className="cc-ico">
                        <i className="fa-solid fa-chart-simple" />
                      </span>
                      <div>
                        <small>{t("NIVEL")}</small>
                        <b>{perfil.nivel}°</b>
                      </div>
                    </div>
                  )}
                  <div className="cc-fila">
                    <span className="cc-ico">
                      <i className="fa-regular fa-envelope" />
                    </span>
                    <div>
                      <small>{t("CORREO INSTITUCIONAL")}</small>
                      <b className="correo">{perfil.correo}</b>
                    </div>
                  </div>
                  <div className="cc-fila">
                    <span className="cc-ico">
                      <i className="fa-solid fa-barcode" />
                    </span>
                    <div>
                      <small>{t("CÓDIGO")}</small>
                      <b>{codigo}</b>
                    </div>
                  </div>
                </div>
                <div className="cc-qr">
                  <QRCodeSVG value={`CTP-ACOSTA:${perfil.uid}`} size={92} fgColor="#0b1f4a" />
                </div>
              </div>

              <div className="cc-pie">
                <div className="cc-firma">
                  <span>{t("Dirección")}</span>
                </div>
                <div className="cc-lema2">
                  Formando personas,
                  <br />
                  construyendo futuro
                </div>
                <div className="cc-medalla" aria-hidden="true">
                  <i className="fa-solid fa-graduation-cap" />
                </div>
              </div>
              <div className="cc-barras" aria-label={`${t("Código de barras")} ${codigo}`}>
                <svg viewBox={`0 0 ${total} 40`} preserveAspectRatio="none" aria-hidden="true">
                  {barras.map((b) => (
                    <rect key={b.x} x={b.x} y={0} width={b.ancho} height={40} fill="#111" />
                  ))}
                </svg>
              </div>
            </>
          ) : (
            <div className="cc-reverso">
              <img className="cc-reverso-escudo" src="/img/Layer_2.png" alt="" />
              <h3>{t("Validación de carnet")}</h3>
              <div className="cc-qr grande">
                <QRCodeSVG value={`CTP-ACOSTA:${perfil.uid}`} size={190} fgColor="#0b1f4a" />
              </div>
              <p>{t("Presenta este código en la entrada del colegio.")}</p>
              <small>
                {t("Este carnet es personal e intransferible. Si lo encuentras, repórtalo al Colegio Técnico Profesional de Acosta.")}
              </small>
              <div className="cc-barras ancho">
                <svg viewBox={`0 0 ${total} 40`} preserveAspectRatio="none" aria-hidden="true">
                  {barras.map((b) => (
                    <rect key={b.x} x={b.x} y={0} width={b.ancho} height={40} fill="#111" />
                  ))}
                </svg>
              </div>
              <div className="cc-codigo-txt">{codigo}</div>
            </div>
          )}
        </div>

        <div className="cc-acciones">
          <button className="ci-girar" onClick={() => setReverso((v) => !v)}>
            <i className="fa-solid fa-rotate" /> {t("Girar")}
          </button>
          <button className="ci-girar" onClick={() => entrada.current?.click()} disabled={subiendo}>
            <i className="fa-solid fa-camera" /> {subiendo ? t("Guardando...") : foto ? t("Cambiar foto") : t("Poner mi foto")}
          </button>
          <input ref={entrada} type="file" accept="image/*" hidden onChange={elegirFoto} />
        </div>
        {error && (
          <p className="ci-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </>
  );
}
