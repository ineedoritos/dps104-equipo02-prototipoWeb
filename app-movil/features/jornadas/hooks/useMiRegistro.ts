import { useState } from 'react';

import { asistenciaDe, integrantesActivos } from '@/features/grupos/modelo';
import { fueAjustada } from '@/features/jornadas/participacion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { obtenerFotosDeJornada } from '@/lib/fotosStore';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { crearSolicitudRevision, obtenerMiSolicitud } from '@/lib/revisionesStore';
import { rutas } from '@/lib/rutas';

const FUENTES = ['revisiones', 'fotos'] as const;

/**
 * Mi registro (17): marcas, duracion, tiempo reconocido y motivo del ajuste.
 * Solicitar revision (17a) es un dialogo; al enviarla se ve como pendiente
 * (17b) y no cambia horas ni asistencia (HU13 CA02).
 */
export function useMiRegistro() {
  const contexto = useContextoJornada();
  const { grupoId, jornadaId, jornada, sesion, rol } = contexto;
  // Se vuelve al origen (jornada o Mi historial); sin historial, a Mi historial.
  const volver = useVolver(rutas.historial(grupoId));

  const media = useDatosStore(
    () => ({
      solicitud: jornadaId ? obtenerMiSolicitud(jornadaId) : undefined,
      misFotos: jornadaId ? obtenerFotosDeJornada(jornadaId).filter((f) => f.autor_id === sesion?.id).length : 0,
    }),
    FUENTES,
  );
  const datos = {
    ...media,
    asistencia: asistenciaDe(contexto.datos, jornadaId, sesion?.id),
    responsable: integrantesActivos(contexto.datos).find((i) => i.rol === 'responsable')?.usuario,
  };

  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState('');

  const puedeSolicitar = Boolean(
    jornada && !jornada.cancelada && rol === 'participante' && datos.solicitud?.estado !== 'pendiente',
  );

  const enviarSolicitud = () => {
    if (!jornada) return;
    const limpio = motivo.trim();
    if (limpio.length < 10) {
      hapticaError();
      setErrorMotivo('Cuenta qué hay que revisar en al menos 10 caracteres. Ej. "Registré cuatro horas".');
      return;
    }
    try {
      crearSolicitudRevision(jornada.id, limpio);
      hapticaExito();
      setDialogoAbierto(false);
      setMotivo('');
    } catch (err) {
      hapticaError();
      setErrorMotivo(mensajeDeError(err, 'No pudimos enviar tu solicitud. Intenta de nuevo.'));
    }
  };

  return {
    ...contexto,
    ...datos,
    volver,
    ajustada: jornada ? fueAjustada(jornada, datos.asistencia) : false,
    puedeSolicitar,
    dialogoAbierto,
    abrirDialogo: () => {
      setMotivo('');
      setErrorMotivo('');
      setDialogoAbierto(true);
    },
    cerrarDialogo: () => setDialogoAbierto(false),
    motivo,
    cambiarMotivo: (valor: string) => {
      setMotivo(valor);
      setErrorMotivo('');
    },
    errorMotivo,
    enviarSolicitud,
  };
}
