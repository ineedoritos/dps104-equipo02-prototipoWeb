import { useMutation, useQueryClient } from '@tanstack/react-query';

import { avisarError } from '@/lib/avisos';
import { claves } from '@/lib/claves';
import { mensajeDeError } from '@/lib/errores';
import type { DatosGrupo } from '@/lib/servicios/datosGrupo';

export interface Optimismo<Entrada> {
  grupoId: string;
  /** Como quedaran los datos del grupo si el servidor acepta. Funcion pura. */
  aplicar: (datos: DatosGrupo, entrada: Entrada) => DatosGrupo;
}

/**
 * Escritura en el servidor. `isPending` sirve para el boton y contra envios dobles.
 *
 * Con `optimista`, la pantalla cambia al instante: si el servidor rechaza, se
 * restaura lo anterior y se avisa, aunque la persona ya haya salido de la pantalla.
 * Usalo solo si el cambio se puede predecir y perderlo no obliga a reescribir un
 * formulario; si no, deja el boton cargando.
 */
export function useAccion<Entrada = void, Salida = void>(
  accion: (entrada: Entrada) => Promise<Salida>,
  opciones: { optimista?: Optimismo<Entrada>; avisarFallo?: string } = {},
) {
  const cliente = useQueryClient();
  const { optimista, avisarFallo } = opciones;

  return useMutation({
    mutationFn: accion,
    // En serie por grupo: dos toques seguidos llegan al servidor en orden.
    scope: optimista ? { id: optimista.grupoId } : undefined,
    onMutate: async (entrada: Entrada) => {
      if (!optimista) return undefined;
      const clave = claves.grupo(optimista.grupoId);
      await cliente.cancelQueries({ queryKey: clave, exact: true });
      const previo = cliente.getQueryData<DatosGrupo | null>(clave);
      if (previo) cliente.setQueryData(clave, optimista.aplicar(previo, entrada));
      return { clave, previo };
    },
    onError: (error, _entrada, contexto) => {
      if (contexto?.previo) cliente.setQueryData(contexto.clave, contexto.previo);
      if (avisarFallo) avisarError(mensajeDeError(error, avisarFallo));
      void cliente.invalidateQueries();
    },
    onSuccess: () => {
      // Sin optimismo se espera el dato nuevo antes de seguir; con el, ya se ve.
      if (!optimista) return cliente.invalidateQueries();
      // Si quedan cambios en cola, refrescar ahora pisaria lo que se ve.
      if (cliente.isMutating() <= 1) void cliente.invalidateQueries();
      return undefined;
    },
  });
}
