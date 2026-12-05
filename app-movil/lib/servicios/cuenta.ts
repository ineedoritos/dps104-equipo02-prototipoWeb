import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';

import { aErrorDominio } from '@/lib/errores';
import { olvidarTokenPush } from '@/lib/servicios/tokensPush';
import { CLAVE_SESION, supabase, supabaseConfigurado } from '@/lib/supabase';
import { ErrorDominio, type UsuarioCuenta } from '@/types/dominio';

/**
 * Cuenta y sesion (HU01) con Supabase Auth. El trigger
 * `crear_usuario_desde_auth` crea la fila de `usuarios` al registrarse.
 */

function exigirConfiguracion(): void {
  if (!supabaseConfigurado) {
    if (__DEV__) {
      console.warn('Falta app-movil/.env con EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY.');
    }
    throw new ErrorDominio('ERR_SIN_CONEXION', 'No pudimos conectar con el servidor. Intenta más tarde.');
  }
}

/**
 * Id de quien inicio sesion, leido de la sesion guardada (sin ir a la red).
 * Los servicios lo usan para filtrar; la RLS es la que protege los datos.
 */
export async function usuarioActualId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'Tu sesión terminó. Inicia sesión de nuevo.');
  }
  return id;
}

/** Perfil visible (`public.usuarios`) del usuario autenticado. */
export async function obtenerPerfil(usuarioId: string): Promise<UsuarioCuenta> {
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nombre, correo, creado_en')
    .eq('id', usuarioId)
    .single();
  if (error) throw aErrorDominio(error);
  return data;
}

export async function iniciarSesion(correo: string, contrasena: string): Promise<UsuarioCuenta> {
  exigirConfiguracion();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: correo.trim().toLowerCase(),
    password: contrasena,
  });
  if (error) throw aErrorDominio(error);
  return obtenerPerfil(data.user.id);
}

export type ResultadoRegistro =
  | { tipo: 'con_sesion'; usuario: UsuarioCuenta }
  /** El proyecto pide confirmar el correo: la cuenta existe pero aun no hay sesion. */
  | { tipo: 'confirmar_correo' };

export async function crearCuenta(
  nombre: string,
  correo: string,
  contrasena: string,
): Promise<ResultadoRegistro> {
  exigirConfiguracion();
  const { data, error } = await supabase.auth.signUp({
    email: correo.trim().toLowerCase(),
    password: contrasena,
    options: { data: { nombre: nombre.trim() } },
  });
  if (error) throw aErrorDominio(error);

  // Con confirmacion de correo activa, Supabase no revela si el correo ya
  // existia: devuelve un usuario sin identidades.
  if (data.user && data.user.identities?.length === 0) {
    throw new ErrorDominio('ERR_CORREO_DUPLICADO', 'Ya existe una cuenta registrada con ese correo.');
  }
  if (!data.session || !data.user) {
    return { tipo: 'confirmar_correo' };
  }
  return { tipo: 'con_sesion', usuario: await obtenerPerfil(data.user.id) };
}

export async function cerrarSesion(): Promise<void> {
  // Mientras aun hay sesion. Sin red puede quedar activo hasta que otra cuenta lo reasigne.
  // Por privacidad el servidor envia solo texto generico, incluso con la sesion abierta.
  await olvidarTokenPush().catch(() => undefined);
  // `local`: cierra la sesion en este telefono aunque no haya red (HU01 CA03).
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  // El SDK puede borrar la sesion local y despues devolver un error al revocar
  // remotamente. Solo informar fallo si la sesion sigue guardada en el telefono.
  if (error && (await AsyncStorage.getItem(CLAVE_SESION)) !== null) throw aErrorDominio(error);
}

async function leerSesionGuardada(): Promise<Session | null> {
  try {
    const texto = await AsyncStorage.getItem(CLAVE_SESION);
    const sesion = texto ? (JSON.parse(texto) as Session) : null;
    return sesion?.user ? sesion : null;
  } catch {
    return null;
  }
}

/**
 * Avisa cada vez que la sesion cambia (inicio, cierre, token renovado).
 *
 * La app abre con la sesion guardada sin esperar a la red. Si el token vencio y
 * no hay internet, Supabase responde "sin sesion" aunque la conserva: no se
 * trata como un cierre. Si el servidor la rechaza, la borra y avisa el cierre.
 */
export function escucharSesion(alCambiar: (sesion: Session | null) => void): () => void {
  let respondio = false;
  void leerSesionGuardada().then((guardada) => {
    if (guardada && !respondio) alCambiar(guardada);
  });
  const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
    respondio = true;
    if (!sesion && evento === 'INITIAL_SESSION') {
      void leerSesionGuardada().then(alCambiar);
      return;
    }
    alCambiar(sesion);
  });
  return () => data.subscription.unsubscribe();
}
