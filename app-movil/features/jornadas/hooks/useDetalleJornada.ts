import { useState } from 'react';

import { calcularMiParticipacion } from '@/features/jornadas/participacion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { obtenerFotosDeJornada } from '@/lib/fotosStore';
import {
  cancelarJornada,
  contarPendientesValidacion,
  obtenerMiAsistenciaEnJornada,
  obtenerResumenAsistenciaJornada,
} from '@/lib/gruposStore';
import { contarPendientes, obtenerSolicitudesDeJornada } from '@/lib/revisionesStore';
import { rutas } from '@/lib/rutas';

const FUENTES = ['grupos', 'revisiones', 'fotos'] as const;

/**
 * Detalle de jornada segun el rol: el responsable gestiona (08, 08q, 08c, 08x)
 * y el participante registra su presencia (15a, 15b, 15c). Al reabrir la
 * jornada se lee el estado confirmado, no el de la ultima pantalla.
 */
export function useDetalleJornada() {
  const contexto = useContextoJornada(FUENTES);
  const { jornadaId, jornada, sesion } = contexto;
  const volver = useVolver(rutas.grupo(contexto.grupoId));
  const [confirmarCancelacion, setConfirmarCancelacion] = useState(false);
  const [error, setError] = useState('');

  const datos = useDatosStore(
    () =>
      jornadaId
        ? {
            resumen: obtenerResumenAsistenciaJornada(jornadaId),
            pendientesValidacion: contarPendientesValidacion(jornadaId),
            solicitudes: obtenerSolicitudesDeJornada(jornadaId).length,
            pendientesRevision: contarPendientes(jornadaId),
            fotos: obtenerFotosDeJornada(jornadaId),
            miAsistencia: obtenerMiAsistenciaEnJornada(jornadaId),
          }
        : null,
    FUENTES,
  );

  const cancelar = () => {
    if (!jornada) return;
    try {
      cancelarJornada(jornada.id);
      setConfirmarCancelacion(false);
    } catch (err) {
      setConfirmarCancelacion(false);
      setError(mensajeDeError(err, 'No pudimos cancelar la jornada. Intenta de nuevo.'));
    }
  };

  const misFotos = datos?.fotos.filter((foto) => foto.autor_id === sesion?.id) ?? [];

  return {
    ...contexto,
    volver,
    ids: { grupoId: contexto.grupoId, jornadaId },
    resumen: datos?.resumen,
    pendientesValidacion: datos?.pendientesValidacion ?? 0,
    solicitudes: datos?.solicitudes ?? 0,
    pendientesRevision: datos?.pendientesRevision ?? 0,
    totalFotos: datos?.fotos.length ?? 0,
    misFotos: misFotos.length,
    miAsistencia: datos?.miAsistencia,
    miParticipacion: jornada ? calcularMiParticipacion(jornada, datos?.miAsistencia) : 'sin_registrar',
    error,
    confirmarCancelacion,
    pedirCancelacion: () => setConfirmarCancelacion(true),
    cerrarCancelacion: () => setConfirmarCancelacion(false),
    cancelar,
  };
}
