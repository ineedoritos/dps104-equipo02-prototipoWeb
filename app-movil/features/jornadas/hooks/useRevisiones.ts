import { useState } from 'react';

import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { obtenerAsistenciasDeJornada } from '@/lib/gruposStore';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import {
  hayCorreccion,
  obtenerNombreUsuarioSolicitud,
  obtenerSolicitudesDeJornada,
  resolverSolicitud,
} from '@/lib/revisionesStore';
import { rutas } from '@/lib/rutas';
import type { SolicitudRevision } from '@/types/dominio';

const FUENTES = ['grupos', 'revisiones'] as const;

/**
 * Solicitudes de revision (20) y Resolver revision (20a). Se resuelve con
 * motivo y, si procede, despues de corregir asistencia u horas (HU13 CA03).
 */
export function useRevisiones() {
  const contexto = useContextoJornada(FUENTES);
  const { grupoId, jornadaId } = contexto;
  const volver = useVolver(rutas.jornada({ grupoId, jornadaId }));

  const { solicitudes, presentes } = useDatosStore(
    () => ({
      solicitudes: jornadaId ? obtenerSolicitudesDeJornada(jornadaId) : [],
      presentes: new Set(
        (jornadaId ? obtenerAsistenciasDeJornada(jornadaId) : [])
          .filter((a) => a.estado === 'presente')
          .map((a) => a.participante_id),
      ),
    }),
    FUENTES,
  );

  const [activa, setActiva] = useState<SolicitudRevision | null>(null);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');

  const resolver = (decision: 'resuelta' | 'rechazada') => {
    if (!activa) return;
    if (!motivo.trim()) {
      hapticaError();
      setError('Escribe el motivo de tu decisión; la persona lo verá en su registro.');
      return;
    }
    try {
      resolverSolicitud(activa.id, decision, motivo.trim());
      hapticaExito();
      setActiva(null);
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos guardar la resolución. Intenta de nuevo.'));
    }
  };

  return {
    ...contexto,
    volver,
    solicitudes,
    nombreDe: obtenerNombreUsuarioSolicitud,
    activa,
    abrir: (solicitud: SolicitudRevision) => {
      setActiva(solicitud);
      setMotivo('');
      setError('');
    },
    cerrar: () => setActiva(null),
    motivo,
    cambiarMotivo: (valor: string) => {
      setMotivo(valor);
      setError('');
    },
    error,
    puedeResolver: activa ? hayCorreccion(activa) : false,
    puedeAjustarHoras: Boolean(activa && contexto.jornada?.control_horas && presentes.has(activa.participante_id)),
    resolver,
  };
}
