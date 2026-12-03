import { useSyncExternalStore } from 'react';

/**
 * Permiso de avisos del telefono, todavia simulado: el push real llega con
 * SETUP-03 (issue #29). La bandeja de la app no depende de el.
 */
let concedido = false;
const escuchas = new Set<() => void>();

function suscribir(escucha: () => void): () => void {
  escuchas.add(escucha);
  return () => {
    escuchas.delete(escucha);
  };
}

export function establecerPermisoPush(valor: boolean): void {
  concedido = valor;
  escuchas.forEach((escucha) => escucha());
}

export function usePermisoPush(): boolean {
  return useSyncExternalStore(suscribir, () => concedido);
}
