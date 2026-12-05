import { useState } from 'react';

import { useAccion } from '@/hooks/useAccion';
import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { resolverSolicitud } from '@/lib/servicios/revisiones';
import type { SolicitudConNombre } from '@/types/dominio';

type Decision = 'resuelta' | 'rechazada';

/** Una decision requiere motivo y espera la respuesta del servidor. */
export function useDecisionRevision(solicitud: SolicitudConNombre | null | undefined, puedeResolver: boolean, alTerminar: () => void) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const accion = useAccion((entrada: { id: string; decision: Decision; motivo: string }) =>
    resolverSolicitud(entrada.id, entrada.decision, entrada.motivo),
  );

  const resolver = async (decision: Decision) => {
    if (!solicitud || solicitud.estado !== 'pendiente' || accion.isPending || (decision === 'resuelta' && !puedeResolver)) return;
    if (!motivo.trim()) {
      hapticaError();
      setError('Escribe el motivo de tu decisión; la persona lo verá en su registro.');
      return;
    }
    try {
      await accion.mutateAsync({ id: solicitud.id, decision, motivo: motivo.trim() });
      hapticaExito();
      alTerminar();
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos guardar la resolución. Intenta de nuevo.'));
    }
  };

  return {
    motivo,
    error,
    resolviendo: accion.isPending,
    resolver,
    cambiarMotivo: (valor: string) => {
      setMotivo(valor);
      setError('');
    },
    limpiar: () => {
      setMotivo('');
      setError('');
    },
  };
}
