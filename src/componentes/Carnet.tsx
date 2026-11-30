import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { Rol, Usuario } from "../types";

const ETIQUETA_ROL: Record<Rol, string> = {
  estudiante: "Estudiante",
  encargado: "Encargado",
  chofer: "Chofer",
  profesor: "Docente",
  administrativo: "Administrativo",
};

export default function Carnet({ perfil }: { perfil: Usuario }) {
  const [reverso, setReverso] = useState(false);

  const iniciales = perfil.nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();

  const codigo = perfil.uid.slice(0, 8).toUpperCase();
  const claseRol = perfil.rol === "estudiante" ? "ci-rol" : "ci-rol docente";

  return (
    <>
      <h2 className="ci-h">Mi carnet</h2>
      <div className="ci-carnet-wrap">
        <div className="ci-carnet" onClick={() => setReverso((v) => !v)}>
          {!reverso ? (
            <>
              <div className="ci-carnet-cab">
                <img src="/img/Layer_2.png" alt="Escudo" />
                <div className="col">Colegio Técnico Profesional de Acosta</div>
                <div className="lema">Verdad y Luz · Desde 1966</div>
              </div>
              <div className="ci-foto">{iniciales}</div>
              <div className="ci-carnet-cuerpo">
                <div className="nom">{perfil.nombre}</div>
                <span className={claseRol}>{ETIQUETA_ROL[perfil.rol]}</span>
                <div className="ci-datos">
                  {perfil.nivel && (
                    <div>
                      <small>Nivel</small>
                      <b>{perfil.nivel}°</b>
                    </div>
                  )}
                  <div>
                    <small>Correo institucional</small>
                    <b>{perfil.correo}</b>
                  </div>
                  <div>
                    <small>Código</small>
                    <b>{codigo}</b>
                  </div>
                </div>
              </div>
              <div className="ci-carnet-pie">CTP ACOSTA · CARNET DIGITAL</div>
            </>
          ) : (
            <>
              <div className="ci-carnet-cab" style={{ paddingBottom: 18 }}>
                <div className="col">Validación de carnet</div>
              </div>
              <div className="legal">
                <div className="ci-qr">
                  <QRCodeSVG value={`CTP-ACOSTA:${perfil.uid}`} size={170} fgColor="#0b2a57" />
                </div>
                <div>Presenta este código en la entrada del colegio.</div>
                <small>
                  Este carnet es personal e intransferible. Si lo encuentras, repórtalo al Colegio
                  Técnico Profesional de Acosta.
                </small>
              </div>
              <div className="ci-carnet-pie">VERDAD Y LUZ</div>
            </>
          )}
        </div>
        <button className="ci-girar" onClick={() => setReverso((v) => !v)}>
          <i className="fa-solid fa-rotate" /> Girar
        </button>
      </div>
    </>
  );
}
