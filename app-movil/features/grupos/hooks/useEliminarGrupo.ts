import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { claves } from '@/lib/claves';
import { mensajeDeError } from '@/lib/errores';
import { hapticaAdvertencia, hapticaError } from '@/lib/haptica';
import { reflejarDatosDeGrupo } from '@/lib/puenteMock';
import { rutas } from '@/lib/rutas';
import { eliminarGrupo } from '@/lib/servicios/grupos';

/**
 * Eliminar grupo (Configuracion). No es optimista: no se puede deshacer, asi que
 * se espera la respuesta del servidor antes de salir.
 */
export function useEliminarGrupo(grupoId: string) {
  const router = useRouter();
  const cliente = useQueryClient();
  const [confirmando, setConfirmando] = useState(false);
  const borrado = useMutation({ mutationFn: eliminarGrupo });

  const eliminar = async () => {
    if (borrado.isPending) return;
    try {
      await borrado.mutateAsync(grupoId);
    } catch {
      hapticaError();
      return;
    }
    hapticaAdvertencia();
    setConfirmando(false);
    router.dismissTo(rutas.misGrupos);
    // Despues de salir: nada del grupo queda en el telefono.
    reflejarDatosDeGrupo(grupoId, null);
    cliente.removeQueries({ queryKey: claves.grupo(grupoId) });
    void cliente.invalidateQueries();
  };

  return {
    confirmando,
    eliminando: borrado.isPending,
    error: borrado.error ? mensajeDeError(borrado.error, 'No pudimos eliminar el grupo. Intenta de nuevo.') : '',
    pedirEliminacion: () => {
      borrado.reset();
      setConfirmando(true);
    },
    cancelarEliminacion: () => setConfirmando(false),
    eliminar,
  };
}
