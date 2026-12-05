import { useState } from 'react';

import { asistenciaDe } from '@/features/grupos/modelo';
import { useSolicitudesQuery } from '@/features/jornadas/consultas';
import { useDecisionRevision } from '@/features/jornadas/hooks/useDecisionRevision';
import { fueCorregida, ordenarSolicitudes } from '@/features/jornadas/revisiones';
import { useContextoJornada } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { rutas } from '@/lib/rutas';
import type { SolicitudConNombre } from '@/types/dominio';

/**
 * Solicitudes de revision (20) y Resolver revision (20a). Se resuelve con
 * motivo y, si procede, despues de corregir asistencia u horas (HU13 CA03).
 */
export function useRevisiones() {
  const contexto = useContextoJornada();
  const { grupoId, jornadaId } = contexto;
  const volver = useVolver(rutas.jornada({ grupoId, jornadaId }));
  const consulta = useSolicitudesQuery(grupoId, jornadaId);
  const [activa, setActiva] = useState<SolicitudConNombre | null>(null);
  const registro = asistenciaDe(contexto.datos, jornadaId, activa?.participante_id);
  const puedeResolver = activa ? fueCorregida(activa, registro) : false;
  const decision = useDecisionRevision(activa, puedeResolver, () => setActiva(null));

  return {
    ...contexto,
    volver,
    consulta,
    solicitudes: ordenarSolicitudes(consulta.data ?? []),
    activa,
    abrir: (solicitud: SolicitudConNombre) => {
      setActiva(solicitud);
      decision.limpiar();
    },
    cerrar: () => setActiva(null),
    motivo: decision.motivo,
    cambiarMotivo: decision.cambiarMotivo,
    error: decision.error,
    puedeResolver,
    puedeAjustarHoras: Boolean(contexto.jornada?.control_horas && registro?.estado === 'presente'),
    resolviendo: decision.resolviendo,
    resolver: decision.resolver,
  };
}
