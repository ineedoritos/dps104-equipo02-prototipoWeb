import { ESTADO_JORNADA, Estado } from '@/components/ui/Estado';
import { FilaLista } from '@/components/ui/FilaLista';
import { fechaCorta, rangoHorario } from '@/lib/formato';
import type { EstadoJornada, Jornada } from '@/types/dominio';

export interface JornadaCardProps {
  jornada: Jornada;
  estado: EstadoJornada;
  /** Texto de contexto: grupo (en Mis grupos) o estado de mi registro. */
  contexto?: string;
  /** Destaca la jornada en curso con el tinte `mint` (JornadaActivaCard). */
  activa?: boolean;
  onPress: () => void;
}

/**
 * JornadaCard / JornadaActivaCard: titulo, fecha y horario con el estado
 * vigente. Toda la fila abre el detalle de la jornada.
 */
export function JornadaCard({ jornada, estado, contexto, activa = false, onPress }: JornadaCardProps) {
  const meta = ESTADO_JORNADA[estado];
  const cuando = activa ? rangoHorario(jornada) : `${fechaCorta(jornada.inicio_en)} · ${rangoHorario(jornada)}`;
  return (
    <FilaLista
      derecha={activa ? undefined : <Estado etiqueta={meta.etiqueta} tono={meta.tono} />}
      icono={activa ? 'reloj' : undefined}
      onPress={onPress}
      subtitulo={contexto ? `${contexto} · ${cuando}` : cuando}
      tinte="mint"
      titulo={jornada.titulo}
    />
  );
}
