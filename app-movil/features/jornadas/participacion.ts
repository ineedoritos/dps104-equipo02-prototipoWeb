import type { TonoEstado } from '@/components/ui/Estado';
import { fechaEnZona } from '@/lib/fecha';
import { horaCorta } from '@/lib/formato';
import type { Asistencia, EstadoJornada, Jornada } from '@/types/dominio';

/**
 * Estado de la participacion propia en una jornada (15a, 15b y 15c):
 * - sin_registrar: aun no hay marca.
 * - entrada: hay entrada y falta la salida (con control de horas).
 * - completo: presencia confirmada (con salida si hay control de horas).
 * - ausente / justificada: el responsable la registro asi.
 */
export type MiParticipacion = 'sin_registrar' | 'entrada' | 'completo' | 'ausente' | 'justificada';

export function calcularMiParticipacion(jornada: Jornada, asistencia?: Asistencia): MiParticipacion {
  if (!asistencia) return 'sin_registrar';
  if (asistencia.estado === 'ausente') return 'ausente';
  if (asistencia.estado === 'justificada') return 'justificada';
  if (jornada.control_horas && asistencia.hora_entrada && !asistencia.hora_salida) return 'entrada';
  return 'completo';
}

export function fueAjustada(jornada: Jornada, asistencia?: Asistencia): boolean {
  return Boolean(
    asistencia &&
      jornada.control_horas &&
      asistencia.estado === 'presente' &&
      asistencia.duracion_minutos !== null &&
      asistencia.minutos_reconocidos !== null &&
      asistencia.minutos_reconocidos < asistencia.duracion_minutos,
  );
}

/** Titulo, detalle y tono de la tarjeta "Mi participacion". */
export function describirMiParticipacion(
  jornada: Jornada,
  asistencia: Asistencia | undefined,
): { titulo: string; detalle: string; tono: TonoEstado } {
  const estado = calcularMiParticipacion(jornada, asistencia);
  switch (estado) {
    case 'sin_registrar':
      return {
        titulo: 'Sin registrar',
        detalle: jornada.control_horas ? 'Aún no has registrado tu entrada.' : 'Aún no has registrado tu presencia.',
        tono: 'sinRegistro',
      };
    case 'entrada':
      return {
        titulo: 'Entrada registrada',
        detalle: `Entrada: ${horaCorta(asistencia?.hora_entrada)} · Salida pendiente`,
        tono: 'enCurso',
      };
    case 'ausente':
      return { titulo: 'Ausente', detalle: 'El responsable registró tu ausencia.', tono: 'ausente' };
    case 'justificada':
      return {
        titulo: 'Ausencia justificada',
        detalle: asistencia?.motivo_ausencia ?? 'Con motivo registrado.',
        tono: 'justificada',
      };
    default:
      return {
        titulo: 'Registro completado',
        detalle: jornada.control_horas
          ? `Entrada ${horaCorta(asistencia?.hora_entrada)} · Salida ${horaCorta(asistencia?.hora_salida)}`
          : 'Tu presencia quedó registrada.',
        tono: 'presente',
      };
  }
}

/** Texto corto del registro propio para listas de jornadas del participante. */
export function textoMiRegistro(
  jornada: Jornada,
  estadoJornada: EstadoJornada,
  asistencia?: Asistencia,
): string | undefined {
  if (jornada.cancelada) return 'Cancelada · no cuenta';
  const estado = calcularMiParticipacion(jornada, asistencia);
  if (estado === 'sin_registrar') {
    if (estadoJornada === 'en_curso') return 'Sin registrar';
    return estadoJornada === 'finalizada' ? 'Sin registro' : undefined;
  }
  if (estado === 'entrada') return 'Entrada registrada';
  if (estado === 'ausente') return 'Ausente';
  if (estado === 'justificada') return 'Justificada';
  return fueAjustada(jornada, asistencia) ? 'Registro con ajuste' : 'Registro completado';
}

export type ClaseJornada = 'activas' | 'proximas' | 'pasadas';

/** Activas: en curso o de hoy. Proximas: dias siguientes. Pasadas: finalizadas o canceladas. */
export function clasificarJornada(jornada: Jornada, estado: EstadoJornada): ClaseJornada {
  if (estado === 'en_curso') return 'activas';
  if (estado === 'programada') {
    return fechaEnZona(jornada.inicio_en) === fechaEnZona() ? 'activas' : 'proximas';
  }
  return 'pasadas';
}
