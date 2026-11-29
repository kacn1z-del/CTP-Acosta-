// Clave estándar temporal para el primer ingreso. Se define en Vercel con la variable
// VITE_CLAVE_ESTANDAR (mínimo 6 caracteres). Cambiarla antes de dar el sistema a más personas.
// Nota: como la app corre en el navegador, esta clave no es secreta; es solo para la etapa de pruebas.
export const CLAVE_ESTANDAR: string = import.meta.env.VITE_CLAVE_ESTANDAR || "CTPAcosta2026";

// Para cuando se vuelva al ingreso con correo institucional (Google).
export const DOMINIOS_INSTITUCIONALES = ["mep.go.cr"];

// Nota mínima de aprobación. Confirmar con el reglamento vigente del MEP.
export const NOTA_MINIMA_APROBACION = 70;
