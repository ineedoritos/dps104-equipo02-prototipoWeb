import { ErrorDominio } from '@/types/dominio';

/** Mensaje visible de un error: el del dominio o uno de respaldo que dice como seguir. */
export function mensajeDeError(error: unknown, respaldo: string): string {
  return error instanceof ErrorDominio ? error.message : respaldo;
}

export const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
