import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRecargarAlEnfocar } from '@/hooks/useRecargarAlEnfocar';
import { avisarError } from '@/lib/avisos';
import { claves } from '@/lib/claves';
import { mensajeDeError } from '@/lib/errores';
import { marcarLeidas, obtenerNotificaciones } from '@/lib/servicios/notificaciones';
import type { NotificacionConGrupo } from '@/types/dominio';

/** Sin push todavia, la bandeja se revisa sola cada minuto. */
const REVISAR_CADA_MS = 60_000;

export function useNotificacionesQuery() {
  const consulta = useQuery({
    queryKey: claves.notificaciones,
    queryFn: obtenerNotificaciones,
    refetchInterval: REVISAR_CADA_MS,
  });
  useRecargarAlEnfocar(consulta.refetch);
  return consulta;
}

/** Marcar como leida es optimista: el punto desaparece al tocar y vuelve si falla. */
export function useMarcarLeidas() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: marcarLeidas,
    onMutate: async (ids: string[] | undefined) => {
      await cliente.cancelQueries({ queryKey: claves.notificaciones });
      const previo = cliente.getQueryData<NotificacionConGrupo[]>(claves.notificaciones);
      cliente.setQueryData<NotificacionConGrupo[]>(claves.notificaciones, (avisos) =>
        avisos?.map((a) => (!ids || ids.includes(a.id) ? { ...a, leida: true } : a)),
      );
      return { previo };
    },
    onError: (error, _ids, contexto) => {
      cliente.setQueryData(claves.notificaciones, contexto?.previo);
      avisarError(mensajeDeError(error, 'No pudimos marcar el aviso como leído.'));
    },
  });
}
