import { onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { AppState } from 'react-native';

/**
 * Estado de la conexion. Android puede avisar "sin red" al cambiar de app y no
 * volver a avisar, por eso "sin conexion" solo se declara cuando el telefono lo
 * dice Y el servidor no responde, y mientras tanto se sigue comprobando.
 */
const URL_SERVIDOR = process.env.EXPO_PUBLIC_SUPABASE_URL;
const ESPERA_SONDA_MS = 5_000;
const REVISAR_CADA_MS = 4_000;

async function servidorResponde(): Promise<boolean> {
  if (!URL_SERVIDOR) return false;
  const control = new AbortController();
  const limite = setTimeout(() => control.abort(), ESPERA_SONDA_MS);
  try {
    // Cualquier respuesta, incluso un rechazo, demuestra que hay internet.
    await fetch(`${URL_SERVIDOR}/auth/v1/health`, { signal: control.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(limite);
  }
}

export async function comprobarRed(): Promise<boolean> {
  const estado = await Network.getNetworkStateAsync().catch(() => null);
  const enLinea = estado?.isConnected === true || (await servidorResponde());
  onlineManager.setOnline(enLinea);
  return enLinea;
}

/** Conecta TanStack Query con la red del telefono. Se llama una sola vez. */
export function vigilarRed(): void {
  onlineManager.setEventListener((cambiar) => {
    const suscripcion = Network.addNetworkStateListener((estado) => {
      if (estado.isConnected) cambiar(true);
      else void comprobarRed();
    });
    const alVolver = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void comprobarRed();
    });
    const revision = setInterval(() => {
      if (!onlineManager.isOnline() && AppState.currentState === 'active') void comprobarRed();
    }, REVISAR_CADA_MS);
    void comprobarRed();

    return () => {
      suscripcion.remove();
      alVolver.remove();
      clearInterval(revision);
    };
  });
}
