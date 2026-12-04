import { type CodigoErrorDominio, ErrorDominio } from '@/types/dominio';

/** Mensaje visible de un error: el del dominio o uno de respaldo que dice como seguir. */
export function mensajeDeError(error: unknown, respaldo: string): string {
  return error instanceof ErrorDominio ? error.message : respaldo;
}

export const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Mensajes en espanol para los codigos `ERR_*` del servidor
 * (`docs/database.md#errores`). Las pantallas pueden mostrar un texto mas
 * especifico; este es el que se usa si no lo hacen.
 */
const MENSAJES: Partial<Record<CodigoErrorDominio, string>> = {
  ERR_NO_AUTORIZADO: 'No tienes permiso para hacer esto en este grupo.',
  ERR_ULTIMO_RESPONSABLE: 'El grupo necesita al menos un responsable. Elige quién quedará a cargo.',
  ERR_USUARIO_NO_ENCONTRADO: 'No hay ninguna cuenta registrada con ese correo.',
  ERR_YA_ES_INTEGRANTE: 'Esa persona ya es integrante del grupo.',
  ERR_JORNADA_CANCELADA: 'La jornada está cancelada.',
  ERR_JORNADA_NO_INICIADA: 'La jornada todavía no ha comenzado.',
  ERR_HORARIO_BLOQUEADO: 'La jornada ya tiene registros: solo puedes cambiar el título y la descripción.',
  ERR_NO_ELEGIBLE: 'Esta persona no puede registrar asistencia en esta jornada.',
  ERR_QR_INVALIDO: 'Este código ya venció o no es de la jornada. Pide al responsable que lo muestre de nuevo.',
  ERR_GPS_SIN_PRECISION: 'La señal de ubicación es débil. Acércate a un lugar abierto y vuelve a intentar.',
  ERR_GPS_FUERA_DE_RADIO: 'Estás lejos del lugar de la jornada.',
  ERR_FOTO_OBLIGATORIA: 'Sube la foto obligatoria antes de completar tu asistencia.',
  ERR_HORA_INVALIDA: 'Revisa las horas: no pueden ser futuras ni quedar fuera de la jornada.',
  ERR_SOLAPAMIENTO_HORAS: 'Esas horas se cruzan con otra jornada registrada.',
  ERR_MOTIVO_OBLIGATORIO: 'Escribe el motivo para continuar.',
  ERR_SOLICITUD_PENDIENTE: 'Ya tienes una solicitud pendiente para esta jornada.',
  ERR_CREDENCIALES: 'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.',
  ERR_CORREO_DUPLICADO: 'Ya existe una cuenta registrada con ese correo.',
  ERR_SIN_CONEXION: 'No hay conexión. Revisa tu internet e intenta de nuevo.',
  ERR_DESCONOCIDO: 'Algo salió mal. Intenta de nuevo.',
  ERR_VALIDACION: 'Revisa los datos e intenta de nuevo.',
};

/** Codigos del servidor que la interfaz conoce con otro nombre. */
const ALIAS: Record<string, CodigoErrorDominio> = {
  ERR_QR_INVALIDO_O_VENCIDO: 'ERR_QR_INVALIDO',
};

const PATRON_CODIGO = /\bERR_[A-Z_]+\b/;

interface ErrorConMensaje {
  message?: unknown;
  code?: unknown;
  hint?: unknown;
  status?: unknown;
}

function codigoDeAuth(error: ErrorConMensaje): CodigoErrorDominio | null {
  const code = typeof error.code === 'string' ? error.code : '';
  if (code === 'invalid_credentials') return 'ERR_CREDENCIALES';
  if (code === 'user_already_exists' || code === 'email_exists') return 'ERR_CORREO_DUPLICADO';
  return null;
}

/**
 * Convierte cualquier error de Supabase (PostgREST, RPC o Auth) o de red en
 * `ErrorDominio`. Los servicios de `lib/servicios/` llaman a esta funcion y
 * nunca dejan salir un error crudo hacia los hooks.
 */
export function aErrorDominio(error: unknown): ErrorDominio {
  if (error instanceof ErrorDominio) {
    return error;
  }
  const e = (typeof error === 'object' && error !== null ? error : {}) as ErrorConMensaje;
  const mensaje = typeof e.message === 'string' ? e.message : '';

  const encontrado = mensaje.match(PATRON_CODIGO)?.[0];
  if (encontrado) {
    const codigo = ALIAS[encontrado] ?? (encontrado as CodigoErrorDominio);
    const pista = typeof e.hint === 'string' && e.hint.trim() ? e.hint : null;
    return new ErrorDominio(codigo, pista ?? MENSAJES[codigo] ?? MENSAJES.ERR_DESCONOCIDO!);
  }

  if (e.code === 'weak_password') {
    return new ErrorDominio('ERR_VALIDACION', 'Elige una contraseña más segura, de al menos 6 caracteres.');
  }
  if (e.code === 'email_not_confirmed') {
    return new ErrorDominio('ERR_CREDENCIALES', 'Confirma tu correo antes de iniciar sesión.');
  }

  const deAuth = codigoDeAuth(e);
  if (deAuth) {
    return new ErrorDominio(deAuth, MENSAJES[deAuth] ?? mensaje);
  }

  // RLS: Postgres responde 42501 cuando una politica rechaza la operacion.
  if (e.code === '42501') {
    return new ErrorDominio('ERR_NO_AUTORIZADO', MENSAJES.ERR_NO_AUTORIZADO!);
  }

  if (/network request failed|failed to fetch|fetch failed|timeout|abort/i.test(mensaje)) {
    return new ErrorDominio('ERR_SIN_CONEXION', MENSAJES.ERR_SIN_CONEXION!);
  }

  return new ErrorDominio('ERR_DESCONOCIDO', MENSAJES.ERR_DESCONOCIDO!);
}
