import { useState } from 'react';
import { Linking } from 'react-native';

import { useGrupoQuery } from '@/features/grupos/consultas';
import { asistenciaDe, asistenciasDeJornada, resumenAsistencia } from '@/features/grupos/modelo';
import { calcularMiParticipacion } from '@/features/jornadas/participacion';
import { useAccion } from '@/hooks/useAccion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useRecargarAlEnfocar } from '@/hooks/useRecargarAlEnfocar';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { obtenerFotosDeJornada } from '@/lib/fotosStore';
import { hapticaAdvertencia, hapticaError, hapticaExito } from '@/lib/haptica';
import { contarPendientes, obtenerSolicitudesDeJornada } from '@/lib/revisionesStore';
import { rutas } from '@/lib/rutas';
import { cancelarJornada, confirmarUbicacion } from '@/lib/servicios/jornadas';
import { type LecturaUbicacion, obtenerUbicacionActual } from '@/lib/ubicacion';

const FUENTES = ['revisiones', 'fotos'] as const;

/**
 * Detalle de jornada segun el rol: el responsable gestiona (08, 08q, 08c, 08x)
 * y el participante registra su presencia (15a, 15b, 15c). Al reabrir la
 * jornada se lee el estado confirmado, no el de la ultima pantalla.
 */
export function useDetalleJornada() {
  const contexto = useContextoJornada();
  const { jornadaId, jornada, sesion } = contexto;
  const volver = useVolver(rutas.grupo(contexto.grupoId));
  const consulta = useGrupoQuery(contexto.grupoId);
  useRecargarAlEnfocar(consulta.refetch);
  const cancelacion = useAccion(cancelarJornada);
  const ubicacion = useAccion((e: { id: string; lectura: LecturaUbicacion }) =>
    confirmarUbicacion(e.id, e.lectura),
  );
  const [confirmarCancelacion, setConfirmarCancelacion] = useState(false);
  const [error, setError] = useState('');
  const [confirmandoUbicacion, setConfirmandoUbicacion] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState('');
  const [sinPermisoUbicacion, setSinPermisoUbicacion] = useState(false);
  const [avisoUbicacion, setAvisoUbicacion] = useState('');

  const media = useDatosStore(
    () => ({
      solicitudes: obtenerSolicitudesDeJornada(jornadaId).length,
      pendientesRevision: contarPendientes(jornadaId),
      fotos: obtenerFotosDeJornada(jornadaId),
    }),
    FUENTES,
  );
  const miAsistencia = asistenciaDe(contexto.datos, jornadaId, sesion?.id);
  const pendientesValidacion = jornada?.requiere_validacion
    ? asistenciasDeJornada(contexto.datos, jornadaId).filter((a) => a.estado_validacion === 'pendiente').length
    : 0;

  const cancelar = async () => {
    if (!jornada || cancelacion.isPending) return;
    try {
      await cancelacion.mutateAsync(jornada.id);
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
      await ubicacion.mutateAsync({ id: jornada.id, lectura });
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

  const misFotos = media.fotos.filter((foto) => foto.autor_id === sesion?.id);

  return {
    ...contexto,
    volver,
    ids: { grupoId: contexto.grupoId, jornadaId },
    consulta,
    resumen: jornada ? resumenAsistencia(contexto.datos, jornadaId) : undefined,
    pendientesValidacion,
    solicitudes: media.solicitudes,
    pendientesRevision: media.pendientesRevision,
    totalFotos: media.fotos.length,
    cancelando: cancelacion.isPending,
    misFotos: misFotos.length,
    miAsistencia,
    miParticipacion: jornada ? calcularMiParticipacion(jornada, miAsistencia) : 'sin_registrar',
    error,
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
