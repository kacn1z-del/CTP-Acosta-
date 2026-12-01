import { useIdioma } from "../lib/idiomas";

type Props = { onCerrar: () => void };

// Aviso de privacidad. BORRADOR: debe revisarlo la dirección del colegio / el MEP antes de darlo por oficial.
export default function Privacidad({ onCerrar }: Props) {
  const { t } = useIdioma();
  return (
    <div className="ci ci-capa">
      <div className="ci-velo" onClick={onCerrar} />
      <div className="ci-modal" role="dialog" aria-label={t("Privacidad y términos")}>
        <button className="ci-masc-cerrar" aria-label={t("Cerrar")} onClick={onCerrar} autoFocus>
          <i className="fa-solid fa-xmark" />
        </button>
        <h2 className="ci-h2">{t("Privacidad y términos")}</h2>
        <div className="ci-texto-legal">
          <h3>Qué datos guardamos</h3>
          <p>
            Nombre, correo, rol (estudiante, docente, encargado, chofer o administración), nivel y grupo, notas,
            asistencia, mensajes dentro de la plataforma y las preferencias de la app (idioma, modo oscuro,
            favoritos). Si activas las notificaciones, guardamos un código de tu teléfono para poder enviártelas. Solo
            las personas que conducen una ruta de bus comparten su ubicación, y únicamente mientras el recorrido está
            activo.
          </p>
          <h3>Para qué los usamos</h3>
          <p>
            Para que la comunidad del CTP de Acosta consulte avisos, notas, horarios, asistencia, rutas y mensajes. No
            vendemos ni compartimos tus datos con empresas para publicidad.
          </p>
          <h3>Quién los ve</h3>
          <p>
            Cada estudiante ve su información. Los encargados ven la de sus hijos o hijas. El personal docente y
            administrativo ve la información necesaria para su trabajo. Los mensajes solo los ven quien los envía y
            quien los recibe.
          </p>
          <h3>Menores de edad</h3>
          <p>
            La plataforma la usan personas menores de edad. Por eso el acceso es solo con una cuenta creada por el
            colegio y cada encargado tiene acceso únicamente a su familia.
          </p>
          <h3>Tus derechos</h3>
          <p>
            Puedes pedir ver, corregir o eliminar tus datos escribiendo a <b>ctp.deacosta@mep.go.cr</b> o llamando al
            +506 2410 2434, conforme a la Ley de Protección de la Persona frente al tratamiento de sus datos
            personales (Ley 8968).
          </p>
          <h3>Uso responsable</h3>
          <p>
            Cuida tu contraseña y no la compartas. Trata con respeto a las demás personas en los mensajes y en el
            diccionario. El colegio puede cerrar cuentas que se usen para acosar o dañar a otras personas.
          </p>
        </div>
        <button className="ci-btn bloque" onClick={onCerrar}>
          {t("Entendido")}
        </button>
      </div>
    </div>
  );
}
