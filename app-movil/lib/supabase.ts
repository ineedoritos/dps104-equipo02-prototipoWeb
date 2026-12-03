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

/** Con mala señal una peticion puede colgarse: a los 15 s se corta y se ofrece reintentar. */
const LIMITE_MS = 15_000;
/** Una foto puede tardar bastante mas en subir. */
const LIMITE_SUBIDA_MS = 90_000;

function fetchConLimite(entrada: RequestInfo | URL, opciones: RequestInit = {}): Promise<Response> {
  const control = new AbortController();
  const subiendo = opciones.method === 'POST' && String(entrada).includes('/storage/v1/object/evidencias/');
  const temporizador = setTimeout(() => control.abort(), subiendo ? LIMITE_SUBIDA_MS : LIMITE_MS);
  opciones.signal?.addEventListener('abort', () => control.abort());
  return fetch(entrada, { ...opciones, signal: control.signal }).finally(() => clearTimeout(temporizador));
}

/** `false` si falta el `.env`: la app sigue con el mock y los servicios avisan. */
export const supabaseConfigurado = Boolean(url && llavePublica);

/** Clave de AsyncStorage donde queda la sesion entre aperturas de la app. */
export const CLAVE_SESION = 'registro-actividades.sesion';

export const supabase = createClient<Database>(
  url ?? 'http://localhost:54321',
  llavePublica ?? 'sin-configurar',
  {
    global: { fetch: fetchConLimite },
    auth: {
      storage: AsyncStorage,
      storageKey: CLAVE_SESION,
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
