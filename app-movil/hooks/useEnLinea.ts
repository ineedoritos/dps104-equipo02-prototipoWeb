import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

const suscribir = (escucha: () => void) => onlineManager.subscribe(escucha);
const leer = () => onlineManager.isOnline();

/** `false` solo cuando `lib/red.ts` confirmo que no hay conexion. */
export function useEnLinea(): boolean {
  return useSyncExternalStore(suscribir, leer);
}
