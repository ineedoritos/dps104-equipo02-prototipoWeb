import { useState } from 'react';

import { asistenciaDe } from '@/features/grupos/modelo';
import { useSolicitudesQuery } from '@/features/jornadas/consultas';
import { useDecisionRevision } from '@/features/jornadas/hooks/useDecisionRevision';
import { fueCorregida } from '@/features/jornadas/revisiones';
import { useContextoJornada, useParametro } from '@/hooks/useContexto';

/** Retoma solo la solicitud desde la que se abrio la lista de asistencia. */
export function useRevisionTrasAsistencia(alTerminar: () => void) {
  const { grupoId, jornadaId, datos, jornada } = useContextoJornada();
  const solicitudId = useParametro('solicitudId');
  const consulta = useSolicitudesQuery(grupoId, jornadaId);
  const solicitud = consulta.data?.find((item) => item.id === solicitudId);
  const registro = asistenciaDe(datos, jornadaId, solicitud?.participante_id);
  const puedeResolver = Boolean(solicitud && fueCorregida(solicitud, registro) && !jornada?.cancelada);
  const decision = useDecisionRevision(solicitud, puedeResolver, alTerminar);
  const [confirmarRechazo, setConfirmarRechazo] = useState(false);

  return { consulta, solicitud, puedeResolver, decision, confirmarRechazo, setConfirmarRechazo, cancelada: jornada?.cancelada };
}
