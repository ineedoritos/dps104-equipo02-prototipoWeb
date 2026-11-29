import { useState } from 'react';

import { usePermisoCamara } from '@/features/jornadas/hooks/usePermisoCamara';
import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import {
  agregarFotoSimulada,
  elegirImagenSimulada,
  obtenerFotosDeJornada,
  retirarFoto,
} from '@/lib/fotosStore';
import { rutas } from '@/lib/rutas';
import type { FotoJornada } from '@/types/dominio';

/** galeria (21) -> confirmar (21a) -> guardada (21b). `permiso` explica la camara antes de usarla. */
export type FaseEvidencia = 'galeria' | 'permiso' | 'confirmar' | 'guardada';

/**
 * Evidencias de la jornada (HU10). La foto es opcional: negar la camara o
 * cancelar no cambia la asistencia y permite seguir sin foto (tabla 26).
 */
export function useEvidencias() {
  const contexto = useContextoJornada(['grupos', 'fotos']);
  const { grupoId, jornadaId, jornada, estado, esResponsable, sesion, rol } = contexto;
  const volver = useVolver(rutas.jornada({ grupoId, jornadaId }));
  const permiso = usePermisoCamara();

  const [fase, setFase] = useState<FaseEvidencia>('galeria');
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [guardada, setGuardada] = useState<FotoJornada | null>(null);
  const [error, setError] = useState('');

  const fotos = useDatosStore(
    () => {
      const todas = jornadaId ? obtenerFotosDeJornada(jornadaId) : [];
      // El participante ve sus fotos; el responsable, las de todo el grupo.
      return esResponsable ? todas : todas.filter((f) => f.autor_id === sesion?.id);
    },
    ['grupos', 'fotos'],
  );

  const motivoBloqueo = !jornada
    ? undefined
    : jornada.cancelada
      ? 'Las jornadas canceladas no admiten fotografías.'
      : estado === 'programada'
        ? 'Podrás agregar fotografías cuando la jornada inicie.'
        : undefined;
  const puedeAgregar = Boolean(
    jornada && rol === 'participante' && jornada.modo_fotos !== 'no_permitidas' && !motivoBloqueo,
  );

  const capturar = () => {
    setError('');
    // Hoy simula la camara; la siguiente tarea usa la foto real de expo-camera.
    setVistaPrevia(elegirImagenSimulada());
    setFase('confirmar');
  };

  const tomarFotografia = () => {
    if (permiso.estado === 'concedido') capturar();
    else setFase('permiso');
  };

  const permitir = async () => {
    const concedido = await permiso.solicitar();
    if (concedido) {
      capturar();
    } else {
      setFase('galeria');
      setError('No se tomó la fotografía. Tu asistencia no cambia; puedes continuar sin foto o volver a intentarlo.');
    }
  };

  const guardar = () => {
    if (!jornada || !vistaPrevia) return;
    try {
      setGuardada(agregarFotoSimulada(jornada.id, vistaPrevia));
      setFase('guardada');
    } catch (err) {
      setError(mensajeDeError(err, 'No pudimos guardar la fotografía. Intenta de nuevo.'));
    }
  };

  const retirar = (fotoId: string) => {
    try {
      retirarFoto(fotoId);
    } catch (err) {
      setError(mensajeDeError(err, 'No pudimos retirar la fotografía.'));
    }
  };

  return {
    ...contexto,
    volver,
    permiso,
    fotos,
    fase,
    vistaPrevia,
    guardada,
    error,
    puedeAgregar,
    motivoBloqueo,
    tomarFotografia,
    permitir,
    noPermitir: () => {
      permiso.denegar();
      setFase('galeria');
      setError('No se tomó la fotografía. Tu asistencia no cambia; puedes continuar sin foto o volver a intentarlo.');
    },
    guardar,
    cancelarCaptura: () => {
      setVistaPrevia(null);
      setFase('galeria');
    },
    verGaleria: () => setFase('galeria'),
    retirar,
  };
}
