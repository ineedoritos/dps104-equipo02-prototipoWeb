import { useRouter } from 'expo-router';

import { useSesionRequerida } from '@/hooks/useSesionRequerida';
import { cerrarSesion } from '@/lib/gruposStore';
import { rutas } from '@/lib/rutas';

/** Cuenta (19): datos de la sesion y cierre de sesion (HU01 CA03). */
export function useCuenta() {
  const router = useRouter();
  const usuario = useSesionRequerida();

  const salir = () => {
    cerrarSesion();
    router.replace(rutas.login);
  };

  return { usuario, salir };
}
