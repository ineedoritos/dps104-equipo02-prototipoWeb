import { useSyncExternalStore } from 'react';

import { store } from '@/lib/store';
import type { UsuarioCuenta } from '@/types/dominio';

const leer = () => store.getState().cuenta.sesionActual;

/** La sesion actual (lo unico que guarda Redux, ADR-007). */
export function useSesion(): UsuarioCuenta | null {
  return useSyncExternalStore(store.subscribe, leer);
}
