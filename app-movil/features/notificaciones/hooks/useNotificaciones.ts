import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useMarcarLeidas, useNotificacionesQuery } from '@/features/notificaciones/consultas';
import { useSesionRequerida } from '@/hooks/useSesionRequerida';
import { useVolver } from '@/hooks/useVolver';
import { hapticaSeleccion, hapticaToque } from '@/lib/haptica';
import { establecerPermisoPush, usePermisoPush } from '@/lib/permisoPush';
import { rutas } from '@/lib/rutas';
import type { NotificacionConGrupo } from '@/types/dominio';

/**
 * Notificaciones (18): solo las propias, con fecha y leida/no leida (HU16 CA03).
 * Abrir una lleva a su destino: Revisiones si es una solicitud y Mi registro en
 * los demas casos.
 */
export function useNotificaciones() {
  const router = useRouter();
  useSesionRequerida();
  const volver = useVolver(rutas.misGrupos);
  const consulta = useNotificacionesQuery();
  const lectura = useMarcarLeidas();
  const permisoPush = usePermisoPush();
  const [aviso, setAviso] = useState('');
  const [filtroGrupo, setFiltroGrupo] = useState<string | null>(null);

  const todas = consulta.data ?? [];
  const gruposConAvisos = [...new Map(todas.flatMap((a) => (a.grupo ? [[a.grupo.id, a.grupo]] : []))).values()];

  const abrir = (item: NotificacionConGrupo) => {
    setAviso('');
    if (!item.leida) lectura.mutate([item.id]);
    if (!item.grupo || !item.jornada_id) {
      setAviso('Esta jornada ya no está disponible.');
      return;
    }
    const ids = { grupoId: item.grupo.id, jornadaId: item.jornada_id };
    router.push(item.tipo_evento === 'solicitud_revision' ? rutas.revisiones(ids) : rutas.miRegistro(ids));
  };

  return {
    volver,
    consulta,
    notificaciones: filtroGrupo ? todas.filter((a) => a.grupo?.id === filtroGrupo) : todas,
    totalNotificaciones: todas.length,
    gruposConAvisos,
    filtroGrupo,
    setFiltroGrupo,
    noLeidas: todas.filter((a) => !a.leida).length,
    permisoPush,
    aviso,
    abrir,
    marcarTodasLeidas: () => {
      hapticaToque();
      lectura.mutate(undefined);
    },
    activarPush: () => {
      hapticaSeleccion();
      establecerPermisoPush(true);
    },
    negarPush: () => {
      hapticaSeleccion();
      establecerPermisoPush(false);
    },
  };
}
