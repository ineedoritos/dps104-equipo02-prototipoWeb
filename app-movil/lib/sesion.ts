import type { Session } from '@supabase/supabase-js';

import { consultaCliente } from '@/lib/consultaCliente';
import { escucharSesion, obtenerPerfil } from '@/lib/servicios/cuenta';
import { estadoGrupos, guardarEstadoGrupos } from '@/lib/store';
import { supabaseConfigurado } from '@/lib/supabase';
import type { UsuarioCuenta } from '@/types/dominio';

/**
 * Puente entre Supabase Auth y Redux (ADR-007: Redux solo guarda la sesion).
 * `arrancarSesion` se llama una vez en `app/_layout.tsx`; desde ahi, cada
 * inicio, cierre o vencimiento de la sesion se refleja en `sesionActual`.
 */

/** Guarda la sesion de inmediato (antes de navegar), sin esperar al evento de Auth. */
export function establecerSesion(usuario: UsuarioCuenta | null): void {
  // Otra cuenta (o ninguna) no debe ver datos guardados de la anterior.
  if (estadoGrupos().sesionActual?.id !== usuario?.id) consultaCliente.clear();
  guardarEstadoGrupos({ sesionActual: usuario, sesionLista: true });
}

/** Perfil minimo desde el token, para cuando no hay red al abrir la app. */
function perfilDesdeToken(sesion: Session): UsuarioCuenta {
  const { user } = sesion;
  const nombre = typeof user.user_metadata?.nombre === 'string' ? user.user_metadata.nombre : '';
  return { id: user.id, nombre, correo: user.email ?? '', creado_en: user.created_at };
}

async function aplicarSesion(sesion: Session | null): Promise<void> {
  if (!sesion) {
    establecerSesion(null);
    return;
  }
  // El token se renueva cada hora: si es la misma persona, no se vuelve a pedir el perfil.
  if (estadoGrupos().sesionActual?.id === sesion.user.id) {
    if (!estadoGrupos().sesionLista) guardarEstadoGrupos({ sesionLista: true });
    return;
  }
  // La app abre con los datos del token, sin esperar a la red.
  establecerSesion(perfilDesdeToken(sesion));
  try {
    const perfil = await obtenerPerfil(sesion.user.id);
    // Si mientras tanto se cerro o cambio la sesion, no se restaura la anterior.
    if (estadoGrupos().sesionActual?.id === perfil.id) establecerSesion(perfil);
  } catch {
    // Sin red: se mantiene el perfil del token.
  }
}

/** Empieza a escuchar la sesion. Devuelve la funcion para dejar de escuchar. */
export function arrancarSesion(): () => void {
  if (!supabaseConfigurado) {
    establecerSesion(null);
    return () => {};
  }
  return escucharSesion((sesion) => {
    // Supabase recomienda no esperar otras llamadas dentro del callback de Auth.
    setTimeout(() => {
      void aplicarSesion(sesion);
    }, 0);
  });
}
