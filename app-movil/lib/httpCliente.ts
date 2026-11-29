import { type AxiosInstance, create, isAxiosError, isCancel } from 'axios';

const TIMEOUT_HTTP_MS = 8_000;

/**
 * Crea un cliente HTTP reutilizable sobre axios con tiempo limite de 8 s y
 * cabecera JSON por defecto. Ningun hook ni componente llama a axios o fetch
 * directamente: los servicios externos en `lib/` usan esta fabrica.
 */
export function crearCliente(baseURL: string): AxiosInstance {
  return create({
    baseURL,
    timeout: TIMEOUT_HTTP_MS,
    headers: {
      Accept: 'application/json',
    },
  });
}

/** Indica si el error corresponde a una peticion cancelada con AbortSignal. */
export function esErrorCancelacionHttp(error: unknown): boolean {
  if (isCancel(error)) {
    return true;
  }
  if (isAxiosError(error) && error.code === 'ERR_CANCELED') {
    return true;
  }
  if (error instanceof Error && (error.name === 'AbortError' || error.name === 'CanceledError')) {
    return true;
  }
  return false;
}

/**
 * Traduce errores de red, tiempo agotado y respuestas HTTP a mensajes claros
 * en espanol. Devuelve `null` si la solicitud fue cancelada deliberadamente.
 */
export function mensajeDeErrorHttp(
  error: unknown,
  respaldo = 'No pudimos completar la consulta. Intenta de nuevo.',
): string | null {
  if (esErrorCancelacionHttp(error)) {
    return null;
  }

  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'La conexión tardó demasiado. Intenta de nuevo.';
    }
    if (!error.response) {
      return 'Sin conexión a internet. Verifica tu red e intenta de nuevo.';
    }
    const status = error.response.status;
    if (status >= 500) {
      return 'El servicio no está disponible en este momento. Intenta de nuevo más tarde.';
    }
    if (status >= 400) {
      return 'No pudimos completar la consulta. Verifica los datos e intenta de nuevo.';
    }
  }

  return respaldo;
}
