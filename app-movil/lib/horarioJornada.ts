import { aISOConOffset, fechaEnZona, fechaHoraEnZona } from '@/lib/fecha';
import { ErrorDominio } from '@/types/dominio';

/**
 * Valida fecha y horas de una jornada (HU05 CA01) antes de enviarlas. El
 * servidor vuelve a comprobarlo con sus restricciones `CHECK`.
 */
export function validarRangoHorarioJornada(
  fecha: string,
  horaInicio: string,
  horaFin: string,
): { inicioISO: string; finISO: string } {
  let inicio: Date;
  let fin: Date;
  try {
    inicio = fechaHoraEnZona(fecha, horaInicio);
    fin = fechaHoraEnZona(fecha, horaFin);
  } catch {
    throw new ErrorDominio('ERR_HORA_INVALIDA', 'Ingresa una fecha y horas válidas.');
  }
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) {
    throw new ErrorDominio('ERR_HORA_INVALIDA', 'La fecha o las horas no tienen un formato válido.');
  }
  if (fechaEnZona(inicio) !== fechaEnZona(fin)) {
    throw new ErrorDominio('ERR_HORA_INVALIDA', 'La jornada debe empezar y terminar el mismo día.');
  }
  if (fin <= inicio) {
    throw new ErrorDominio('ERR_HORA_INVALIDA', 'El fin debe ser posterior al inicio.');
  }
  return { inicioISO: aISOConOffset(inicio), finISO: aISOConOffset(fin) };
}
