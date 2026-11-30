import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useDatosStore } from '@/hooks/useDatosStore';
import { useSesionRequerida } from '@/hooks/useSesionRequerida';
import { useVolver } from '@/hooks/useVolver';
import { obtenerJornadaPorId, obtenerMiRolEnGrupo } from '@/lib/gruposStore';
import { hapticaSeleccion, hapticaToque } from '@/lib/haptica';
import {
  contarNoLeidas,
  establecerPermisoPushSimulado,
  marcarLeida,
  marcarTodasLeidas,
  obtenerMisNotificaciones,
  obtenerPermisoPushSimulado,
} from '@/lib/notificacionesStore';
import { rutas } from '@/lib/rutas';
import type { Notificacion } from '@/types/dominio';

const FUENTES = ['notificaciones', 'grupos'] as const;

/**
 * Notificaciones (18): solo las propias, con fecha y leida/no leida (HU16 CA03).
 * Abrir una notificacion lleva a su destino autorizado: Revisiones para el
 * responsable y Mi registro para el participante.
 */
export function useNotificaciones() {
  const router = useRouter();
  useSesionRequerida();
  const volver = useVolver(rutas.misGrupos);
  const [aviso, setAviso] = useState('');

  const { notificaciones, noLeidas, permisoPush } = useDatosStore(
    () => ({
      notificaciones: obtenerMisNotificaciones(),
      noLeidas: contarNoLeidas(),
      permisoPush: obtenerPermisoPushSimulado(),
    }),
    FUENTES,
  );

  const abrir = (item: Notificacion) => {
    setAviso('');
    marcarLeida(item.id);
    const jornada = item.jornada_id ? obtenerJornadaPorId(item.jornada_id) : undefined;
    if (!jornada) {
      setAviso('Esta jornada ya no está disponible.');
      return;
    }
    const ids = { grupoId: jornada.grupo_id, jornadaId: jornada.id };
    const esResponsable = obtenerMiRolEnGrupo(jornada.grupo_id) === 'responsable';
    router.push(item.tipo_evento === 'solicitud_revision' && esResponsable ? rutas.revisiones(ids) : rutas.miRegistro(ids));
  };

  return {
    volver,
    notificaciones,
    noLeidas,
    permisoPush,
    aviso,
    abrir,
    marcarTodasLeidas: () => {
      hapticaToque();
      marcarTodasLeidas();
    },
    activarPush: () => {
      hapticaSeleccion();
      establecerPermisoPushSimulado(true);
    },
    negarPush: () => {
      hapticaSeleccion();
      establecerPermisoPushSimulado(false);
    },
  };
}
