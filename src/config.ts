// Dominios de correo institucional permitidos.
export const DOMINIOS_INSTITUCIONALES = ["mep.go.cr"];

// Correos de prueba (separados por coma) que pueden entrar sin ser del dominio institucional.
// Se definen en Vercel con la variable VITE_CORREOS_PRUEBA. Si no existe, no hay correos de prueba.
// Para entregar el sistema al colegio: borrar esa variable en Vercel y volver a desplegar.
export const CORREOS_DE_PRUEBA: string[] = (import.meta.env.VITE_CORREOS_PRUEBA ?? "")
  .split(",")
  .map((c: string) => c.trim().toLowerCase())
  .filter(Boolean);

// Nota mínima de aprobación. Confirmar con el reglamento vigente del MEP.
export const NOTA_MINIMA_APROBACION = 70;
