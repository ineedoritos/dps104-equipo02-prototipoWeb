import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';

import { useSesion } from '@/hooks/useSesion';
import { store } from '@/lib/store';
import { rutas } from '@/lib/rutas';
import type { UsuarioCuenta } from '@/types/dominio';

/** Devuelve la sesion; si se cerro (HU01 CA03), vuelve a Iniciar sesion. */
export function useSesionRequerida(): UsuarioCuenta | null {
  const router = useRouter();
  const sesion = useSesion();

  useFocusEffect(
    useCallback(() => {
      if (!store.getState().cuenta.sesionActual) {
        router.replace(rutas.login);
      }
    }, [router]),
  );

  return sesion;
}
