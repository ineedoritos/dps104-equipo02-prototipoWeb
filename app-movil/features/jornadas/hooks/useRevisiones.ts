import { useState } from 'react';

import { asistenciaDe } from '@/features/grupos/modelo';
import { useSolicitudesQuery } from '@/features/jornadas/consultas';
import { fueCorregida, ordenarSolicitudes } from '@/features/jornadas/revisiones';
import { useAccion } from '@/hooks/useAccion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import { resolverSolicitud } from '@/lib/servicios/revisiones';
import type { SolicitudConNombre } from '@/types/dominio';

type Decision = 'resuelta' | 'rechazada';

/**
 * Solicitudes de revision (20) y Resolver revision (20a). Se resuelve con
 * motivo y, si procede, despues de corregir asistencia u horas (HU13 CA03).
 */
export function useRevisiones() {
  const contexto = useContextoJornada();
  const { grupoId, jornadaId } = contexto;
  const volver = useVolver(rutas.jornada({ grupoId, jornadaId }));
  const consulta = useSolicitudesQuery(grupoId, jornadaId);
  const resolucion = useAccion((e: { id: string; decision: Decision; motivo: string }) =>
    resolverSolicitud(e.id, e.decision, e.motivo),
  );

  const [activa, setActiva] = useState<SolicitudConNombre | null>(null);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const registro = asistenciaDe(contexto.datos, jornadaId, activa?.participante_id);

  const resolver = async (decision: Decision) => {
    if (!activa || resolucion.isPending) return;
    if (!motivo.trim()) {
      hapticaError();
      setError('Escribe el motivo de tu decisión; la persona lo verá en su registro.');
      return;
    }
    try {
      await resolucion.mutateAsync({ id: activa.id, decision, motivo: motivo.trim() });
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
    consulta,
    solicitudes: ordenarSolicitudes(consulta.data ?? []),
    activa,
    abrir: (solicitud: SolicitudConNombre) => {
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
    puedeResolver: activa ? fueCorregida(activa, registro) : false,
    puedeAjustarHoras: Boolean(contexto.jornada?.control_horas && registro?.estado === 'presente'),
    resolviendo: resolucion.isPending,
    resolver,
  };
}
