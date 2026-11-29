import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';

import { useDatosStore } from '@/hooks/useDatosStore';
import { obtenerSesionActual } from '@/lib/gruposStore';
import { rutas } from '@/lib/rutas';
import type { UsuarioCuenta } from '@/types/dominio';

/** Devuelve la sesion; si se cerro (HU01 CA03), vuelve a Iniciar sesion. */
export function useSesionRequerida(): UsuarioCuenta | null {
  const router = useRouter();
  const sesion = useDatosStore(obtenerSesionActual);

  useFocusEffect(
    useCallback(() => {
      if (!obtenerSesionActual()) {
        router.replace(rutas.login);
      }
    }, [router]),
  );

  return sesion;
}
