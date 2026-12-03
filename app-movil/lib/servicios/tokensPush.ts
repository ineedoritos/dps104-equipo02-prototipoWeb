import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { aErrorDominio } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

/** Direccion de este telefono para enviarle avisos (`tokens_push`). */

const CLAVE = 'registro-actividades.token-push';

export async function registrarTokenPush(token: string): Promise<void> {
  const { error } = await supabase.rpc('registrar_token_push', {
    p_token: token,
    p_plataforma: Platform.OS === 'ios' ? 'ios' : 'android',
  });
  if (error) throw aErrorDominio(error);
  await AsyncStorage.setItem(CLAVE, token);
}

/** Al cerrar sesion: este telefono deja de recibir los avisos de la cuenta. */
export async function olvidarTokenPush(): Promise<void> {
  const token = await AsyncStorage.getItem(CLAVE);
  if (!token) return;
  const { error } = await supabase.from('tokens_push').delete().eq('expo_push_token', token);
  if (error) throw aErrorDominio(error);
  await AsyncStorage.removeItem(CLAVE);
}
