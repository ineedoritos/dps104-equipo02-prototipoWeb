import dayjs from 'dayjs';

import type { EstadoJornada, Jornada } from '@/types/dominio';

/**
 * Estado visible de una jornada: se deriva del horario y de `cancelada`
 * (HU06 CA01). No se guarda en la base.
 */
export function derivarEstadoJornada(jornada: Jornada, ahora = dayjs()): EstadoJornada {
  if (jornada.cancelada) {
    return 'cancelada';
  }
  const inicio = dayjs(jornada.inicio_en);
  const fin = dayjs(jornada.fin_en);
  if (ahora.isBefore(inicio)) {
    return 'programada';
  }
  if (ahora.isAfter(fin)) {
    return 'finalizada';
  }
  return 'en_curso';
}
