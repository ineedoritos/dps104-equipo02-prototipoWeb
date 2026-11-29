import { Estado } from '@/components/ui/Estado';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { formatearFecha } from '@/lib/fecha';
import { horaCorta } from '@/lib/formato';
import type { SolicitudRevision } from '@/types/dominio';

export interface RevisionCardProps {
  solicitud: SolicitudRevision;
  /** Nombre de quien la pidio (vista del responsable). */
  nombre?: string;
  onPress?: () => void;
}

/** RevisionCard: estado, motivo y resolucion de una solicitud de revision. */
export function RevisionCard({ solicitud, nombre, onPress }: RevisionCardProps) {
  const fecha = `${formatearFecha(solicitud.creado_en, { day: 'numeric', month: 'short' })} · ${horaCorta(solicitud.creado_en)}`;
  return (
    <Tarjeta
      accessibilityLabel={onPress ? `${nombre ?? 'Solicitud'}. ${solicitud.estado}. ${solicitud.motivo_solicitud}` : undefined}
      onPress={onPress}
    >
      <Estado tono={solicitud.estado} />
      {nombre ? <Texto variante="etiqueta">{nombre}</Texto> : null}
      <Texto variante="cuerpoSm">{solicitud.motivo_solicitud}</Texto>
      <Texto cifras tono="suave" variante="leyenda">
        Enviada {fecha}
      </Texto>
      {solicitud.motivo_resolucion ? (
        <Texto tono="suave" variante="cuerpoSm">
          Respuesta: {solicitud.motivo_resolucion}
        </Texto>
      ) : solicitud.estado === 'pendiente' && !nombre ? (
        <Texto tono="suave" variante="cuerpoSm">
          El responsable revisará el registro.
        </Texto>
      ) : null}
    </Tarjeta>
  );
}
