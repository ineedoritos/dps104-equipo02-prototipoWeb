import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

/** Avisos del telefono (SETUP-03). La bandeja de la app funciona sin ellos. */

/** Expo Go no admite push en Android, asi que alli ni se carga el modulo. */
const disponible = Platform.OS !== 'web' && !isRunningInExpoGo() && Device.isDevice;
const modulo = () => require('expo-notifications') as typeof import('expo-notifications');

export type PermisoPush = 'no_disponible' | 'concedido' | 'sin_pedir' | 'bloqueado';

/** Android 13+ solo muestra el dialogo de permiso si ya existe un canal. */
async function crearCanal(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const avisos = modulo();
  await avisos.setNotificationChannelAsync('default', {
    name: 'Avisos',
    importance: avisos.AndroidImportance.DEFAULT,
  });
}

export async function leerPermisoPush(): Promise<PermisoPush> {
  if (!disponible) return 'no_disponible';
  const permiso = await modulo().getPermissionsAsync();
  if (permiso.granted) return 'concedido';
  return permiso.canAskAgain ? 'sin_pedir' : 'bloqueado';
}

export async function pedirPermisoPush(): Promise<void> {
  if (!disponible) return;
  await crearCanal();
  await modulo().requestPermissionsAsync();
}

export async function obtenerTokenPush(): Promise<string> {
  await crearCanal();
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  return (await modulo().getExpoPushTokenAsync({ projectId })).data;
}

/**
 * Muestra el aviso aunque la app este abierta y atiende cuando llega o se toca.
 * Devuelve la funcion para dejar de escuchar.
 */
export function escucharPush({ alLlegar, alTocar }: { alLlegar: () => void; alTocar: () => void }): () => void {
  if (!disponible) return () => {};
  const avisos = modulo();
  avisos.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  const llegada = avisos.addNotificationReceivedListener(alLlegar);
  const toque = avisos.addNotificationResponseReceivedListener(alTocar);
  // La app estaba cerrada y se abrio tocando el aviso.
  if (avisos.getLastNotificationResponse()) {
    avisos.clearLastNotificationResponse();
    alTocar();
  }
  return () => {
    llegada.remove();
    toque.remove();
  };
}
