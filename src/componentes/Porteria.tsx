import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { RegistroPorteria, Usuario } from "../types";
import { useIdioma } from "../lib/idiomas";
import { obtenerUsuarios } from "../lib/datos";
import { borrarPorteria, buscarEstudiante, obtenerPorteriaDelDia, registrarPorteria } from "../lib/gestion";

type Props = { perfil: Usuario };

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };

export default function Porteria({ perfil }: Props) {
  const { t } = useIdioma();
  const [estudiantes, setEstudiantes] = useState<Usuario[]>([]);
  const [registros, setRegistros] = useState<RegistroPorteria[]>([]);
  const [camara, setCamara] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [ultimo, setUltimo] = useState<{ e: Usuario; r: RegistroPorteria } | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const flujo = useRef<MediaStream | null>(null);
  const ocupado = useRef(false);
  const ultimoLeido = useRef<{ texto: string; ms: number }>({ texto: "", ms: 0 });
  const listaRef = useRef<Usuario[]>([]);
  const registrosRef = useRef<RegistroPorteria[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [u, r] = await Promise.all([obtenerUsuarios(), obtenerPorteriaDelDia()]);
        const lista = u.filter((x) => x.rol === "estudiante");
        setEstudiantes(lista);
        listaRef.current = lista;
        setRegistros(r);
        registrosRef.current = r;
      } catch (e) {
        console.error(e);
        setError("No se pudo cargar la portería. ¿Publicaste las reglas nuevas?");
      }
    })();
    return detener;
  }, []);

  function detener() {
    flujo.current?.getTracks().forEach((p) => p.stop());
    flujo.current = null;
    setCamara(false);
  }

  const procesar = useCallback(
    async (texto: string) => {
      if (ocupado.current) return;
      const ahora = Date.now();
      if (ultimoLeido.current.texto === texto && ahora - ultimoLeido.current.ms < 5000) return;
      ultimoLeido.current = { texto, ms: ahora };
      const e = buscarEstudiante(listaRef.current, texto);
      if (!e) {
        setError("Código no reconocido.");
        setMensaje(null);
        return;
      }
      ocupado.current = true;
      try {
        // Alterna: si su último movimiento de hoy fue una entrada, ahora es salida.
        const suyos = registrosRef.current.filter((r) => r.estudianteId === e.uid);
        const tipo = suyos.length > 0 && suyos[0].tipo === "entrada" ? "salida" : "entrada";
        const r = await registrarPorteria(e, tipo, perfil.nombre);
        registrosRef.current = [r, ...registrosRef.current];
        setRegistros(registrosRef.current);
        setUltimo({ e, r });
        setError(null);
        setMensaje(`${tipo === "entrada" ? "Entrada" : "Salida"} registrada: ${e.nombre} · ${r.hora}`);
        if (navigator.vibrate) navigator.vibrate(80);
      } catch (err) {
        console.error(err);
        setError("No se pudo registrar el movimiento.");
      } finally {
        ocupado.current = false;
      }
    },
    [perfil.nombre]
  );

  async function iniciarCamara() {
    setError(null);
    setMensaje(null);
    try {
      const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      flujo.current = f;
      setCamara(true);
      requestAnimationFrame(() => {
        if (video.current) {
          video.current.srcObject = f;
          video.current.play().catch(() => {});
        }
        buclePrimero();
      });
    } catch (e) {
      console.error(e);
      setError("No se pudo abrir la cámara. Revisa el permiso del navegador o escribe el código.");
    }
  }

  async function buclePrimero() {
    let detector: Detector | null = null;
    type LectorQR = (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null;
    const lector: { fn: LectorQR | null } = { fn: null };
    const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
    if (BD) {
      try {
        detector = new BD({ formats: ["qr_code"] });
      } catch {
        detector = null;
      }
    }
    if (!detector) {
      try {
        const mod = await import(/* @vite-ignore */ "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/+esm");
        lector.fn = (mod.default ?? mod) as LectorQR;
      } catch (e) {
        console.error(e);
        setError("Este navegador no puede leer QR. Escribe el código del carnet.");
        detener();
        return;
      }
    }
    const lienzo = document.createElement("canvas");
    const ctx = lienzo.getContext("2d", { willReadFrequently: true });
    const paso = async () => {
      if (!flujo.current) return;
      const v = video.current;
      if (v && v.readyState >= 2) {
        try {
          if (detector) {
            const r = await detector.detect(v);
            if (r.length > 0) await procesar(r[0].rawValue);
          } else if (lector.fn && ctx) {
            lienzo.width = v.videoWidth;
            lienzo.height = v.videoHeight;
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
            const r = lector.fn(img.data, img.width, img.height);
            if (r?.data) await procesar(r.data);
          }
        } catch (e) {
          console.error(e);
        }
      }
      setTimeout(paso, 250);
    };
    paso();
  }

  function manual(e: FormEvent) {
    e.preventDefault();
    if (!codigo.trim()) return;
    procesar(codigo);
    setCodigo("");
    ultimoLeido.current = { texto: "", ms: 0 };
  }

  async function quitar(r: RegistroPorteria) {
    if (!window.confirm("¿Borrar este registro?")) return;
    try {
      await borrarPorteria(r.id);
      registrosRef.current = registrosRef.current.filter((x) => x.id !== r.id);
      setRegistros(registrosRef.current);
    } catch (e) {
      console.error(e);
      setError("Solo administración puede borrar registros.");
    }
  }

  const entradas = new Set(registros.filter((r) => r.tipo === "entrada").map((r) => r.estudianteId)).size;
  const dentro = estudiantes.filter((e) => {
    const m = registros.find((r) => r.estudianteId === e.uid);
    return m?.tipo === "entrada";
  }).length;

  return (
    <>
      {mensaje && <p className="ci-ok" role="status">{mensaje}</p>}
      {error && <p className="ci-error" role="alert">{error}</p>}

      <section className="ci-card">
        <h3 className="ci-h2">{t("Escanear carnet")}</h3>
        {!camara ? (
          <button className="ci-btn bloque" onClick={iniciarCamara}>
            <i className="fa-solid fa-camera" /> {t("Abrir cámara")}
          </button>
        ) : (
          <>
            <div className="ci-visor">
              <video ref={video} playsInline muted />
              <div className="ci-visor-marco" />
            </div>
            <button className="ci-btn-sec" onClick={detener}>
              {t("Cerrar cámara")}
            </button>
          </>
        )}
        <form className="ci-form" onSubmit={manual} style={{ marginTop: 14 }}>
          <label className="ci-campo">
            <span>{t("Código del carnet (o lector de código de barras)")}</span>
            <input
              className="ci-input"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="A1B2C3D4"
              autoCapitalize="characters"
              autoComplete="off"
            />
          </label>
          <button className="ci-btn bloque" type="submit">
            {t("Registrar")}
          </button>
        </form>
      </section>

      {ultimo && (
        <section className={`ci-card ci-porteria-res ${ultimo.r.tipo}`}>
          {ultimo.e.fotoUrl && <img src={ultimo.e.fotoUrl} alt="" className="ci-porteria-foto" />}
          <div>
            <strong>{ultimo.e.nombre}</strong>
            <small style={{ display: "block" }}>
              {ultimo.e.nivel ? `${ultimo.e.nivel}°` : ""}
              {ultimo.e.grupo ? ` · ${t("Grupo")} ${ultimo.e.grupo}` : ""}
            </small>
            <span className={`ci-estado ${ultimo.r.tipo === "entrada" ? "aprobada" : "pendiente"}`}>
              {ultimo.r.tipo === "entrada" ? t("Entrada") : t("Salida")} · {ultimo.r.hora}
            </span>
          </div>
        </section>
      )}

      <div className="ci-resumen-asis">
        <div className="ci-asis-caja presente">
          <b>{entradas}</b>
          <span>{t("Entraron hoy")}</span>
        </div>
        <div className="ci-asis-caja tardia">
          <b>{dentro}</b>
          <span>{t("En el colegio")}</span>
        </div>
      </div>

      <section className="ci-card">
        <h3 className="ci-h2">{t("Movimientos de hoy")}</h3>
        {registros.length === 0 && <p className="ci-vacio">{t("Aún no hay movimientos hoy.")}</p>}
        {registros.map((r) => (
          <div className="ci-item ci-fila-just" key={r.id}>
            <div>
              <strong>{r.nombre}</strong>
              <small>
                {r.nivel ? `${r.nivel}°` : ""}
                {r.grupo ? ` · ${r.grupo}` : ""}
              </small>
            </div>
            <span className={`ci-estado ${r.tipo === "entrada" ? "aprobada" : "pendiente"}`}>
              {r.tipo === "entrada" ? t("Entrada") : t("Salida")} {r.hora}
            </span>
            {perfil.rol === "administrativo" && (
              <button className="ci-icon-btn" aria-label="Borrar registro" onClick={() => quitar(r)}>
                <i className="fa-regular fa-trash-can" />
              </button>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
