import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useDatosStore } from '@/hooks/useDatosStore';
import { useSesionRequerida } from '@/hooks/useSesionRequerida';
import { useVolver } from '@/hooks/useVolver';
import { obtenerGrupoPorId, obtenerJornadaPorId, obtenerMiRolEnGrupo } from '@/lib/gruposStore';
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
import type { Grupo, Notificacion } from '@/types/dominio';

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
  const [filtroGrupo, setFiltroGrupo] = useState<string | null>(null);

  const { notificaciones, noLeidas, permisoPush } = useDatosStore(
    () => ({
      notificaciones: obtenerMisNotificaciones(),
      noLeidas: contarNoLeidas(),
      permisoPush: obtenerPermisoPushSimulado(),
    }),
    FUENTES,
  );

  // El grupo sale de la jornada del aviso; los avisos sin jornada no tienen grupo.
  const grupoDe = (item: Notificacion): Grupo | undefined => {
    const jornada = item.jornada_id ? obtenerJornadaPorId(item.jornada_id) : undefined;
    return jornada ? obtenerGrupoPorId(jornada.grupo_id) : undefined;
  };

  const gruposConAvisos: Grupo[] = [];
  for (const item of notificaciones) {
    const grupo = grupoDe(item);
    if (grupo && !gruposConAvisos.some((g) => g.id === grupo.id)) {
      gruposConAvisos.push(grupo);
    }
  }

  const notificacionesVisibles = filtroGrupo
    ? notificaciones.filter((item) => grupoDe(item)?.id === filtroGrupo)
    : notificaciones;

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
    notificaciones: notificacionesVisibles,
    totalNotificaciones: notificaciones.length,
    gruposConAvisos,
    filtroGrupo,
    setFiltroGrupo,
    grupoNombreDe: (item: Notificacion) => grupoDe(item)?.nombre,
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
