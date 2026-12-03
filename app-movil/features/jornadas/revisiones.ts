import type { Asistencia, SolicitudConNombre } from '@/types/dominio';

/** Reglas puras de las solicitudes de revision (HU13). */

/** Pendientes primero; dentro de cada grupo, la mas reciente arriba. */
export function ordenarSolicitudes(solicitudes: SolicitudConNombre[]): SolicitudConNombre[] {
  return [...solicitudes].sort((a, b) => {
    const pendienteA = a.estado === 'pendiente';
    if (pendienteA !== (b.estado === 'pendiente')) return pendienteA ? -1 : 1;
    return b.creado_en.localeCompare(a.creado_en);
  });
}

/** Mi solicitud mas reciente (la consulta ya llega ordenada por fecha). */
export function miSolicitud(solicitudes: SolicitudConNombre[], miId: string | undefined) {
  return solicitudes.find((s) => s.participante_id === miId);
}

/** Se puede marcar como resuelta solo si el registro cambio despues de pedir la revision. */
export function fueCorregida(solicitud: SolicitudConNombre, asistencia: Asistencia | undefined): boolean {
  if (!asistencia?.actualizado_en) return false;
  return new Date(asistencia.actualizado_en).getTime() > new Date(solicitud.creado_en).getTime();
}
