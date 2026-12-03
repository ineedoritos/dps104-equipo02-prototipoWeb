import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/types/supabase';

/**
 * Cliente unico de Supabase (ADR-002, ADR-007).
 * Solo usa la URL y la llave publica (anon o publishable). Nunca `service_role`.
 * Las pantallas no lo importan: lo usan los servicios de `lib/servicios/`.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const llavePublica = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** `false` si falta el `.env`: la app sigue con el mock y los servicios avisan. */
export const supabaseConfigurado = Boolean(url && llavePublica);

export const supabase = createClient<Database>(
  url ?? 'http://localhost:54321',
  llavePublica ?? 'sin-configurar',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

// En React Native el refresco del token se pausa en segundo plano y se
// reanuda al volver a la app, como recomienda la guia de Supabase para Expo.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
