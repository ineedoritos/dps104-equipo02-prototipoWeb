/** Mensajes breves que sobreviven al cambio de pantalla (los muestra `AvisoFlotante`). */
const DURACION_MS = 5_000;

let mensaje: string | null = null;
let temporizador: ReturnType<typeof setTimeout> | undefined;
const escuchas = new Set<() => void>();

function publicar(nuevo: string | null): void {
  mensaje = nuevo;
  escuchas.forEach((escucha) => escucha());
}

export function avisarError(texto: string): void {
  clearTimeout(temporizador);
  publicar(texto);
  temporizador = setTimeout(() => publicar(null), DURACION_MS);
}

export function suscribirAvisos(escucha: () => void): () => void {
  escuchas.add(escucha);
  return () => escuchas.delete(escucha);
}

export function leerAviso(): string | null {
  return mensaje;
}
