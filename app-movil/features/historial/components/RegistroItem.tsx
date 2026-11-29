import { ESTADO_ASISTENCIA, Estado, type TonoEstado } from '@/components/ui/Estado';
import { FilaLista } from '@/components/ui/FilaLista';
import { fueAjustada } from '@/features/jornadas/participacion';
import { fechaCorta, horas } from '@/lib/formato';
import type { Asistencia, Jornada } from '@/types/dominio';

export interface RegistroItemProps {
  jornada: Jornada;
  asistencia: Asistencia;
  /** Nombre del grupo cuando la lista mezcla grupos (Mi historial). */
  grupoNombre?: string;
  onPress?: () => void;
}

function etiquetaRegistro(jornada: Jornada, asistencia: Asistencia): { tono: TonoEstado; etiqueta: string } {
  if (jornada.cancelada) return { tono: 'cancelada', etiqueta: 'No cuenta' };
  if (fueAjustada(jornada, asistencia)) return { tono: 'justificada', etiqueta: 'Ajustada' };
  return ESTADO_ASISTENCIA[asistencia.estado];
}

function detalleRegistro(jornada: Jornada, asistencia: Asistencia): string | null {
  if (asistencia.estado === 'justificada') return asistencia.motivo_ausencia;
  if (asistencia.estado !== 'presente' || !jornada.control_horas) return null;
  if (fueAjustada(jornada, asistencia)) {
    return `${horas(asistencia.duracion_minutos)} registradas · ${horas(asistencia.minutos_reconocidos)} reconocidas`;
  }
  return asistencia.duracion_minutos === null ? 'Salida pendiente' : horas(asistencia.duracion_minutos);
}

/** RegistroItem: una asistencia con fecha, estado y horas; abre Mi registro. */
export function RegistroItem({ jornada, asistencia, grupoNombre, onPress }: RegistroItemProps) {
  const etiqueta = etiquetaRegistro(jornada, asistencia);
  const partes = [grupoNombre, fechaCorta(jornada.inicio_en), detalleRegistro(jornada, asistencia)];
  return (
    <FilaLista
      derecha={<Estado etiqueta={etiqueta.etiqueta} tono={etiqueta.tono} />}
      onPress={onPress}
      subtitulo={partes.filter(Boolean).join(' · ')}
      titulo={jornada.titulo}
    />
  );
}
