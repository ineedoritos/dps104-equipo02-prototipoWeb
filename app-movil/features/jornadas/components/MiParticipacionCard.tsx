import { Estado } from '@/components/ui/Estado';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { describirMiParticipacion } from '@/features/jornadas/participacion';
import type { Asistencia, Jornada } from '@/types/dominio';

/** MiParticipacionCard: estado confirmado de mi registro en la jornada (15a, 15b, 15c). */
export function MiParticipacionCard({ jornada, asistencia }: { jornada: Jornada; asistencia?: Asistencia }) {
  const { titulo, detalle, tono } = describirMiParticipacion(jornada, asistencia);
  return (
    <Tarjeta>
      <Estado etiqueta={titulo} tono={tono} />
      <Texto cifras tono="suave" variante="cuerpoSm">
        {detalle}
      </Texto>
    </Tarjeta>
  );
}
