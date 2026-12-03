import { useState } from 'react';
import { Linking } from 'react-native';

import { useDatosDeGrupo } from '@/features/grupos/hooks/useDatosDeGrupo';
import { calcularMiParticipacion } from '@/features/jornadas/participacion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { obtenerFotosDeJornada } from '@/lib/fotosStore';
import {
  confirmarUbicacionJornadaConGPS,
  contarPendientesValidacion,
  obtenerMiAsistenciaEnJornada,
  obtenerResumenAsistenciaJornada,
} from '@/lib/gruposStore';
import { contarPendientes, obtenerSolicitudesDeJornada } from '@/lib/revisionesStore';
import { hapticaAdvertencia, hapticaError, hapticaExito } from '@/lib/haptica';
import { reflejarJornada } from '@/lib/puenteMock';
import { rutas } from '@/lib/rutas';
import { cancelarJornada } from '@/lib/servicios/jornadas';
import { obtenerUbicacionActual } from '@/lib/ubicacion';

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
  const remoto = useDatosDeGrupo(contexto.grupoId);
  const [confirmarCancelacion, setConfirmarCancelacion] = useState(false);
  const [error, setError] = useState('');
  const [confirmandoUbicacion, setConfirmandoUbicacion] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState('');
  const [sinPermisoUbicacion, setSinPermisoUbicacion] = useState(false);
  const [avisoUbicacion, setAvisoUbicacion] = useState('');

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

  const cancelar = async () => {
    if (!jornada) return;
    try {
      reflejarJornada(await cancelarJornada(jornada.id));
      hapticaAdvertencia();
      setConfirmarCancelacion(false);
    } catch (err) {
      hapticaError();
      setConfirmarCancelacion(false);
      setError(mensajeDeError(err, 'No pudimos cancelar la jornada. Intenta de nuevo.'));
    }
  };

  const confirmarUbicacionConGPS = async () => {
    if (!jornada || confirmandoUbicacion) return;
    setErrorUbicacion('');
    setSinPermisoUbicacion(false);
    setAvisoUbicacion('');
    setConfirmandoUbicacion(true);
    try {
      const lectura = await obtenerUbicacionActual();
      if (lectura === 'sin_permiso') {
        hapticaError();
        setSinPermisoUbicacion(true);
        setErrorUbicacion('Sin permiso de ubicación no se puede confirmar el punto. Actívalo en los ajustes del teléfono.');
        return;
      }
      if (lectura === 'sin_senal') {
        hapticaError();
        setErrorUbicacion('No pudimos obtener tu ubicación a tiempo. Sal a un lugar abierto, verifica que el GPS esté activado e intenta de nuevo.');
        return;
      }
      confirmarUbicacionJornadaConGPS(jornada.id, lectura);
      hapticaExito();
      if (lectura.precision_metros > 50) {
        setAvisoUbicacion(
          `La señal es débil (precisión de ${lectura.precision_metros} m). Acércate a un lugar abierto y vuelve a confirmar desde Editar jornada si lo necesitas.`,
        );
      }
    } catch (err) {
      hapticaError();
      setErrorUbicacion(mensajeDeError(err, 'No pudimos confirmar la ubicación. Intenta de nuevo.'));
    } finally {
      setConfirmandoUbicacion(false);
    }
  };

  const abrirAjustesUbicacion = () => {
    void Linking.openSettings().catch(() => undefined);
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
    error: error || remoto.error?.message || '',
    confirmandoUbicacion,
    errorUbicacion,
    sinPermisoUbicacion,
    avisoUbicacion,
    confirmarUbicacionConGPS,
    abrirAjustesUbicacion,
    confirmarCancelacion,
    pedirCancelacion: () => setConfirmarCancelacion(true),
    cerrarCancelacion: () => setConfirmarCancelacion(false),
    cancelar,
  };
}
