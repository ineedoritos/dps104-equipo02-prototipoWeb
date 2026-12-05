import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useSesionRequerida } from '@/hooks/useSesionRequerida';
import { avisarError } from '@/lib/avisos';
import { rutas } from '@/lib/rutas';
import { cerrarSesion } from '@/lib/servicios/cuenta';
import { establecerSesion } from '@/lib/sesion';

/** Cuenta (19): datos de la sesion y cierre de sesion (HU01 CA03). */
export function useCuenta() {
  const router = useRouter();
  const usuario = useSesionRequerida();

  const [saliendo, setSaliendo] = useState(false);

  const salir = async () => {
    if (saliendo) return;
    setSaliendo(true);
    try {
      await cerrarSesion();
      establecerSesion(null);
      router.replace(rutas.login);
    } catch {
      avisarError('No pudimos cerrar la sesión en este teléfono. Inténtalo de nuevo.');
    } finally {
      setSaliendo(false);
    }
  };

  return { usuario, salir, saliendo };
}
