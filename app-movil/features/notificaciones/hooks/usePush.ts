import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Linking } from 'react-native';

import { useSesion } from '@/hooks/useSesion';
import { claves } from '@/lib/claves';
import { escucharPush, leerPermisoPush, obtenerTokenPush, pedirPermisoPush, type PermisoPush } from '@/lib/push';
import { rutas } from '@/lib/rutas';
import { registrarTokenPush } from '@/lib/servicios/tokensPush';

/**
 * Estado del permiso y, si esta concedido, registro de este telefono. Al ser una
 * consulta se reintenta sola cuando vuelve la red o la app regresa al frente.
 */
function useRegistroPush(habilitada: boolean) {
  return useQuery({
    queryKey: claves.push,
    queryFn: async (): Promise<PermisoPush> => {
      const permiso = await leerPermisoPush();
      if (permiso === 'concedido') await registrarTokenPush(await obtenerTokenPush());
      return permiso;
    },
    enabled: habilitada,
  });
}

/** Para la pantalla de notificaciones. */
export function usePermisoPush() {
  const cliente = useQueryClient();
  const registro = useRegistroPush(true);
  const solicitud = useMutation({
    mutationFn: pedirPermisoPush,
    onSettled: () => cliente.invalidateQueries({ queryKey: claves.push }),
  });
  return {
    permiso: registro.data,
    fallo: registro.isError,
    activando: solicitud.isPending || registro.isFetching,
    activar: () => solicitud.mutate(),
    reintentar: () => void registro.refetch(),
    abrirAjustes: () => void Linking.openSettings().catch(() => undefined),
  };
}

/** Se monta una vez en la raiz de la app, dentro del QueryClientProvider. No dibuja nada. */
export function AvisosDelTelefono(): null {
  const haySesion = Boolean(useSesion());
  const cliente = useQueryClient();
  useRegistroPush(haySesion);

  useEffect(() => {
    if (!haySesion) return undefined;
    return escucharPush({
      alLlegar: () => void cliente.invalidateQueries({ queryKey: claves.notificaciones }),
      alTocar: () => router.push(rutas.notificaciones),
    });
  }, [haySesion, cliente]);

  return null;
}
