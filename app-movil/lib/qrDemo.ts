/**
 * Codigo QR fijo para la demo local (sin Supabase).
 * Solo se acepta mientras la app use datos de prueba; el RPC real nunca lo acepta.
 */
export const CODIGO_QR_DEMO = 'asistencia-demo';

export const MENSAJE_QR_INVALIDO_DEMO =
  'Este código no es de la jornada. Pide al responsable que lo muestre de nuevo.';

export function esCodigoQRDemoValido(texto: string): boolean {
  return texto.trim().toLowerCase() === CODIGO_QR_DEMO;
}
