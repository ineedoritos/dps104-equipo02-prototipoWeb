import { useMutation, useQueryClient } from '@tanstack/react-query';

/**
 * Escritura en el servidor. Al terminar bien espera a que se refresquen los
 * datos visibles; si falla, los refresca sin bloquear (pudo aplicarse a medias).
 * `isPending` sirve para el boton y para evitar envios dobles.
 */
export function useAccion<Entrada = void, Salida = void>(accion: (entrada: Entrada) => Promise<Salida>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: accion,
    onSuccess: () => cliente.invalidateQueries(),
    onError: () => {
      void cliente.invalidateQueries();
    },
  });
}
